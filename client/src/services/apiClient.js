import { isDemoMode } from './dataMode.js'

export const useRemoteApi =
  !isDemoMode &&
  typeof window !== 'undefined' &&
  import.meta.env?.VITE_STATIC_ONLY !== 'true'

export async function fetchPublicJson(path, options = {}) {
  const response = await fetch(`/api/public${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      payload?.error || `Request failed with status ${response.status}.`,
    )
  }
  return payload
}
