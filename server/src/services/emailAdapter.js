import nodemailer from 'nodemailer'

export function createEmailAdapter({ transport, from, clientUrl }) {
  if (!transport || !from || !clientUrl)
    throw new Error('Email transport, sender, and client URL are required.')
  const baseUrl = new URL(clientUrl)
  if (!['http:', 'https:'].includes(baseUrl.protocol))
    throw new Error('Email links require an HTTP or HTTPS client URL.')

  function send({ email, token, expiresAt, setup = false }) {
    if (!email || !token || !expiresAt)
      throw new Error('Recipient, token, and expiration are required.')
    const link = new URL('/admin/', baseUrl)
    link.searchParams.set('token', token)
    if (setup) link.searchParams.set('setup', '1')
    const subject = setup
      ? 'Set up your association admin account'
      : 'Reset your admin password'
    const action = setup ? 'set up your account' : 'reset your password'
    return transport.sendMail({
      from,
      to: email,
      subject,
      text: `Use this link to ${action}: ${link.toString()}\n\nThis link expires at ${new Date(expiresAt).toISOString()}. If you did not request this, you can ignore this email.`,
    })
  }

  return {
    sendPasswordResetEmail: (message) => send(message),
    sendAccountSetupEmail: (message) => send({ ...message, setup: true }),
  }
}

export function createConfiguredEmailAdapter(environment = process.env) {
  const host = environment.SMTP_HOST
  const port = Number(environment.SMTP_PORT)
  const from = environment.EMAIL_FROM
  if (
    !host &&
    !environment.SMTP_PORT &&
    !from &&
    !environment.SMTP_USER &&
    !environment.SMTP_PASSWORD
  )
    return null
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !from)
    throw new Error(
      'SMTP_HOST, SMTP_PORT, and EMAIL_FROM are required together.',
    )

  const secure = environment.SMTP_SECURE === 'true' || port === 465
  const user = environment.SMTP_USER
  const password = environment.SMTP_PASSWORD
  if (Boolean(user) !== Boolean(password))
    throw new Error('SMTP_USER and SMTP_PASSWORD must be configured together.')
  const transport = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,
    ...(user ? { auth: { user, pass: password } } : {}),
  })
  return createEmailAdapter({
    transport,
    from,
    clientUrl: environment.CLIENT_URL,
  })
}
