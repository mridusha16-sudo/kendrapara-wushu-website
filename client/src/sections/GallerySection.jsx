import './GallerySection.css'
import { useState } from 'react'

import EmptyState from '../components/EmptyState.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getGalleryAlbums } from '../services/galleryService.js'
import { getImageUrl } from '../services/mediaService.js'
import { limitRecords } from '../utils/records.js'

export default function GallerySection({ content, displayLimit }) {
  const copy = content.sections.gallery
  const [selectedAlbumId, setSelectedAlbumId] = useState(null)
  const [selectedSubAlbumId, setSelectedSubAlbumId] = useState(null)
  const {
    data: records,
    loading,
    error,
    retry,
  } = useAsyncData(getGalleryAlbums)
  const albums = records || []
  const rootAlbums = limitRecords(albums, displayLimit)
  const selectedAlbum = albums.find((album) => album.id === selectedAlbumId)
  const subAlbums = selectedAlbum?.subAlbums || []
  const selectedSubAlbum = subAlbums.find(
    (subAlbum) => subAlbum.id === selectedSubAlbumId,
  )
  const photos = selectedSubAlbum?.photos || []

  function showAlbums() {
    setSelectedAlbumId(null)
    setSelectedSubAlbumId(null)
  }

  function showSubAlbums() {
    setSelectedSubAlbumId(null)
  }

  return (
    <section id="gallery" className="content-section gallery-section">
      <SectionTitle
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      {(selectedAlbum || selectedSubAlbum) && (
        <nav className="gallery-breadcrumbs" aria-label={copy.navigationLabel}>
          <button type="button" onClick={showAlbums}>
            {copy.allAlbums}
          </button>
          {selectedAlbum && (
            <>
              <span aria-hidden="true">/</span>
              <button type="button" onClick={showSubAlbums}>
                {selectedAlbum.title}
              </button>
            </>
          )}
          {selectedSubAlbum && (
            <>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{selectedSubAlbum.title}</span>
            </>
          )}
        </nav>
      )}

      {loading || error ? (
        <AsyncDataState
          loading={loading}
          error={error}
          retry={retry}
          copy={content.asyncData}
        />
      ) : !selectedAlbum ? (
        rootAlbums.length > 0 ? (
          <div className="gallery-grid">
            {rootAlbums.map((album) => (
              <button
                className="gallery-album-card"
                type="button"
                key={album.id}
                onClick={() => setSelectedAlbumId(album.id)}
              >
                {album.coverImage ? (
                  <img
                    src={getImageUrl(album.coverImage)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="gallery-image-placeholder">
                    {copy.albumImagePending}
                  </span>
                )}
                <span>{album.title}</span>
                <p>{album.description}</p>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            title={copy.emptyAlbumsTitle}
            description={copy.emptyAlbumsDescription}
          />
        )
      ) : !selectedSubAlbum ? (
        subAlbums.length > 0 ? (
          <div className="gallery-grid">
            {subAlbums.map((subAlbum) => (
              <button
                className="gallery-album-card"
                type="button"
                key={subAlbum.id}
                onClick={() => setSelectedSubAlbumId(subAlbum.id)}
              >
                {subAlbum.coverImage ? (
                  <img
                    src={getImageUrl(subAlbum.coverImage)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="gallery-image-placeholder">
                    {copy.albumImagePending}
                  </span>
                )}
                <span>{subAlbum.title}</span>
                <p>{subAlbum.description}</p>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            title={copy.emptySubAlbumsTitle}
            description={copy.emptySubAlbumsDescription}
          />
        )
      ) : photos.length > 0 ? (
        <div className="gallery-photo-grid">
          {photos.map((photo) => (
            <figure key={photo.id}>
              <img
                src={getImageUrl(photo.image)}
                alt={photo.caption}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <EmptyState
          title={copy.emptyPhotosTitle}
          description={copy.emptyPhotosDescription}
        />
      )}
    </section>
  )
}
