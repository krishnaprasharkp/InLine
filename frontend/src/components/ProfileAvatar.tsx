import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { X } from 'lucide-react'
import type { User } from '../types'

const defaults = Array.from(
  { length: 5 },
  (_, index) => `/avatars/avatar-${index + 1}.svg`
)

interface Props {
  user: User
}

export default function ProfileAvatar({ user }: Props) {
  const storageKey = `inline_avatar_${user.id}`

  const [saved, setSaved] = useState(() => {
    try {
      return localStorage.getItem(storageKey) || defaults[0]
    } catch {
      return defaults[0]
    }
  })

  const [draft, setDraft] = useState(saved)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)

  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', handleEscape)

    return () =>
      window.removeEventListener('keydown', handleEscape)
  }, [open])

  function showEditor() {
    setDraft(saved)
    setError('')
    setOpen(true)
  }

  async function uploadPhoto(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    setError('')

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG or WebP image.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be smaller than 2 MB.')
      return
    }

    setProcessing(true)
    const url = URL.createObjectURL(file)

    try {
      const image = new Image()
      image.src = url
      await image.decode()

      const canvas = document.createElement('canvas')
      canvas.width = 256
      canvas.height = 256

      const context = canvas.getContext('2d')

      if (!context) throw new Error('Image processing unavailable.')

      const size = Math.min(image.width, image.height)

      context.drawImage(
        image,
        (image.width - size) / 2,
        (image.height - size) / 2,
        size,
        size,
        0,
        0,
        256,
        256
      )

      setDraft(canvas.toDataURL('image/webp', 0.9))
    } catch {
      setError('Unable to read this image.')
    } finally {
      URL.revokeObjectURL(url)
      setProcessing(false)
    }
  }

  function saveProfile() {
    try {
      localStorage.setItem(storageKey, draft)
      setSaved(draft)
      setOpen(false)
    } catch {
      setError('Unable to save photo in browser storage.')
    }
  }

  return (
    <>
      <button
        className="profile-avatar-trigger"
        onClick={showEditor}
        aria-label="Edit profile picture"
      >
        <img src={saved} alt="Your profile" />
      </button>

      {open && (
        <div
          className="profile-backdrop"
          onClick={() => setOpen(false)}
        >
          <section
            className="profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-title"
            onClick={e => e.stopPropagation()}
          >
            <div className="profile-dialog-header">
              <h2 id="profile-title">Edit profile</h2>

              <button
                aria-label="Close profile"
                onClick={() => setOpen(false)}
              >
                <X size={21} />
              </button>
            </div>

            <div className="profile-preview">
              <img src={draft} alt="Selected profile picture" />
              <strong>{user.email}</strong>
              <span>
                {user.role === 'admin'
                  ? 'Administrator'
                  : 'Customer'}
              </span>
            </div>

            <div className="avatar-selection">
              <h3>Choose an avatar</h3>

              <div className="avatar-options">
                {defaults.map((src, index) => (
                  <button
                    key={src}
                    className={
                      draft === src
                        ? 'avatar-option selected'
                        : 'avatar-option'
                    }
                    aria-label={`Select avatar ${index + 1}`}
                    aria-pressed={draft === src}
                    onClick={() => setDraft(src)}
                  >
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            </div>

            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={uploadPhoto}
              hidden
            />

            <button
              className="profile-upload"
              disabled={processing}
              onClick={() => fileInput.current?.click()}
            >
              {processing
                ? 'Processing image...'
                : 'Upload from device'}
              <small>JPG, PNG or WebP. Max 2 MB.</small>
            </button>

            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}

            <div className="profile-footer">
              <button
                className="profile-cancel"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>

              <button
                className="profile-save"
                disabled={processing}
                onClick={saveProfile}
              >
                Save changes
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
