/**
 * Phản hồi khách 2026-12: khu vực "Đang hot" admin chỉnh (có xem trước), nút + nhấp nháy khi đến từ màn hình buổi hẹn,
 * thông báo tạo danh sách hiện lâu hơn.
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { session } from '../api/client.ts'
import { PlaceMedia } from '../components/place/PlaceMedia.tsx'
import { MOCK_ADMIN_TOKEN } from '../mocks/admin.ts'
import { supportDb } from '../mocks/adminSupport.ts'
import { placeId } from '../mocks/data.ts'
import { renderApp } from './render.tsx'

describe('Khu vực Đang hot', () => {
  it('trang chủ hiện cụm từ theo mùa và đúng các quán admin chọn, theo thứ tự', async () => {
    supportDb.content.homeHot = { title: 'Đang hot', tagline: 'Noel ấm áp', placeIds: [placeId(2), placeId(0)] }
    renderApp('/')
    const heading = await screen.findByRole('heading', { name: /Noel ấm áp/ })
    const section = heading.closest('section')!
    await waitFor(() => expect(within(section).getAllByRole('article')).toHaveLength(2))
    const names = within(section).getAllByRole('article').map((a) => within(a).getByRole('heading').textContent)
    expect(names).toEqual(['Sân thượng Hoàng Hôn', 'Xưởng gốm Đất Lành'])
  })

  it('admin chọn quán, phải xem trước rồi mới lưu được', async () => {
    session.setAccessToken(MOCK_ADMIN_TOKEN)
    const { user } = renderApp('/admin/content')
    const tagline = await screen.findByLabelText(/Cụm từ theo mùa/)
    await user.type(tagline, 'Noel ấm áp')
    await user.type(screen.getByLabelText(/Tìm quán để thêm/), 'Mái Hiên')
    await user.click(await screen.findByRole('button', { name: 'Thêm Cà phê Mái Hiên' }))

    await user.click(screen.getByRole('button', { name: 'Lưu nội dung' }))
    const dialog = await screen.findByRole('dialog', { name: 'Xem trước khu vực Đang hot' })
    expect(within(dialog).getByText('Noel ấm áp')).toBeInTheDocument()
    expect(within(dialog).getByText('Cà phê Mái Hiên')).toBeInTheDocument()
    expect(supportDb.content.homeHot?.tagline).toBe('') // chưa lưu khi chưa xác nhận

    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận và lưu' }))
    await waitFor(() => expect(supportDb.content.homeHot).toEqual({ title: 'Đang hot', tagline: 'Noel ấm áp', placeIds: [placeId(1)] }))
  })
})

describe('Gợi ý nút + từ màn hình buổi hẹn', () => {
  it('bấm "Khám phá địa điểm" thì nút + trên trang chủ nhấp nháy rồi tự dừng', async () => {
    const { user } = renderApp('/plans/new', { member: true })
    await user.click(await screen.findByRole('link', { name: 'Khám phá địa điểm' }))
    const add = (await screen.findAllByRole('button', { name: /^Thêm .* vào danh sách$/ }))[0]
    expect(add).toHaveClass('animate-add-hint')
    await waitFor(() => expect(add).not.toHaveClass('animate-add-hint'), { timeout: 5000 })
  }, 15000)
})

describe('PlaceMedia fallback khi ảnh lỗi 404', () => {
  it('chuyển sang khung giữ chỗ gọn gàng khi tải ảnh thất bại và khôi phục khi đổi sang URL khác', () => {
    const { rerender } = render(<PlaceMedia url="/api/v1/files/missing-id" name="The Monkey Gallery Dining" />)
    const img = screen.getByRole('img', { name: 'Ảnh The Monkey Gallery Dining' })
    fireEvent.error(img)

    expect(screen.queryByRole('img', { name: 'Ảnh The Monkey Gallery Dining' })).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'The Monkey Gallery Dining: chưa có ảnh' })).toBeInTheDocument()
    expect(screen.getByText('Chưa có ảnh')).toBeInTheDocument()

    rerender(<PlaceMedia url="/api/v1/files/valid-id" name="The Monkey Gallery Dining" />)
    expect(screen.getByRole('img', { name: 'Ảnh The Monkey Gallery Dining' })).toBeInTheDocument()
  })
})
