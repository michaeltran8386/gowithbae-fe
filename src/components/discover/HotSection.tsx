import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight, MapPin } from 'lucide-react'
import type { Schemas } from '../../api/client.ts'
import { priceForTwo } from '../../lib/format.ts'
import { PlaceCard } from '../place/PlaceCard.tsx'
import { PlaceMedia } from '../place/PlaceMedia.tsx'
import { AddToListButton, SaveButton } from '../place/SaveToList.tsx'
import { ErrorState, Skeleton } from '../ui/StateView.tsx'

export const DEFAULT_HOT_TITLE = 'Đang hot'
export const MAX_HOT_PLACES = 4

/**
 * Khu vực "Đang hot" ở trang chủ: tiêu đề + cụm từ theo mùa (admin chỉnh) và tối đa 4 thẻ địa điểm.
 * Dùng chung cho trang chủ và bản xem trước trong trang quản trị (`preview`: không bấm được, không gọi API lưu).
 */
export function HotSection({
  title,
  tagline,
  places,
  pending = false,
  error,
  onRetry,
  preview = false,
}: {
  title?: string | null
  tagline?: string | null
  places: Schemas['PlaceCard'][]
  pending?: boolean
  error?: unknown
  onRetry?: () => void
  preview?: boolean
}) {
  const heading = title?.trim() || DEFAULT_HOT_TITLE
  const phrase = tagline?.trim()

  let body: ReactNode
  if (pending) {
    body = (
      <div className="grid grid-cols-2 gap-3.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    )
  } else if (error) {
    body = <ErrorState error={error} onRetry={onRetry} />
  } else if (places.length === 0) {
    body = <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-muted">Chưa chọn địa điểm nào.</p>
  } else {
    body = (
      <ul className="grid min-w-0 grid-cols-2 gap-3.5">
        {places.slice(0, MAX_HOT_PLACES).map((p, i) => (
          <li key={p.id} className="flex min-w-0 animate-card-rise" style={{ animationDelay: `${i * 60}ms` }}>
            <HotCard place={p} preview={preview} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <section aria-labelledby={preview ? undefined : 'hot-heading'} aria-label={preview ? `Xem trước: ${heading}` : undefined} className="flex min-w-0 flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id={preview ? undefined : 'hot-heading'} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[19px] font-extrabold text-[#23304e]">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-lg leading-none">
              🔥
            </span>
            <span>{heading}</span>
          </span>
          {phrase && (
            <span className="rounded-full bg-gradient-to-r from-[#e56b70] to-[#f59e0b] px-2.5 py-0.5 text-[13px] font-bold text-white shadow-2xs">
              {phrase}
            </span>
          )}
        </h2>
        {preview ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#4a5578]">
            Xem thêm <ArrowRight size={13} aria-hidden="true" />
          </span>
        ) : (
          <Link to="/search" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#4a5578] hover:text-[#23304e] hover:underline">
            <span>Xem thêm</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        )}
      </div>
      {/* Bản xem trước: chặn bấm/tab vào thẻ để admin không lỡ tay lưu hay rời trang */}
      <div inert={preview || undefined}>{body}</div>
    </section>
  )
}

function HotCard({ place: p, preview }: { place: Schemas['PlaceCard']; preview: boolean }) {
  const price = priceForTwo(p.price)
  const tagText = p.tags
    .slice(0, 2)
    .map((t) => t.name)
    .join(' · ')
  return (
    <PlaceCard.Root
      place={p}
      className="w-full rounded-2xl border-[#efe3e6] bg-white shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-raised"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-t-2xl bg-[#f5eff5] [&_img]:transition-transform [&_img]:duration-500 [&_img]:ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:[&_img]:scale-[1.05]">
        <PlaceMedia url={p.coverUrl} name={p.name} />
        {/* Tim (lưu vào "Đã lưu") + nút + (thêm vào danh sách đang chọn), kiểu trong suốt như thiết kế */}
        {!preview && (
          <div className="absolute top-2 right-2 z-10 flex gap-1.5">
            <SaveButton placeId={p.id} placeName={p.name} variant="glass" />
            <AddToListButton place={p} variant="glass" />
          </div>
        )}
        {(tagText || price) && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 bottom-2 flex">
            <span className="max-w-full truncate rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
              {[tagText, price].filter(Boolean).join(' · ')}
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <PlaceCard.Title className="text-[14px] leading-5 text-[#23304e]" />
        <div className="mt-auto flex items-center justify-between gap-1 pt-0.5 text-[11.5px] text-[#66708a]">
          <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
            <MapPin size={11} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{p.areaName ?? 'Quận 1'}, HCM</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#5b647d] tabular">
            <span className="text-[#f59e0b]" aria-hidden="true">
              ★
            </span>
            <span>{price ?? 'Mới'}</span>
          </span>
        </div>
      </div>
    </PlaceCard.Root>
  )
}
