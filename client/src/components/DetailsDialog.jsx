import './DetailsDialog.css'
import { useId, useRef, useState } from 'react'
import { getImageUrl } from '../services/mediaService.js'
import { getYouTubeEmbedUrl } from '../utils/urls.js'

export default function DetailsDialog({
  actionLabel,
  actionUrl,
  children,
  closeLabel,
  description,
  eyebrow,
  image,
  imageAlt = '',
  title,
  triggerClassName,
  triggerLabel,
  videoEmbedUrl,
}) {
  const dialogRef = useRef(null)
  const triggerRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const safeVideoEmbedUrl = videoEmbedUrl
    ? getYouTubeEmbedUrl(videoEmbedUrl)
    : null

  function openDialog(event) {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return

    triggerRef.current = event.currentTarget
    dialog.showModal()
    setIsOpen(true)
  }

  function closeDialog() {
    if (dialogRef.current?.open) {
      setIsOpen(false)
      dialogRef.current.close()
    }
  }

  function handleCancel(event) {
    event.preventDefault()
    closeDialog()
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeDialog()
    }
  }

  function restoreTriggerFocus() {
    setIsOpen(false)
    triggerRef.current?.focus()
    triggerRef.current = null
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        onClick={openDialog}
      >
        {triggerLabel}
      </button>
      <dialog
        className="details-dialog"
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onCancel={handleCancel}
        onClose={restoreTriggerFocus}
        onKeyDown={handleKeyDown}
      >
        <div className="details-dialog-content">
          <button
            type="button"
            className="details-dialog-close"
            onClick={closeDialog}
            aria-label={closeLabel}
            autoFocus
          >
            {closeLabel}
          </button>
          {eyebrow && <span className="details-dialog-eyebrow">{eyebrow}</span>}
          <h2 id={titleId}>{title}</h2>
          {image && (
            <img
              className="details-dialog-image"
              src={getImageUrl(image)}
              alt={imageAlt}
            />
          )}
          {isOpen && safeVideoEmbedUrl && (
            <div className="details-dialog-video">
              <iframe
                src={safeVideoEmbedUrl}
                title={title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          )}
          {description && (
            <p className="details-dialog-description" id={descriptionId}>
              {description}
            </p>
          )}
          {children}
          {actionUrl && actionLabel && (
            <a
              className="details-dialog-action"
              href={actionUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {actionLabel}
            </a>
          )}
        </div>
      </dialog>
    </>
  )
}
