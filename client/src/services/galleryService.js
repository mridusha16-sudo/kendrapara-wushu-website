import { galleryAlbums } from '../data/sampleData.js'
import { demoGalleryAlbums } from '../data/demoData.js'
import { orderedRecords } from '../utils/records.js'
import { isDemoMode } from './dataMode.js'

export async function getGalleryAlbums(
  albums = isDemoMode ? demoGalleryAlbums : galleryAlbums,
) {
  return orderedRecords(albums).map((album) => ({
    ...album,
    subAlbums: orderedRecords(album.subAlbums || []).map((subAlbum) => ({
      ...subAlbum,
      photos: orderedRecords(subAlbum.photos || []),
    })),
  }))
}
