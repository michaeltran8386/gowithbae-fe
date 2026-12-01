import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, CalendarHeart, HeartHandshake, LockKeyhole, MapPinPlus, ShieldCheck } from 'lucide-react'
import { ApiError, fieldErrors, problemMessage } from '../api/problem.ts'
import { useAuth } from '../app/auth.tsx'
import { useAuthMutations } from '../hooks/account.ts'
import { Field } from '../components/ui/Field.tsx'
import { GhostButton, PrimaryButton } from '../components/ui/Button.tsx'
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton.tsx'
import { Heart } from '../components/ui/Heart.tsx'

const RESEND_SECONDS = 60 // tham số tạm, chốt theo OQ-06

/** Chỉ cho phép quay về đường dẫn nội bộ (tránh open redirect). */
function safeReturnTo(value: string | null) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/'
}

const INTENT_REASON: Record<string, string> = {
  save: 'Đăng nhập để lưu địa điểm vào danh sách của bạn.',
  add: 'Đăng nhập để thêm địa điểm vào giỏ hẹn của bạn.',
  plan: 'Đăng nhập để lưu kế hoạch buổi hẹn.',
}

/**
 * S-06 Đăng nhập — CR-002: thành viên chỉ dùng Google (1 chạm, không chờ mã email).
 * Tài khoản quản trị vẫn dùng email + mã một lần + Authenticator (`?staff=1`).
 */
