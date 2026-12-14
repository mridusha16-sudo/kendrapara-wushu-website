export function validateEnv(environment = process.env) {
  const errors = []
  if (environment.MONGODB_URI && typeof environment.MONGODB_URI !== 'string') {
    errors.push('MONGODB_URI must be a string.')
  }
  if (environment.PORT && Number.isNaN(Number(environment.PORT))) {
    errors.push('PORT must be a number.')
  }
  return { valid: errors.length === 0, errors }
}
