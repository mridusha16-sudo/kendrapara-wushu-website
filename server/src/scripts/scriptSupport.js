import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectDB } from '../config/db.js'

export async function connectForScript() {
  dotenv.config({
    path: join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.env'),
  })
  // Maintenance scripts must not create collections or indexes.
  mongoose.set('autoIndex', false)
  mongoose.set('autoCreate', false)
  if (!(await connectDB(process.env.MONGODB_URI))) {
    throw new Error('A database connection is required.')
  }
}

// Reads one line from the terminal without echoing it.
export function promptHidden(label) {
  const { stdin, stdout } = process
  if (!stdin.isTTY) {
    throw new Error('Run this command in an interactive terminal.')
  }
  stdout.write(label)
  stdin.setRawMode(true)
  stdin.setEncoding('utf8')
  stdin.resume()
  return new Promise((resolve, reject) => {
    let value = ''
    const finish = (callback, result) => {
      stdin.removeListener('data', onData)
      stdin.setRawMode(false)
      stdin.pause()
      stdout.write('\n')
      callback(result)
    }
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') return finish(resolve, value)
        if (char === '\u0003') return finish(reject, new Error('Cancelled.'))
        if (char === '\b' || char === '\u007f') value = value.slice(0, -1)
        else value += char
      }
    }
    stdin.on('data', onData)
  })
}
