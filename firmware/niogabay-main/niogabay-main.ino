#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include "secrets.h"   // copy secrets.h.example to secrets.h (kept out of Git)

// ---------- Pins ----------
#define TRIG_PIN 5
#define ECHO_PIN 18
#define GSM_RX   16   // ESP32 RX2 <- module TXD
#define GSM_TX   17   // ESP32 TX2 -> module RXD
#define GSM_BAUD 9600

// ---------- Levels (cm of water)
//            yellow = 1 ft, orange = 2 ft, red = 3 ft and above. ----------
const int   NUM_LEVELS = 4;
const float LEVEL_CM[NUM_LEVELS]        = {0.0, 30.48, 60.96, 91.44};
const char* LEVEL_NAME[NUM_LEVELS]      = {"NORMAL", "YELLOW", "ORANGE", "RED"};

// ---------- Timing / limits ----------
const unsigned long READ_INTERVAL_MS = 2000;
const unsigned long POST_INTERVAL_MS = 30000;
const unsigned long SMS_COOLDOWN_MS  = 10UL * 60UL * 1000UL;  // per level
const unsigned long DAY_MS           = 24UL * 60UL * 60UL * 1000UL;
const int           DAILY_SMS_CAP    = 20;   // SMS per 24 h of uptime
const int           CONFIRM_READINGS = 3;    // consecutive readings to confirm a level change
const float         MIN_VALID_CM     = 20.0; // JSN-SR04T blind zone
const float         MAX_VALID_CM     = 450.0;

// ---------- State ----------
int           confirmedLevel = 0;
int           pendingLevel   = 0;
int           pendingCount   = 0;
unsigned long lastReadMs     = 0;
unsigned long lastPostMs     = 0;
unsigned long lastWifiTryMs  = 0;
unsigned long lastSmsMs[NUM_LEVELS];
bool          sentOnce[NUM_LEVELS];
int           smsToday       = 0;
unsigned long dayStartMs     = 0;

// GSM helpers

// Reads the modem until `token` or "ERROR" appears, or the timeout passes.
bool gsmWait(const char* token, unsigned long timeoutMs, String &buf) {
  buf = "";
  unsigned long start = millis();
  while (millis() - start < timeoutMs) {
    while (Serial2.available()) {
      buf += (char)Serial2.read();
      if (buf.indexOf(token) >= 0) return true;
      if (buf.indexOf("ERROR") >= 0) return false;
    }
    delay(5);
  }
  return false;
}

bool gsmCmd(const char* cmd, unsigned long timeoutMs, String &buf, const char* token = "OK") {
  while (Serial2.available()) Serial2.read();   // clear old data
  Serial2.print(cmd);
  Serial2.print("\r");
  return gsmWait(token, timeoutMs, buf);
}

bool gsmCmd(const char* cmd, unsigned long timeoutMs = 1000) {
  String buf;
  return gsmCmd(cmd, timeoutMs, buf);
}

bool gsmRegistered() {
  String buf;
  if (!gsmCmd("AT+CREG?", 2000, buf)) return false;
  int idx = buf.indexOf("+CREG:");
  if (idx < 0) return false;
  int comma = buf.indexOf(',', idx);
  if (comma < 0) return false;
  char stat = buf.charAt(comma + 1);
  return (stat == '1' || stat == '5');   // 1 = home, 5 = roaming
}

bool gsmInit() {
  Serial2.begin(GSM_BAUD, SERIAL_8N1, GSM_RX, GSM_TX);
  delay(1000);
  bool alive = false;
  for (int i = 0; i < 10 && !alive; i++) {
    alive = gsmCmd("AT", 1000);   // module auto-detects baud on the first few
    delay(300);
  }
  if (!alive) { Serial.println("GSM: no reply to AT"); return false; }
  gsmCmd("ATE0");                 // echo off
  gsmCmd("AT+CMGF=1");            // text mode
  gsmCmd("AT+CSCS=\"GSM\"");

  String buf;
  if (gsmCmd("AT+CSQ", 1000, buf)) { buf.trim(); Serial.println("GSM signal: " + buf); }
  Serial.println(gsmRegistered() ? "GSM: registered on network" : "GSM: NOT registered yet");
  return true;
}

bool sendSms(const char* number, const String &text) {
  while (Serial2.available()) Serial2.read();
  String buf;
  Serial2.print("AT+CMGS=\"");
  Serial2.print(number);
  Serial2.print("\"\r");
  if (!gsmWait(">", 5000, buf)) {
    Serial2.write(27);            // ESC: cancel
    Serial.println("SMS: no > prompt");
    return false;
  }
  Serial2.print(text);
  Serial2.write(26);              // Ctrl+Z
  bool ok = gsmWait("OK", 15000, buf);
  ok = ok && buf.indexOf("+CMGS:") >= 0;
  Serial.println(ok ? "SMS sent to " + String(number) : "SMS FAILED to " + String(number) + " : " + buf);
  return ok;
}

// Sensor

float pingOnceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(4);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(12);
  digitalWrite(TRIG_PIN, LOW);
  unsigned long us = pulseIn(ECHO_PIN, HIGH, 30000UL);   // 30 ms timeout
  if (us == 0) return -1.0;
  return us * 0.0349f / 2.0f;
}

// Median of 5 pings; returns -1 if fewer than 3 are valid.
float readDistanceCm() {
  float v[5];
  int n = 0;
  for (int i = 0; i < 5; i++) {
    float d = pingOnceCm();
    if (d >= MIN_VALID_CM && d <= MAX_VALID_CM) v[n++] = d;
    delay(60);
  }
  if (n < 3) return -1.0;
  for (int i = 1; i < n; i++) {           // insertion sort
    float k = v[i]; int j = i - 1;
    while (j >= 0 && v[j] > k) { v[j + 1] = v[j]; j--; }
    v[j + 1] = k;
  }
  return v[n / 2];
}

int levelFor(float waterCm) {
  int lvl = 0;
  for (int i = 1; i < NUM_LEVELS; i++) if (waterCm >= LEVEL_CM[i]) lvl = i;
  return lvl;
}

// Alerts

void maybeSendAlert(int level, float waterCm) {
  unsigned long now = millis();

  if (now - dayStartMs >= DAY_MS) { dayStartMs = now; smsToday = 0; }   // new 24 h window

  if (sentOnce[level] && now - lastSmsMs[level] < SMS_COOLDOWN_MS) {
    Serial.println("Alert skipped: cooldown active for " + String(LEVEL_NAME[level]));
    return;
  }
  if (smsToday + OFFICIAL_COUNT > DAILY_SMS_CAP) {
    Serial.println("Alert skipped: daily SMS cap reached");
    return;
  }
  if (!gsmRegistered()) {
    Serial.println("Alert skipped: GSM not registered");
    return;
  }

  // ESP32 has no clock
  String text = "NioGabay: Water level " + String((int)(waterCm + 0.5f)) +
                " cm (" + LEVEL_NAME[level] + ") at Barangay Niog.";

  bool anyOk = false;
  for (int i = 0; i < OFFICIAL_COUNT; i++) {
    if (sendSms(OFFICIALS[i], text)) { anyOk = true; smsToday++; }
    delay(2000);
  }
  if (anyOk) { sentOnce[level] = true; lastSmsMs[level] = millis(); }
}

// Server upload (ADAPT to your server's API)
// UPDATE MOUNT HEIGH ACCORDINGLY IN SECRETS.H!!!!!! right now it is 150cm, used for testing

void postReading(float distanceCm) {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.setTimeout(8000);
  WiFiClientSecure secureClient;
  WiFiClient plainClient;
  bool https = String(SERVER_URL).startsWith("https");
  if (https) {
    secureClient.setInsecure();   // skips certificate check: fine for testing,
                                  // set the real CA with setCACert() before the actuall deployment..
    http.begin(secureClient, SERVER_URL);
  } else {
    http.begin(plainClient, SERVER_URL);
  }
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", API_KEY);
  String body = String("{\"distance_cm\":") + String(distanceCm, 1) + "}";
  int code = http.POST(body);
  Serial.println("POST -> " + String(code) + (code > 0 ? " " + http.getString() : ""));
  http.end();
}

// Arduino

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  digitalWrite(TRIG_PIN, LOW);

  for (int i = 0; i < NUM_LEVELS; i++) { lastSmsMs[i] = 0; sentOnce[i] = false; }
  dayStartMs = millis();

  gsmInit();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  unsigned long t = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t < 10000) delay(250);
  Serial.println(WiFi.status() == WL_CONNECTED ? "WiFi connected" : "WiFi not connected (SMS still works)");
}

void loop() {
  unsigned long now = millis();

  // Retry WiFi every 30 s if it dropped
  if (WiFi.status() != WL_CONNECTED && now - lastWifiTryMs >= 30000) {
    lastWifiTryMs = now;
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  }

  if (now - lastReadMs < READ_INTERVAL_MS) return;
  lastReadMs = now;

  float dist = readDistanceCm();
  if (dist < 0) { Serial.println("Sensor: no valid reading"); return; }

  float water = MOUNT_HEIGHT_CM - dist;   // MOUNT_HEIGHT_CM must match the database value
  if (water < 0) water = 0;
  int level = levelFor(water);

  Serial.println("distance " + String(dist, 1) + " cm | water " + String(water, 1) +
                 " cm | " + LEVEL_NAME[level]);

  // Confirm a level change over several readings, so accidental ripples does not trigger it
  if (level == pendingLevel) pendingCount++;
  else { pendingLevel = level; pendingCount = 1; }

  if (pendingCount >= CONFIRM_READINGS && pendingLevel != confirmedLevel) {
    int previous = confirmedLevel;
    confirmedLevel = pendingLevel;
    Serial.println(String("Level change: ") + LEVEL_NAME[previous] + " -> " + LEVEL_NAME[confirmedLevel]);
    if (confirmedLevel > previous) maybeSendAlert(confirmedLevel, water);   // rises only
  }

  if (now - lastPostMs >= POST_INTERVAL_MS) {
    lastPostMs = now;
    postReading(dist);
  }
}