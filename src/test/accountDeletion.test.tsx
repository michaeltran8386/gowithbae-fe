/**
 * Khôi phục và xóa tài khoản trong trang quản trị (MSW). Quy tắc thật ở backend có AccountDeletionApiTest.
 */
import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { session } from '../api/client.ts'
import { MOCK_ADMIN_TOKEN, adminDb } from '../mocks/admin.ts'
import { server } from '../mocks/server.ts'
import { renderApp } from './render.tsx'

const PENDING = '0000000a-0000-4000-8000-000000000004' // roi-di@example.com, đang chờ xóa
const ACTIVE = '0000000a-0000-4000-8000-000000000002' // linh@example.com

function renderAdmin(path: string) {
  session.setAccessToken(MOCK_ADMIN_TOKEN)
  return renderApp(path)
}
const user = (id: string) => adminDb.users.find((u) => u.id === id)!

describe('Tài khoản đang chờ xóa', () => {
  it('hiện ngày tự xóa, ẩn Khóa/Vai trò, khôi phục cần lý do', async () => {
    const { user: ui } = renderAdmin(`/admin/users/${PENDING}`)
    expect(await screen.findByText(/Hệ thống sẽ tự xóa vào/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Vai trò' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Khóa' })).not.toBeInTheDocument()

    await ui.click(screen.getByRole('button', { name: 'Khôi phục' }))
    const dialog = await screen.findByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Khôi phục' })
    expect(confirm).toBeDisabled()
    await ui.type(within(dialog).getByLabelText(/Lý do/), 'Người dùng nhờ giữ lại')
    await ui.click(confirm)
    expect(await screen.findByText('Đã khôi phục tài khoản')).toBeInTheDocument()
    expect(user(PENDING).status).toBe('ACTIVE')
    expect(await screen.findByRole('button', { name: 'Vai trò' })).toBeInTheDocument()
  })

  it('xóa ngay phải gõ đúng email và có lý do', async () => {
    const { user: ui } = renderAdmin(`/admin/users/${PENDING}`)
    await ui.click(await screen.findByRole('button', { name: 'Xóa ngay' }))
    const dialog = await screen.findByRole('dialog')
    const erase = within(dialog).getByRole('button', { name: 'Xóa vĩnh viễn' })
    await ui.type(within(dialog).getByLabelText(/Lý do/), 'Theo yêu cầu')
    await ui.type(within(dialog).getByLabelText('Gõ lại email để xác nhận'), 'sai@example.com')
    expect(erase).toBeDisabled()
    await ui.clear(within(dialog).getByLabelText('Gõ lại email để xác nhận'))
    await ui.type(within(dialog).getByLabelText('Gõ lại email để xác nhận'), 'ROI-DI@example.com')
    await ui.click(erase)

    expect(await screen.findByText(/Tài khoản đã bị xóa/)).toBeInTheDocument()
    expect(user(PENDING).status).toBe('DELETED')
    expect(screen.queryByRole('button', { name: 'Khôi phục' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Vùng nguy hiểm' })).not.toBeInTheDocument()
  })
})

describe('Xóa tài khoản đang hoạt động', () => {
  it('có ở Vùng nguy hiểm cuối trang và xóa được', async () => {
    const { user: ui } = renderAdmin(`/admin/users/${ACTIVE}`)
    await ui.click(await screen.findByRole('button', { name: 'Xóa tài khoản' }))
    const dialog = await screen.findByRole('dialog')
    await ui.type(within(dialog).getByLabelText('Gõ lại email để xác nhận'), 'linh@example.com')
    await ui.type(within(dialog).getByLabelText(/Lý do/), 'Tài khoản rác')
    await ui.click(within(dialog).getByRole('button', { name: 'Xóa vĩnh viễn' }))
    expect(await screen.findByText('Đã xóa tài khoản')).toBeInTheDocument()
    expect(user(ACTIVE).status).toBe('DELETED')
  })

  it('không có nút xóa trên chính tài khoản của mình', async () => {
    renderAdmin(`/admin/users/${adminDb.admin.id}`)
    expect(await screen.findByRole('button', { name: 'Vai trò' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Xóa tài khoản' })).not.toBeInTheDocument()
  })
})

describe('Thành viên yêu cầu xóa tài khoản (/account)', () => {
  it('báo lỗi khi gõ sai chữ XÓA; gõ đúng thì gửi yêu cầu, không gọi /auth/logout và về trang chủ', async () => {
    let logoutCalled = false
    server.use(
      http.post('*/api/v1/auth/logout', () => {
        logoutCalled = true
        return HttpResponse.json({ status: 401, title: 'Chưa đăng nhập', detail: 'Chưa đăng nhập' }, { status: 401 })
      }),
    )

    const { user: ui, router } = renderApp('/account', { member: true })
    await ui.click(await screen.findByRole('button', { name: 'Yêu cầu xóa tài khoản' }))
    const dialog = await screen.findByRole('dialog')

    await ui.type(within(dialog).getByLabelText(/Gõ “XÓA”/), 'xoa')
    await ui.click(within(dialog).getByRole('button', { name: 'Gửi yêu cầu xóa' }))
    expect(within(dialog).getByText(/Hãy gõ đúng chữ “XÓA”/)).toBeInTheDocument()

    await ui.clear(within(dialog).getByLabelText(/Gõ “XÓA”/))
    await ui.type(within(dialog).getByLabelText(/Gõ “XÓA”/), 'XÓA')
    await ui.click(within(dialog).getByRole('button', { name: 'Gửi yêu cầu xóa' }))

    expect(await screen.findByText('Đã nhận yêu cầu xóa tài khoản')).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(session.getAccessToken()).toBeNull()
    expect(logoutCalled).toBe(false)
  })

  it('hiển thị lỗi từ API ngay trong hộp thoại khi không đủ điều kiện xóa', async () => {
    server.use(
      http.post('*/api/v1/me/deletion-request', () =>
        HttpResponse.json(
          { status: 409, title: 'Xung đột trạng thái', detail: 'Không thể xóa quản trị viên tối cao duy nhất', code: 'LAST_SUPER_ADMIN' },
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    )

    const { user: ui } = renderApp('/account', { member: true })
    await ui.click(await screen.findByRole('button', { name: 'Yêu cầu xóa tài khoản' }))
    const dialog = await screen.findByRole('dialog')
    await ui.type(within(dialog).getByLabelText(/Gõ “XÓA”/), 'XÓA')
    await ui.click(within(dialog).getByRole('button', { name: 'Gửi yêu cầu xóa' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Không thể xóa quản trị viên tối cao duy nhất')
  })
})
