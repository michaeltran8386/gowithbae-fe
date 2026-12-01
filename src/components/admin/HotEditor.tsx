import { useDeferredValue, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, Plus, Search, Trash2 } from 'lucide-react'
import type { Schemas } from '../../api/client.ts'
import { useSearchPlaces } from '../../hooks/places.ts'
import { DEFAULT_HOT_TITLE, HotSection, MAX_HOT_PLACES } from '../discover/HotSection.tsx'
import { PlaceMedia } from '../place/PlaceMedia.tsx'
import { Dialog } from '../ui/Dialog.tsx'
import { Field } from '../ui/Field.tsx'
import { GhostButton, PrimaryButton, SecondaryButton } from '../ui/Button.tsx'
import { Panel } from './AdminUi.tsx'

export type HomeHot = NonNullable<Schemas['SiteContent']['homeHot']>

export const EMPTY_HOT: HomeHot = { title: DEFAULT_HOT_TITLE, tagline: '', placeIds: [], places: [] }

/** Gửi lên server chỉ title/tagline/placeIds; thứ tự placeIds theo đúng các thẻ admin đang thấy. */
export function hotPayload(hot: HomeHot): HomeHot {
  return { title: hot.title, tagline: hot.tagline, placeIds: (hot.places ?? []).map((p) => p.id) }
}

/**
 * Panel "Khu vực Đang hot" (trang chủ): tiêu đề, cụm từ theo mùa, chọn tối đa 4 quán đang hiển thị.
 * Chỉ tìm được nơi đang hiển thị (dùng API tìm kiếm công khai), nên không chọn nhầm nơi nháp/ẩn.
 */
