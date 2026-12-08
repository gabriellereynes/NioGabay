const createError = (options: { statusCode: number; statusMessage: string }) => {
  const error = new Error(options.statusMessage) as Error & { statusCode: number; statusMessage: string }
  error.statusCode = options.statusCode
  error.statusMessage = options.statusMessage
  return error
}

Object.assign(globalThis, { createError })