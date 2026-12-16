type LogLevel = 'info' | 'warn' | 'error'

interface LogFields {
  [key: string]: string | number | boolean | null | undefined
}

const writeLog = (level: LogLevel, message: string, fields?: LogFields): void => {
  const entry = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    message,
    ...fields,
  })
  if (level === 'error') {
    process.stderr.write(`${entry}\n`)
    return
  }
  process.stdout.write(`${entry}\n`)
}

export const logger = {
  info: (message: string, fields?: LogFields): void => writeLog('info', message, fields),
  warn: (message: string, fields?: LogFields): void => writeLog('warn', message, fields),
  error: (message: string, fields?: LogFields): void => writeLog('error', message, fields),
}