export function HotEditor({
  value,
  onChange,
  onPreview,
  errors,
  hiddenCount,
}: {
  value: HomeHot
  onChange: (next: HomeHot) => void
  onPreview: () => void
  errors: Record<string, string>
  hiddenCount: number
}) {
  const [q, setQ] = useState('')
  const term = useDeferredValue(q.trim())
  const results = useSearchPlaces({ q: term, size: 6 }, term.length > 0)
  const places = value.places ?? []
  const full = places.length >= MAX_HOT_PLACES
  const setPlaces = (next: Schemas['PlaceCard'][]) => onChange({ ...value, places: next, placeIds: next.map((p) => p.id) })
  const move = (i: number, d: -1 | 1) => {
    const next = [...places]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    setPlaces(next)
  }

  return (
    <Panel
      title="Khu vực Đang hot (trang chủ)"
      className="lg:col-span-2"
      actions={
        <GhostButton icon={<Eye size={16} aria-hidden="true" />} onClick={onPreview}>
          Xem trước
        </GhostButton>
      }
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field.Root error={errors['homeHot.title']}>
            <Field.Label>Tiêu đề</Field.Label>
            <Field.Input value={value.title} maxLength={40} placeholder={DEFAULT_HOT_TITLE} onChange={(e) => onChange({ ...value, title: e.target.value })} />
            <Field.Error />
          </Field.Root>
          <Field.Root hint error={errors['homeHot.tagline']}>
            <Field.Label optional>Cụm từ theo mùa</Field.Label>
            <Field.Hint>Hiện thành nhãn nổi bật cạnh tiêu đề, vd. “Noel ấm áp”, “Valentine ngọt ngào”. Để trống thì không hiện.</Field.Hint>
            <Field.Input value={value.tagline} maxLength={60} placeholder="Noel ấm áp" onChange={(e) => onChange({ ...value, tagline: e.target.value })} />
            <Field.Error />
          </Field.Root>

          <div>
            <p className="text-sm font-semibold">
              Quán nổi bật <span className="font-normal text-ink-muted tabular">({places.length}/{MAX_HOT_PLACES})</span>
            </p>
            <p className="text-[13px] text-ink-muted">Chưa chọn quán nào thì trang chủ tự hiện 4 nơi nổi bật như trước.</p>
            {errors['homeHot.placeIds'] && (
              <p role="alert" className="mt-1 text-[13px] text-danger">
                {errors['homeHot.placeIds']}
              </p>
            )}
            {hiddenCount > 0 && (
              <p className="mt-1 rounded-control bg-peach-50 px-2.5 py-1.5 text-[13px]">
                {hiddenCount} quán đã chọn trước đây hiện không còn hiển thị nên không có trong danh sách; lưu lại sẽ bỏ hẳn.
              </p>
            )}
            <ol className="mt-2 flex flex-col gap-2">
              {places.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 rounded-control border border-line p-2">
                  <span className="w-5 text-center text-sm font-bold text-ink-muted tabular">{i + 1}</span>
                  <span className="relative block h-10 w-14 shrink-0 overflow-hidden rounded-md bg-action-soft">
                    <PlaceMedia url={p.coverUrl} name={p.name} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block truncate text-[12px] text-ink-muted">{p.areaName ?? '—'}</span>
                  </span>
                  <button type="button" aria-label={`Đưa ${p.name} lên`} disabled={i === 0} className="p-1 disabled:opacity-30" onClick={() => move(i, -1)}>
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button type="button" aria-label={`Đưa ${p.name} xuống`} disabled={i === places.length - 1} className="p-1 disabled:opacity-30" onClick={() => move(i, 1)}>
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                  <button type="button" aria-label={`Bỏ ${p.name}`} className="p-1 text-danger" onClick={() => setPlaces(places.filter((x) => x.id !== p.id))}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Field.Root hint>
            <Field.Label>Tìm quán để thêm</Field.Label>
            <Field.Hint>Chỉ tìm thấy quán đang hiển thị trên web.</Field.Hint>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <Field.Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên quán, khu vực…" className="pl-9" autoComplete="off" />
            </div>
          </Field.Root>
          {term && (
            <ul className="flex flex-col gap-1.5" aria-label="Kết quả tìm quán" aria-busy={results.isFetching}>
              {results.isPending && <li className="text-sm text-ink-muted">Đang tìm…</li>}
              {results.data?.items.length === 0 && <li className="text-sm text-ink-muted">Không tìm thấy quán nào.</li>}
              {results.data?.items.map((p) => {
                const picked = places.some((x) => x.id === p.id)
                return (
                  <li key={p.id} className="flex items-center gap-3 rounded-control border border-line p-2">
                    <span className="relative block h-10 w-14 shrink-0 overflow-hidden rounded-md bg-action-soft">
                      <PlaceMedia url={p.coverUrl} name={p.name} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      <span className="block truncate text-[12px] text-ink-muted">{p.areaName ?? '—'}</span>
                    </span>
                    <SecondaryButton
                      icon={<Plus size={16} aria-hidden="true" />}
                      disabled={picked || full}
                      aria-label={`Thêm ${p.name}`}
                      onClick={() => setPlaces([...places, p])}
                    >
                      {picked ? 'Đã chọn' : 'Thêm'}
                    </SecondaryButton>
                  </li>
                )
              })}
            </ul>
          )}
          {full && <p className="text-[13px] text-ink-muted">Đã đủ {MAX_HOT_PLACES} quán. Bỏ bớt một quán để thêm quán khác.</p>}
        </div>
      </div>
    </Panel>
  )
}

/** Xem trước đúng giao diện trang chủ trước khi lưu. `onConfirm` có thì hiện nút "Xác nhận và lưu". */
export function HotPreviewDialog({
  hot,
  onClose,
  onConfirm,
  pending,
}: {
  hot: HomeHot
  onClose: () => void
  onConfirm?: () => void
  pending?: boolean
}) {
  return (
    <Dialog
      open
      size="xl"
      onClose={onClose}
      title="Xem trước khu vực Đang hot"
      description="Đây là cách khu vực này hiện trên trang chủ."
      footer={
        <>
          <GhostButton onClick={onClose}>{onConfirm ? 'Sửa tiếp' : 'Đóng'}</GhostButton>
          {onConfirm && (
            <PrimaryButton pending={pending} onClick={onConfirm}>
              Xác nhận và lưu
            </PrimaryButton>
          )}
        </>
      }
    >
      <div className="rounded-block bg-page p-4 md:p-6">
        <div className="max-w-2xl">
          <HotSection preview title={hot.title} tagline={hot.tagline} places={hot.places ?? []} />
        </div>
        {(hot.places ?? []).length === 0 && (
          <p className="mt-3 text-[13px] text-ink-muted">Chưa chọn quán: trang chủ sẽ tự hiện 4 nơi nổi bật dưới tiêu đề này.</p>
        )}
      </div>
    </Dialog>
  )
}
