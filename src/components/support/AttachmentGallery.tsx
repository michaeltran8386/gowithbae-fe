import { useEffect, useId, useRef, useState } from 'react'
import { Download, ImagePlus, LoaderCircle, RotateCw, X, ZoomIn } from 'lucide-react'
import { session, type Schemas } from '../../api/client.ts'
import { MAX_SUPPORT_ATTACHMENTS, type QueuedAttachment } from '../../hooks/supportAttachments.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { SecondaryButton } from '../ui/Button.tsx'

const API_BASE = (import.meta.env.VITE_API_BASE || '/api/v1').replace(/\/$/, '')

function resolveAttachmentUrl(url: string): string {
  if (url.startsWith('/api/v1/') && API_BASE !== '/api/v1') {
    return `${API_BASE}${url.slice('/api/v1'.length)}`
  }
  return url
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => reject(reader.error ?? new Error('Không đọc được tệp ảnh'))
    reader.readAsDataURL(blob)
  })
}

function formatBytes(sizeBytes: number): string {
  if (sizeBytes < 1024) return `${sizeBytes} B`
  const kb = Math.ceil(sizeBytes / 1024)
  if (kb < 1024) return `${kb} KB`
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
}

function fileExtension(contentType: string): string {
  return contentType === 'image/png' ? 'png' : 'jpg'
}

/**
 * Hiển thị danh sách ảnh đính kèm:
 * - Tải qua fetch kèm `Authorization: Bearer ...` cho endpoint riêng tư `/api/v1/...` (do `<img>` không tự gắn header).
 * - Hỗ trợ xem trực tiếp `data:` / `blob:` (trong chế độ mock hoặc xem trước cục bộ) và mở popup phóng to.
 */
export function AttachmentGallery({
  attachments,
  label = 'Ảnh đính kèm',
  className = '',
}: {
  attachments?: Schemas['StoredFile'][] | null
  label?: string
  className?: string
}) {
  if (!attachments || attachments.length === 0) return null

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {attachments.map((file, index) => (
        <AttachmentTile
          key={file.id}
          file={file}
          label={attachments.length > 1 ? `${label} ${index + 1}` : label}
        />
      ))}
    </div>
  )
}

