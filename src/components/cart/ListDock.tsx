import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check, ChevronRight, Pencil, Plus, X } from 'lucide-react'
import { nextListName, useCart } from '../../app/cart.tsx'
import type { Schemas } from '../../api/client.ts'
import { fieldErrors, problemMessage } from '../../api/problem.ts'
import { useSavedListMutations, useSavedLists } from '../../hooks/saved.ts'
import { resolveActiveList } from '../place/SaveToList.tsx'
import { Heart } from '../ui/Heart.tsx'
import { useToast } from '../ui/Toast.tsx'
import { ListIcon } from './CartIcons.tsx'

/**
 * Vị trí: màn ≥1280px nằm giữa mép phải (khoảng trống ngoài nội dung); màn hẹp hơn ở góc dưới phải để không che nút trên thẻ.
 * Icon list nổi ở mép phải khi lướt địa điểm (CR-002). Là đích của hiệu ứng "bay vào list";
 * bấm vào để xem/đổi danh sách mà nút "+" đang thêm vào, hoặc tạo danh sách mới.
 */
export function ListDock() {
  const lists = useSavedLists()
  const cart = useCart()
  const { create } = useSavedListMutations()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const panelId = useId()
  const root = useRef<HTMLDivElement>(null)
  const active = resolveActiveList(lists.data, cart.state.activeListId)
  const count = active?.placeCount ?? 0
  const registerDock = cart.actions.registerDock
  const dockRef = useCallback((el: HTMLButtonElement | null) => registerDock(el), [registerDock])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const createList = () =>
    create.mutate(nextListName(lists.data ?? []), {
      onSuccess: (l) => {
        cart.actions.setActiveList(l.id)
        setEditingId(l.id) // vừa tạo thì mở luôn ô đặt tên, khỏi kẹt với "Danh sách N"
        toast.show(`Đã tạo “${l.name}”. Bấm + trên địa điểm để thêm vào.`, { duration: 7000 })
      },
      onError: (e) => toast.show(problemMessage(e), { tone: 'error' }),
    })

  return (
    <div
      ref={root}
      className="fixed right-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 md:right-5 md:bottom-24 xl:top-1/2 xl:bottom-auto xl:-translate-y-1/2"
    >
      <button
        ref={dockRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={active ? `Danh sách đang chọn: ${active.name}, ${count} địa điểm` : 'Danh sách: chưa có danh sách'}
        onClick={() => {
          setOpen((o) => !o)
          setEditingId(null)
        }}
        className="relative flex size-13 items-center justify-center rounded-full border border-line bg-white text-action shadow-raised transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-action"
      >
        <ListIcon size={26} />
        {count > 0 && (
          <span aria-hidden="true" className="absolute -top-1 -left-1 min-w-5 rounded-full bg-attention px-1 text-center text-[11px] leading-5 font-bold text-white tabular">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Chọn danh sách cho nút +"
          className="animate-panel-in absolute right-full bottom-0 mr-3 w-72 max-w-[calc(100vw-5rem)] rounded-block xl:top-1/2 xl:bottom-auto xl:-translate-y-1/2 border border-line bg-white p-3 shadow-raised"
        >
          <p className="px-1 text-[13px] text-ink-muted">Nút + sẽ thêm vào:</p>
          <ul className="mt-2 flex max-h-64 flex-col gap-1 overflow-y-auto">
            {lists.data?.map((l) => (
              <li key={l.id}>
                {editingId === l.id ? (
                  <RenameRow list={l} onDone={() => setEditingId(null)} />
                ) : (
                  <DockRow
                    list={l}
                    selected={l.id === active?.id}
                    onSelect={() => {
                      cart.actions.setActiveList(l.id)
                      setOpen(false)
                    }}
                    onRename={() => setEditingId(l.id)}
                  />
                )}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
            <button
              type="button"
              disabled={create.isPending}
              onClick={createList}
              className="flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold text-action hover:bg-action-soft disabled:opacity-60"
            >
              <Plus size={16} aria-hidden="true" /> Danh sách mới
            </button>
            {active && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  navigate(`/saved/${active.id}`)
                }}
                className="flex min-h-11 items-center gap-2 rounded-control px-3 text-sm hover:bg-page"
              >
                <span className="flex-1 text-left">Mở “{active.name}”</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
            <Link to="/saved" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-2 rounded-control px-3 text-sm hover:bg-page">
              <span className="flex-1">Mở giỏ hẹn</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

function DockRow({
  list,
  selected,
  onSelect,
  onRename,
}: {
  list: Schemas['SavedListSummary']
  selected: boolean
  onSelect: () => void
  onRename: () => void
}) {
  return (
    <div className={`group flex items-center rounded-control ${selected ? 'bg-action-soft text-action' : 'hover:bg-page'}`}>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control pl-3 text-left text-sm ${selected ? 'font-semibold' : ''}`}
      >
        {list.isDefault ? <Heart size={16} /> : <span className="size-4 shrink-0" aria-hidden="true" />}
        <span className="min-w-0 flex-1 truncate">{list.name}</span>
        <span className="text-[12px] text-ink-muted tabular">{list.placeCount}</span>
        {selected && <Check size={16} className="shrink-0" aria-hidden="true" />}
      </button>
      <button
        type="button"
        aria-label={`Đổi tên ${list.name}`}
        title="Đổi tên"
        onClick={onRename}
        className="ml-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-white hover:text-action focus-visible:outline-2 focus-visible:outline-action"
      >
        <Pencil size={15} aria-hidden="true" />
      </button>
    </div>
  )
}

/** Sửa tên ngay trong panel: Enter lưu, Esc hoặc nút X để hủy. */
function RenameRow({ list, onDone }: { list: Schemas['SavedListSummary']; onDone: () => void }) {
  const { rename } = useSavedListMutations()
  const toast = useToast()
  const [name, setName] = useState(list.name)
  const [error, setError] = useState<string | null>(null)
  const errorId = useId()

  const submit = () => {
    const next = name.trim()
    if (!next) return setError('Hãy đặt tên danh sách')
    if (next === list.name) return onDone()
    rename.mutate(
      { listId: list.id, name: next },
      {
        onSuccess: () => {
          toast.show(`Đã đổi tên thành “${next}”`)
          onDone()
        },
        onError: (e) => setError(fieldErrors(e).name ?? problemMessage(e)),
      },
    )
  }

  return (
    <form
      className="rounded-control bg-action-soft p-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="flex items-center gap-1">
        <input
          autoFocus
          value={name}
          maxLength={100}
          aria-label={`Tên mới cho ${list.name}`}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation() // chỉ hủy sửa, không đóng cả panel
              onDone()
            }
          }}
          className="min-h-9 min-w-0 flex-1 rounded-control border border-line bg-white px-2.5 text-sm focus:border-action focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Lưu tên"
          disabled={rename.isPending}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-action text-white hover:bg-action-hover disabled:opacity-60"
        >
          <Check size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Hủy đổi tên"
          onClick={onDone}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-white"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="px-1 pt-1 text-[12px] text-danger">
          {error}
        </p>
      )}
    </form>
  )
}
