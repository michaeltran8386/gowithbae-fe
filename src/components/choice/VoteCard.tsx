import { X } from 'lucide-react'
import { Link } from 'react-router'
import type { Schemas } from '../../api/client.ts'
import { priceForTwo } from '../../lib/format.ts'
import { PlaceMedia } from '../place/PlaceMedia.tsx'
import { Heart } from '../ui/Heart.tsx'

/**
 * Một lựa chọn trong phiên cùng chọn: Thích / Bỏ qua dạng nhóm radio.
 * "Chưa trả lời" là trạng thái riêng, không chọn sẵn, không đồng nghĩa Bỏ qua (RULE-10, UX-05).
 */
export function VoteCard({
  candidate,
  onVote,
  disabled,
}: {
  candidate: Schemas['ChoiceCandidate']
  onVote: (preference: Schemas['VotePreference']) => void
  disabled: boolean
}) {
  const { place, myVote, mutualLike, available, likeCount } = candidate
  const groupName = `vote-${candidate.id}`
  const price = priceForTwo(place.price)

  return (
    <article
      className={`group grid grid-cols-[72px_1fr] gap-3 rounded-block border bg-white p-3 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:grid-cols-[96px_1fr] ${
        myVote === 'LIKE'
          ? 'border-action/45 shadow-[0_8px_24px_rgba(200,67,75,0.12)]'
          : myVote === 'SKIP'
            ? 'border-line/80 bg-white/85 opacity-85'
            : 'border-line hover:border-action/35 hover:shadow-xs'
      }`}
    >
      <div className="aspect-square overflow-hidden rounded-control [&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-105">
        <PlaceMedia url={place.coverUrl} name={place.name} />
      </div>
      <div className="min-w-0">
        <h3 className="font-semibold">
          <Link to={`/places/${place.id}`} className="hover:text-action">
            {place.name}
          </Link>
        </h3>
        <p className="text-[13px] text-ink-muted">
          {place.areaName ?? 'Chưa có thông tin khu vực'} · <span className="tabular">{price ?? 'Chưa có thông tin giá'}</span>
        </p>
        <p className="mt-1 text-[13px] font-semibold">
          {!available ? (
            <span className="text-attention">Nơi này không còn hiển thị</span>
          ) : mutualLike ? (
            <span className="inline-flex items-center gap-1 text-action-hover">
              <Heart size={14} /> Mọi người cùng thích
            </span>
          ) : myVote == null ? (
            <span className="text-attention">Bạn chưa trả lời</span>
          ) : null}
          {likeCount != null && likeCount > 0 && !mutualLike && (
            <span className="ml-2 font-normal text-ink-muted tabular">· {likeCount} lượt thích</span>
          )}
        </p>
      </div>
      <fieldset className="col-span-2 grid grid-cols-2 gap-2" disabled={disabled || !available}>
        <legend className="sr-only">Lựa chọn của bạn cho {place.name}</legend>
        <label
          className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border text-sm font-semibold transition-all duration-200 active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-action ${
            myVote === 'LIKE' ? 'border-action bg-action text-white shadow-xs' : 'border-line bg-white text-ink hover:border-action/50 hover:bg-action-soft/40'
          } has-disabled:cursor-not-allowed has-disabled:opacity-60`}
        >
          <input type="radio" name={groupName} className="sr-only" checked={myVote === 'LIKE'} onChange={() => onVote('LIKE')} />
          <Heart size={18} filled={myVote === 'LIKE'} className={myVote === 'LIKE' ? 'animate-heart-pop [&_path]:fill-white [&_path]:stroke-white' : ''} />
          Thích
        </label>
        <label
          className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border text-sm font-semibold transition-all duration-200 active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-action ${
            myVote === 'SKIP' ? 'border-ink bg-ink text-white shadow-xs' : 'border-line bg-white text-ink hover:border-ink/40 hover:bg-page'
          } has-disabled:cursor-not-allowed has-disabled:opacity-60`}
        >
          <input type="radio" name={groupName} className="sr-only" checked={myVote === 'SKIP'} onChange={() => onVote('SKIP')} />
          <X size={18} aria-hidden="true" />
          Bỏ qua
        </label>
      </fieldset>
    </article>
  )
}
