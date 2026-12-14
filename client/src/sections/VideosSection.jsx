import './VideosSection.css'
import { useState } from 'react'

import EmptyState from '../components/EmptyState.jsx'
import AsyncDataState from '../components/AsyncDataState.jsx'
import DetailsDialog from '../components/DetailsDialog.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import { useAsyncData } from '../hooks/useAsyncData.js'
import { getVideos } from '../services/videosService.js'
import { getImageUrl } from '../services/mediaService.js'
import { getYouTubeEmbedUrl, isSafeUrl, isYouTubeUrl } from '../utils/urls.js'

export default function VideosSection({ content }) {
  const copy = content.sections.videos
  const categories = copy.categories
  const [selectedCategory, setSelectedCategory] = useState(categories[0])
  const { data: records, loading, error, retry } = useAsyncData(getVideos)
  const videos = (records || []).filter(
    (video) =>
      selectedCategory === categories[0] || video.category === selectedCategory,
  )

  return (
    <section id="videos" className="content-section videos-section">
      <div className="videos-heading">
        <SectionTitle
          eyebrow={copy.eyebrow}
          title={copy.title}
          description={copy.description}
        />
        <div className="video-categories" aria-label={copy.filterLabel}>
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>
      {loading || error ? (
        <AsyncDataState
          loading={loading}
          error={error}
          retry={retry}
          copy={content.asyncData}
        />
      ) : videos.length > 0 ? (
        <div className="video-grid">
          {videos.map((video) => {
            const youtubeUrl =
              isSafeUrl(video.videoUrl) && isYouTubeUrl(video.videoUrl)
            const embedUrl = youtubeUrl
              ? getYouTubeEmbedUrl(video.videoUrl)
              : null
            const externalUrl =
              !youtubeUrl && isSafeUrl(video.videoUrl)
                ? video.videoUrl
                : undefined

            return (
              <article className="video-card" key={video.id}>
                {video.thumbnail ? (
                  <img
                    src={getImageUrl(video.thumbnail)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="video-thumbnail-placeholder">
                    {copy.videoPreviewPending}
                  </div>
                )}
                <span>{video.category}</span>
                <h3>{video.title}</h3>
                <p>{video.description}</p>
                <p className="video-playback-note">{copy.playbackNote}</p>
                <DetailsDialog
                  triggerLabel={copy.viewVideo}
                  triggerClassName="video-view-button"
                  closeLabel={content.detailsDialog.close}
                  eyebrow={video.category}
                  title={video.title}
                  description={video.description}
                  videoEmbedUrl={embedUrl || undefined}
                  actionUrl={externalUrl}
                  actionLabel={externalUrl ? copy.openVideoLink : undefined}
                >
                  {!embedUrl && !externalUrl && (
                    <p className="video-link-unavailable">
                      {copy.videoLinkUnavailable}
                    </p>
                  )}
                </DetailsDialog>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          title={copy.emptyTitle}
          description={copy.emptyDescription}
        />
      )}
    </section>
  )
}
