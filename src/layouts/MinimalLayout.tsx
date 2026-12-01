import { Outlet, useLocation } from 'react-router'
import { Logo } from '../components/ui/Logo.tsx'
import { PeachBackdrop } from '../components/ui/PeachBackdrop.tsx'
import { MockDataBanner } from './MockDataBanner.tsx'

/** Đăng nhập và link mời: không có điều hướng chính, đồng bộ giao diện Sunset Peach. */
export function MinimalLayout() {
  const { pathname } = useLocation()
  return (
    <div className="theme-peach min-h-dvh overflow-x-clip bg-[#f8dfd2] bg-[linear-gradient(135deg,#f9e2cc_0%,#f8dcd3_50%,#f4d5e0_100%)] bg-fixed">
      <MockDataBanner />
      <header className="sticky top-0 z-40 border-b border-[#f0cdbf]/70 bg-[#fbe6d8]/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-2xl items-center px-4 md:px-6">
          <Logo />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-2xl px-3 pt-4 pb-12 sm:px-4 md:pt-8">
        <div className="relative overflow-hidden rounded-[28px] border border-white/75 bg-[#fbe6dc] p-4 shadow-[0_14px_42px_rgba(196,120,110,0.2)] sm:p-6 md:p-8">
          <PeachBackdrop />
          <div key={pathname} className="relative animate-page-enter">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
