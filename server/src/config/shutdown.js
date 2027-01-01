// Stops accepting requests, lets current ones finish, then closes the database.
export function createShutdown({
  server,
  disconnect,
  exit = (code) => process.exit(code),
  timeoutMs = 10000,
  log = console.log,
}) {
  let stopping = false
  return async function shutdown(signal) {
    if (stopping) return
    stopping = true
    log(`${signal} received; shutting down.`)
    const timer = setTimeout(() => exit(1), timeoutMs)
    try {
      const closed = new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      )
      server.closeIdleConnections?.()
      await closed
      await disconnect()
      clearTimeout(timer)
      exit(0)
    } catch (error) {
      clearTimeout(timer)
      console.error('Shutdown failed:', error?.name || 'Error')
      exit(1)
    }
  }
}
