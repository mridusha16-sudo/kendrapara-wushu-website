# Account email configuration

The server uses a provider-independent email adapter backed by SMTP through
Nodemailer. Password reset and initial account setup links are sent as plain
text. The server stores only token hashes, and the links expire after 10
minutes for password resets and one hour for account setup.

## Owner or hosting input required

Provide these values through the server's deployment environment (or a local,
untracked `server/.env` file):

- `SMTP_HOST`: the provider's SMTP hostname.
- `SMTP_PORT`: the provider's port, usually 587 for STARTTLS or 465 for TLS.
- `SMTP_SECURE`: `true` for implicit TLS; `false` for STARTTLS. Port 465 is
  treated as implicit TLS even if this setting is false.
- `SMTP_USER` and `SMTP_PASSWORD`: optional SMTP credentials, supplied
  together when the provider requires authentication.
- `EMAIL_FROM`: the sender address verified by the provider.
- `CLIENT_URL`: the public frontend origin where `/admin/` account links open.

The association or hosting owner must select the email provider, verify the
sender identity, and supply the SMTP values through the hosting secret store.
Do not add credentials to source control or send them in project documents.
`server/.env.example` contains only blank placeholders.

## Behavior while unconfigured

With SMTP unset, password reset requests keep the same generic response and do
not create a token. Creating a user with “Send account setup email” selected
returns a service-unavailable error before creating the account. SMTP delivery
has not been verified because no provider credentials or sender identity are
available in this workspace. Adapter formatting, configuration validation,
token handling, and failure behavior are covered by local tests.
