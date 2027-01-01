// Usage, from server/:
//   node src/scripts/mfaReset.js --hash-key
//   node src/scripts/mfaReset.js --email user@example.com --operator "Name"
import mongoose from 'mongoose'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { resetMfa } from '../services/mfaReset.js'
import { replaceOperatorKey } from '../services/operatorKey.js'
import { connectForScript, promptHidden } from './scriptSupport.js'

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: 'string' },
      operator: { type: 'string' },
      'hash-key': { type: 'boolean' },
    },
  })
  if (values['hash-key']) {
    // Fixed location: there is deliberately no option to choose another file.
    const envPath = join(
      dirname(fileURLToPath(import.meta.url)),
      '..',
      '..',
      '.env',
    )
    await replaceOperatorKey({ envPath, prompt: promptHidden })
    console.log('Saved the new operator key hash to server/.env.')
    return
  }
  if (!values.email || !values.operator) {
    throw new Error('Provide --email and --operator.')
  }
  const operatorKey = await promptHidden('Operator key: ')
  await connectForScript()
  const { enrolmentCode } = await resetMfa({
    email: values.email,
    operator: values.operator,
    operatorKey,
    operatorKeyHash: process.env.MFA_OPERATOR_KEY_HASH,
  })
  console.log('Authenticator reset. All sessions for the account were ended.')
  if (enrolmentCode) {
    console.log('Verify the person, then give them this code (15 minutes):')
    console.log(enrolmentCode)
  }
}

try {
  await main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
