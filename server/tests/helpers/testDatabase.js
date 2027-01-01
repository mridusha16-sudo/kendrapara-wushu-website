// Database-backed tests delete sessions, roles and tokens. They may only run
// against a dedicated local database, or against the one approved Atlas test
// database. This module never reads server/.env.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const TEST_DATABASE = 'kendrapara_test'
const ATLAS_TEST_USER = 'kendrapara_test_runner'
// Options that cannot redirect traffic or relax TLS.
const ATLAS_OPTIONS = new Set(['appName', 'authSource', 'retryWrites', 'w'])

export function resolveTestDatabase(environment = process.env) {
  const uri = environment.MONGODB_TEST_URI
  if (!uri) {
    return { uri: null, skip: 'MONGODB_TEST_URI is not set' }
  }
  const refuse = (reason) => {
    // The URI is left out of the message because it can contain credentials.
    throw new Error(`Refusing to run destructive tests: ${reason}.`)
  }
  if (environment.NODE_ENV === 'production') refuse('NODE_ENV is production')
  if (uri === environment.MONGODB_URI) refuse('it matches MONGODB_URI')
  let parsed
  try {
    parsed = new URL(uri)
  } catch {
    refuse('MONGODB_TEST_URI is not a single-host MongoDB URL')
  }
  if (parsed.protocol === 'mongodb+srv:') {
    checkAtlas(parsed, environment.MONGODB_TEST_ATLAS_HOST, refuse)
  } else {
    checkLocal(parsed, refuse)
  }
  return { uri, skip: false }
}

function checkLocal(parsed, refuse) {
  if (parsed.protocol !== 'mongodb:') refuse('only mongodb:// is allowed')
  if (!LOCAL_HOSTS.has(parsed.hostname)) refuse('the host is not local')
  if (parsed.pathname !== `/${TEST_DATABASE}`)
    refuse(`the database must be exactly ${TEST_DATABASE}`)
}

function checkAtlas(parsed, approvedHost, refuse) {
  const approved = String(approvedHost || '')
    .trim()
    .toLowerCase()
  if (!approved) refuse('MONGODB_TEST_ATLAS_HOST has not approved a host')
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.mongodb\.net$/.test(approved)) {
    refuse('MONGODB_TEST_ATLAS_HOST must be one Atlas hostname')
  }
  if (parsed.port || parsed.hostname.toLowerCase() !== approved) {
    refuse('the host is not the approved Atlas host')
  }
  if (parsed.pathname !== `/${TEST_DATABASE}`) {
    refuse(`the database must be exactly ${TEST_DATABASE}`)
  }
  // Compared as written: encoded or differently cased names are refused. The
  // supplied username is never included in the message.
  if (parsed.username !== ATLAS_TEST_USER) {
    refuse('the URI does not use the dedicated test user')
  }
  if ([...parsed.searchParams.keys()].some((key) => !ATLAS_OPTIONS.has(key))) {
    refuse('the URI has a connection option that is not allowed')
  }
}