export function LoginPage() {
  const { state, actions, meta } = useAuth()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { google } = useAuthMutations()
  const returnTo = safeReturnTo(params.get('returnTo'))
  const intent = params.get('intent')
  const destination = intent ? `${returnTo}${returnTo.includes('?') ? '&' : '?'}intent=${encodeURIComponent(intent)}` : returnTo

  if (params.get('staff') === '1')
    return (
      <StaffOtpLogin
        onBack={() => {
          const next = new URLSearchParams(params)
          next.delete('staff')
          setParams(next, { replace: true })
        }}
      />
    )
  if (state.status === 'member') return <Navigate to={meta.isAdmin && destination === '/' ? '/admin' : destination} replace />

  const googleCode = google.error instanceof ApiError ? google.error.problem.code : undefined

  return (
    <div key="member" className="animate-tab-panel overflow-hidden rounded-[24px] border border-[#efe3e6] bg-white/95 shadow-[0_14px_38px_rgba(196,100,90,0.14)]">
      {/* Banner đầu thẻ đồng bộ ảnh đêm lãng mạn & tông Sunset Peach */}
      <div className="relative overflow-hidden bg-[#1e1b30] px-5 pt-6 pb-5 text-white md:px-8 md:pt-7 md:pb-6">
        <img
          src="/images/hero-bg.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(24,20,38,0.92)_0%,rgba(44,29,56,0.82)_60%,rgba(190,64,74,0.52)_100%)]"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-3 py-1 text-xs font-semibold text-[#ffe2db] backdrop-blur-xs">
            <Heart size={12} />
            <span>Hẹn hò nhẹ nhàng, đúng gu hai bạn</span>
          </span>
          <h1 className="mt-3 text-2xl leading-tight font-extrabold tracking-tight text-white md:text-[26px]">Đăng nhập GoWithBae</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-white/90">
            {(intent && INTENT_REASON[intent]) ?? 'Đăng nhập để lưu địa điểm, rủ mọi người cùng chọn và quản lý buổi hẹn.'}
          </p>
        </div>
      </div>

      <div className="p-5 md:px-8 md:py-6">
        {/* Điểm nổi bật gọn gàng */}
        <ul className="mb-5 grid gap-2 sm:grid-cols-3" aria-label="Quyền lợi khi đăng nhập">
          <li className="flex items-center gap-2 rounded-xl border border-[#f5dcd4] bg-[#fdf5f2] px-3 py-2 text-xs font-semibold text-[#8c2f37]">
            <MapPinPlus size={14} className="shrink-0 text-[#c8434b]" aria-hidden="true" />
            <span>Lưu nơi yêu thích</span>
          </li>
          <li className="flex items-center gap-2 rounded-xl border border-[#f5dcd4] bg-[#fdf5f2] px-3 py-2 text-xs font-semibold text-[#8c2f37]">
            <HeartHandshake size={14} className="shrink-0 text-[#c8434b]" aria-hidden="true" />
            <span>Rủ người ấy chọn</span>
          </li>
          <li className="flex items-center gap-2 rounded-xl border border-[#f5dcd4] bg-[#fdf5f2] px-3 py-2 text-xs font-semibold text-[#8c2f37]">
            <CalendarHeart size={14} className="shrink-0 text-[#c8434b]" aria-hidden="true" />
            <span>Nhắc lịch buổi hẹn</span>
          </li>
        </ul>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#f2ded9] bg-[#fffaf8] p-4 sm:p-5">
          <GoogleSignInButton
            disabled={google.isPending}
            onCredential={(idToken) =>
              google.mutate(idToken, {
                onSuccess: (token) => {
                  actions.signIn(token)
                  navigate(destination, { replace: true })
                },
              })
            }
          />
          {google.isPending && (
            <p role="status" className="text-center text-sm font-medium text-ink-muted">
              Đang đăng nhập…
            </p>
          )}
          {google.error && (
            <p role="alert" className="rounded-control bg-danger-soft px-3.5 py-3 text-sm text-danger">
              {googleCode === 'STAFF_USE_ADMIN_LOGIN' ? 'Tài khoản quản trị đăng nhập bằng email và Authenticator ở mục bên dưới.' : problemMessage(google.error)}
            </p>
          )}
          <p className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-muted">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-action" aria-hidden="true" />
            <span>Không cần mật khẩu hay mã email. Chúng tôi không hỏi thông tin về mối quan hệ của bạn.</span>
          </p>
        </div>

        <div className="mt-5 border-t border-dashed border-[#ead4cf] pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(params)
              next.set('staff', '1')
              setParams(next, { replace: true })
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-ink-muted transition-all duration-200 hover:bg-[#fdf2ef] hover:text-action active:scale-[0.98]"
          >
            <LockKeyhole size={14} aria-hidden="true" />
            <span>Đăng nhập dành cho quản trị viên</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/** Đăng nhập quản trị: email + mã một lần + Authenticator (FR-07, RULE-16, NFR-05). */
function StaffOtpLogin({ onBack }: { onBack: () => void }) {
  const { state, actions, meta } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const returnTo = safeReturnTo(params.get('returnTo'))
  const intent = params.get('intent')
  const { requestOtp, verifyOtp } = useAuthMutations()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [staffCode, setStaffCode] = useState('')
  const [needsStaffCode, setNeedsStaffCode] = useState(false)
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  const destination = intent ? `${returnTo}${returnTo.includes('?') ? '&' : '?'}intent=${encodeURIComponent(intent)}` : returnTo
  // Quản trị viên đăng nhập không kèm returnTo thì vào thẳng trang quản trị.
  if (state.status === 'member') return <Navigate to={meta.isAdmin && destination === '/' ? '/admin' : destination} replace />

  const sendCode = () =>
    requestOtp.mutate(email.trim(), {
      onSuccess: () => {
        setStep('code')
        setCode('')
        setStaffCode('')
        setNeedsStaffCode(false)
        setCountdown(RESEND_SECONDS)
      },
      onError: (e) => {
        if (e instanceof ApiError && e.retryAfter) setCountdown(e.retryAfter)
      },
    })

  const emailError = requestOtp.error ? (fieldErrors(requestOtp.error).email ?? problemMessage(requestOtp.error)) : undefined
  const verifyCode = verifyOtp.error instanceof ApiError ? verifyOtp.error.problem.code : undefined
  // Tài khoản quản trị: OTP email đúng nhưng cần thêm mã Authenticator — không phải lỗi của ô mã email.
  const codeError =
    verifyOtp.error && verifyCode !== 'STAFF_CODE_REQUIRED' && verifyCode !== 'MFA_NOT_ENROLLED' && !needsStaffCode
      ? (fieldErrors(verifyOtp.error).code ?? problemMessage(verifyOtp.error))
      : undefined
  const staffError =
    needsStaffCode && verifyOtp.error && verifyCode !== 'STAFF_CODE_REQUIRED'
      ? 'Mã Authenticator không đúng hoặc đã dùng. Đợi mã mới rồi thử lại.'
      : undefined

  return (
    <div key="staff" className="animate-tab-panel overflow-hidden rounded-[24px] border border-[#efe3e6] bg-white/95 shadow-[0_14px_38px_rgba(196,100,90,0.14)]">
      <div className="border-b border-[#f3e1dc] bg-[linear-gradient(135deg,#fdeee8_0%,#fff7f4_100%)] px-5 py-5 md:px-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-2 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/90 px-3 text-sm font-semibold text-action shadow-2xs transition-all duration-150 hover:bg-white active:scale-95"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Đăng nhập bằng Google</span>
        </button>
        <div className="mt-1 flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-[#fde4e6] text-action" aria-hidden="true">
            <LockKeyhole size={16} />
          </span>
          <h1 className="text-2xl font-bold text-[#23304e]">Đăng nhập quản trị</h1>
        </div>
        <p className="mt-1.5 text-sm text-ink-muted">Dành cho tài khoản quản trị: nhập email để nhận mã, sau đó nhập mã trong Google Authenticator.</p>
      </div>

      <div key={step} className="animate-tab-panel p-5 md:px-8 md:py-6">
        {step === 'email' ? (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              sendCode()
            }}
          >
            <Field.Root error={emailError}>
              <Field.Label>Email</Field.Label>
              <Field.Input
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                required
                maxLength={254}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  requestOtp.reset()
                }}
                placeholder="vd. ban@example.com"
              />
              <Field.Error />
            </Field.Root>
            <PrimaryButton type="submit" pending={requestOtp.isPending} disabled={!email.trim()}>
              Gửi mã đăng nhập
            </PrimaryButton>
          </form>
        ) : (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              verifyOtp.mutate(
                { email: email.trim(), code, ...(needsStaffCode ? { staffCode } : {}) },
                {
                  onSuccess: (token) => {
                    actions.signIn(token)
                    const isAdmin = token.user.roles.includes('SUPER_ADMIN')
                    navigate(isAdmin && destination === '/' ? '/admin' : destination, { replace: true })
                  },
                  onError: (e) => {
                    if (e instanceof ApiError && e.problem.code === 'STAFF_CODE_REQUIRED') setNeedsStaffCode(true)
                  },
                },
              )
            }}
          >
            {/* Không xác nhận email có tài khoản hay không (server luôn trả 202) */}
            <p role="status" className="text-sm">
              Nếu email hợp lệ, mã gồm 6 chữ số đã được gửi tới <span className="font-semibold">{email}</span>.
            </p>
            <Field.Root error={codeError}>
              <Field.Label>Mã đăng nhập</Field.Label>
              <Field.Input
                name="code"
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                spellCheck={false}
                autoFocus
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, ''))
                  verifyOtp.reset()
                }}
                className="text-lg tracking-[0.3em] tabular"
              />
              <Field.Error />
            </Field.Root>
            {needsStaffCode && (
              <Field.Root error={staffError} hint>
                <Field.Label>Mã trong Google Authenticator</Field.Label>
                <Field.Hint>Tài khoản quản trị cần thêm mã 6 số đang hiện trong ứng dụng Authenticator.</Field.Hint>
                <Field.Input
                  name="staffCode"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  spellCheck={false}
                  autoFocus
                  value={staffCode}
                  onChange={(e) => {
                    setStaffCode(e.target.value.replace(/\D/g, ''))
                    verifyOtp.reset()
                  }}
                  className="text-lg tracking-[0.3em] tabular"
                />
                <Field.Error />
              </Field.Root>
            )}
            {verifyCode === 'MFA_NOT_ENROLLED' && (
              <p role="alert" className="rounded-control bg-peach-50 px-3 py-2 text-sm text-attention">
                Tài khoản quản trị chưa kích hoạt Google Authenticator. Hãy mở link kích hoạt mà quản trị viên đã gửi cho bạn.
              </p>
            )}
            <PrimaryButton
              type="submit"
              pending={verifyOtp.isPending}
              disabled={code.length !== 6 || (needsStaffCode && staffCode.length !== 6)}
            >
              Đăng nhập
            </PrimaryButton>
            <div className="flex flex-wrap justify-between gap-2">
              <GhostButton disabled={countdown > 0 || requestOtp.isPending} onClick={sendCode}>
                {countdown > 0 ? (
                  <span className="tabular">
                    Gửi lại mã sau {countdown} giây
                  </span>
                ) : (
                  'Gửi lại mã'
                )}
              </GhostButton>
              <GhostButton onClick={() => setStep('email')}>Đổi email</GhostButton>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
