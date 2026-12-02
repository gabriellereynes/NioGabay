#define RXD2 16
#define TXD2 17

void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, RXD2, TXD2);
  delay(1000);
  Serial.println("Ready. Type ~ after your SMS text to send Ctrl+Z:");
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == '~') {
      Serial2.write(26); // Sends Ctrl+Z to transmit SMS
    } else {
      Serial2.write(c);
    }
  }
  if (Serial2.available()) {
    Serial.write(Serial2.read());
  }
}