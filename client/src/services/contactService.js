import { fetchPublicJson, useRemoteApi } from './apiClient.js'

export async function submitContactEnquiry(payload) {
  if (!useRemoteApi) {
    return { ok: true, preview: true }
  }
  return fetchPublicJson('/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