function AttachmentTile({ file, label }: { file: Schemas['StoredFile']; label: string }) {
  const url = file.url ?? null
  const isDirectUrl = !!url && (url.startsWith('data:') || url.startsWith('blob:'))
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [previewOpen, setPreviewOpen] = useState(false)

  const src = isDirectUrl ? url : loadedSrc
  const loading = !!url && !isDirectUrl && !loadedSrc && !failed

  useEffect(() => {
    if (!url || isDirectUrl) return

    let cancelled = false
    let objectUrl: string | null = null
    const controller = new AbortController()
    const token = session.getAccessToken()

    fetch(resolveAttachmentUrl(url), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const blob = await res.blob()
        if (typeof URL.createObjectURL === 'function') {
          objectUrl = URL.createObjectURL(blob)
          return objectUrl
        }
        return blobToDataUrl(blob)
      })
      .then((nextSrc) => {
        if (cancelled) {
          if (objectUrl && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(objectUrl)
          return
        }
        setFailed(false)
        setLoadedSrc(nextSrc)
      })
      .catch((err) => {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return
        setLoadedSrc(null)
        setFailed(true)
      })

    return () => {
      cancelled = true
      controller.abort()
      if (objectUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [url, isDirectUrl, attempt])

  if (!url) {
    return (
      <div className="rounded-control border border-line bg-page px-2.5 py-1.5 text-xs text-ink-muted">
        {label} ({formatBytes(file.sizeBytes)})
      </div>
    )
  }

  if (failed) {
    return (
      <div className="flex items-center gap-2 rounded-control border border-danger/30 bg-danger-soft px-2.5 py-1.5 text-xs text-danger">
        <span>Không tải được {label.toLowerCase()}</span>
        <button
          type="button"
          className="inline-flex items-center gap-1 font-semibold underline"
          onClick={() => {
            setFailed(false)
            setLoadedSrc(null)
            setAttempt((n) => n + 1)
          }}
        >
          <RotateCw size={12} aria-hidden="true" />
          Thử lại
        </button>
      </div>
    )
  }

  if (loading || !src) {
    return (
      <div
        role="status"
        aria-label={`Đang tải ${label.toLowerCase()}`}
        className="flex h-24 w-24 items-center justify-center rounded-control border border-line bg-page text-ink-muted"
      >
        <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
      </div>
    )
  }

  const ext = fileExtension(file.contentType)

  return (
    <>
      <button
        type="button"
        aria-label={`Xem ${label}`}
        onClick={() => setPreviewOpen(true)}
        className="group relative overflow-hidden rounded-control border border-line bg-white text-left shadow-xs transition hover:border-action focus:outline-none focus:ring-2 focus:ring-action/30"
      >
        <img src={src} alt={label} className="h-24 w-24 object-cover sm:h-28 sm:w-28" />
        <span className="pointer-events-none absolute right-1 bottom-1 inline-flex items-center gap-1 rounded bg-ink/75 px-1.5 py-0.5 text-[10px] font-medium text-white opacity-90 transition group-hover:opacity-100">
          <ZoomIn size={11} aria-hidden="true" />
          Phóng to
        </span>
      </button>

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} size="xl" title={label}>
        <div className="flex flex-col gap-3">
          <div className="overflow-hidden rounded-control border border-line bg-page p-2">
            <img src={src} alt={label} className="mx-auto max-h-[70vh] w-auto max-w-full rounded object-contain" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>
              {file.contentType} · {formatBytes(file.sizeBytes)}
            </span>
            <a
              href={src}
              download={`gowithbae-${file.id}.${ext}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-page"
            >
              <Download size={14} aria-hidden="true" />
              Tải ảnh
            </a>
          </div>
        </div>
      </Dialog>
    </>
  )
}

export function SupportAttachmentPickerButton({
  onSelect,
  disabled,
  count,
}: {
  onSelect: (files: FileList) => void
  disabled?: boolean
  count: number
}) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/png,image/jpeg"
        multiple
        className="sr-only"
        aria-label="Chọn ảnh đính kèm (PNG hoặc JPEG)"
        disabled={disabled || count >= MAX_SUPPORT_ATTACHMENTS}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onSelect(e.target.files)
          }
          e.target.value = ''
        }}
      />
      <SecondaryButton
        icon={<ImagePlus size={16} aria-hidden="true" />}
        disabled={disabled || count >= MAX_SUPPORT_ATTACHMENTS}
        onClick={() => inputRef.current?.click()}
      >
        Đính kèm ảnh{count > 0 ? ` (${count}/${MAX_SUPPORT_ATTACHMENTS})` : ''}
      </SecondaryButton>
    </>
  )
}

export function SupportAttachmentPreviewStrip({
  items,
  onRemove,
  error,
}: {
  items: QueuedAttachment[]
  onRemove: (key: string) => void
  error?: string
}) {
  if (items.length === 0 && !error) return null

  return (
    <div className="flex flex-col gap-2">
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Ảnh đã chọn">
          {items.map((item) => (
            <li
              key={item.key}
              className="relative flex items-center gap-2 rounded-control border border-line bg-page p-1.5 pr-7 text-xs text-ink"
            >
              {item.previewUrl ? (
                <img src={item.previewUrl} alt={item.file.name} className="h-10 w-10 rounded object-cover" />
              ) : (
                <span className="rounded bg-white px-2 py-1 text-[11px] font-medium text-ink-muted">Ảnh</span>
              )}
              <div className="max-w-36 truncate">
                <p className="truncate font-medium">{item.file.name}</p>
                <p className="text-[11px] text-ink-muted">{formatBytes(item.file.size)}</p>
              </div>
              <button
                type="button"
                aria-label={`Bỏ ảnh ${item.file.name}`}
                onClick={() => onRemove(item.key)}
                className="absolute top-1 right-1 inline-flex size-5 items-center justify-center rounded-full text-ink-muted hover:bg-white hover:text-danger"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
