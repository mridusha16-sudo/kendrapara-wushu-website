import { galleryAlbums } from '../data/sampleData.js'
import { demoGalleryAlbums } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { fetchPublicJson, useRemoteApi } from './apiClient.js'
import { isDemoMode } from './dataMode.js'

function sortGalleryTree(albums) {
  return orderedRecords(albums).map((album) => ({
    ...album,
    subAlbums: orderedRecords(album.subAlbums || []).map((subAlbum) => ({
      ...subAlbum,
      photos: orderedRecords(subAlbum.photos || []),
    })),
  }))
}

export async function getGalleryAlbums(albums) {
  if (albums) return sortGalleryTree(albums)
  if (useRemoteApi) return sortGalleryTree(await fetchPublicJson('/gallery'))
  return sortGalleryTree(isDemoMode ? demoGalleryAlbums : galleryAlbums)
}
