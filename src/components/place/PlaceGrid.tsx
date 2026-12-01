import type { Schemas } from '../../api/client.ts'
import { PlaceCard } from './PlaceCard.tsx'
import { AddToListButton, SaveButton } from './SaveToList.tsx'
import { CompareToggle } from './Compare.tsx'

/** Lưới thẻ địa điểm chuẩn cho trang khám phá/kết quả/bộ sưu tập: 1 / 2 cột theo layout thu gọn. */
export function PlaceGrid({ places }: { places: Schemas['PlaceCard'][] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {places.map((p, i) => (
        <li key={p.id} className="flex animate-card-rise" style={{ animationDelay: `${Math.min(i, 11) * 45}ms` }}>
          <PlaceCard.Root place={p} className="w-full">
            <PlaceCard.Media>
              {/* CR-002: tim = lưu vào "Đã lưu"; + = thêm vào danh sách đang chọn (bay vào icon list) */}
              <div className="absolute top-2 right-2 z-10 flex gap-1.5">
                <SaveButton placeId={p.id} placeName={p.name} />
                <AddToListButton place={p} />
              </div>
            </PlaceCard.Media>
            <PlaceCard.Body>
              <PlaceCard.Title />
              <PlaceCard.Meta />
              <PlaceCard.Tags />
              <div className="mt-auto flex items-end justify-between gap-2 border-t border-line pt-3">
                <PlaceCard.Price />
                <PlaceCard.Actions>
                  <CompareToggle placeId={p.id} placeName={p.name} />
                </PlaceCard.Actions>
              </div>
            </PlaceCard.Body>
          </PlaceCard.Root>
        </li>
      ))}
    </ul>
  )
}
