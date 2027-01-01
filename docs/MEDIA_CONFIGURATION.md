# Media service configuration

Admin uploads use the provider adapter in `server/src/services/mediaAdapter.js`.
It accepts JPEG, PNG, and WebP images up to 5 MB, verifies the file signature,
and sends signed uploads to Cloudinary over HTTPS. Returned URLs must use
`https://res.cloudinary.com/`.

## Owner or hosting input required

Select the Cloudinary account and configure these values in the server hosting
secret store (or in an untracked local `server/.env`):

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

The three values must be set together. Do not place them in source control,
browser settings, screenshots, or project documents. `server/.env.example`
contains blank placeholders only.

No Cloudinary values are available in this workspace. File validation and
signed request construction can be tested locally with fake credentials, but
live upload, replacement/deletion reference behavior, and delivery from the
owner's account remain unverified.
