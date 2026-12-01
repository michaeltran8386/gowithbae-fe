/**
 * Nền "Sunset Peach" cho khung nội dung giữa, vẽ bằng vector (gradient CSS + SVG nét vẽ tay) để luôn sắc nét ở mọi kích thước.
 * Mỗi cụm hoạ tiết là một SVG riêng neo vào góc/mép khung, nên khung dài hay ngắn hoạ tiết vẫn giữ đúng cỡ.
 * Đặt làm con đầu tiên của phần tử `relative`; nội dung phía sau cần `relative` để nằm trên.
 */

const CORAL = '#e2605c'
const ORANGE = '#f5b27c'
const PINK = '#ee9db2'

const stroke = { fill: 'none', stroke: CORAL, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Trái tim viền vẽ tay: nét chính + một nét phụ hơi lệch cho cảm giác bút chì. */
function Heart({ x, y, size, rotate = 0, width = 2.4 }: { x: number; y: number; size: number; rotate?: number; width?: number }) {
  const s = size / 24
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s}) translate(-12 -12)`} {...stroke} strokeWidth={width / s}>
      <path d="M12 20.5c-3.4-2.3-7.9-5.6-9-9.4C2 7.6 4.2 4.6 7.3 4.8c2 .1 3.4 1.5 4.7 3.6 1.4-2.3 3-3.7 5.2-3.7 3.2 0 5.1 3.3 3.8 6.6-1.4 3.6-5.4 6.6-9 9.2" />
      <path d="M11.4 20.1c.4.4.9.6 1.4.3" opacity={0.7} />
    </g>
  )
}

/** Ngôi sao năm cánh vẽ một nét liền (có đường cắt bên trong như doodle). */
function Star({ x, y, size, rotate = 0 }: { x: number; y: number; size: number; rotate?: number }) {
  const s = size / 24
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s}) translate(-12 -12)`} {...stroke} strokeWidth={2.1 / s}>
      <path d="M12 1.8 15.6 21 2.3 9.2h19.4L8.2 21.4 12 1.8Z" />
    </g>
  )
}

const Dot = ({ x, y, r = 3.6 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill={CORAL} opacity={0.85} />

/** Dải ruy băng đôi cam + hồng. */
function Ribbon({ d, offset }: { d: string; offset: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeWidth={11}>
      <path d={d} stroke={ORANGE} />
      <path d={offset} stroke={PINK} />
    </g>
  )
}

export function PeachBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {/* Gradient chính: đào ấm góc trên trái → hồng phấn góc dưới phải, thêm quầng sáng nhẹ. */}
      <div className="absolute inset-0 bg-[linear-gradient(160deg,#fde6c9_0%,#fbdcc6_30%,#f9d7d6_62%,#f4d0e4_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(60%_40%_at_70%_12%,rgba(255,255,255,0.55),transparent_70%),radial-gradient(45%_35%_at_15%_60%,rgba(255,214,170,0.45),transparent_70%)]" />

      {/* Góc trên phải: hai trái tim + chấm */}
      <svg viewBox="0 0 120 100" className="absolute top-3 right-2 w-[92px] md:top-4 md:right-4 md:w-[120px]">
        <Heart x={52} y={52} size={46} rotate={-8} />
        <Heart x={98} y={22} size={26} rotate={10} width={2.2} />
        <Dot x={104} y={66} />
      </svg>

      {/* Mép trái ~1/5 khung: trái tim nhỏ, chấm, nét cọ xoáy + vệt gió */}
      <svg viewBox="0 0 170 130" className="absolute top-[17%] left-0 w-[120px] md:w-[170px]">
        <Heart x={26} y={20} size={28} rotate={-6} width={2.2} />
        <Dot x={44} y={58} r={3.2} />
        <path d="M0 70c10 3 16 14 26 22 14 11 34 12 56 5" fill="none" stroke="#ec7b55" strokeWidth={7} strokeLinecap="round" />
        <path d="M0 74c8 3 14 11 22 17" fill="none" stroke="#f39a6c" strokeWidth={4} strokeLinecap="round" />
        <g {...stroke} stroke="#e57a5a" strokeWidth={2.4}>
          <path d="M98 86c9-7 21-8 30-1" />
          <path d="M104 98c8-6 18-6 25 0" />
          <path d="M111 108c6-4 13-3 18 2" />
        </g>
      </svg>

      {/* Mép phải ~1/3 khung: ruy băng uốn từ giữa ra mép, kèm sao, tim, ngoặc kép, chấm */}
      <svg viewBox="0 0 400 230" className="absolute top-[30%] right-0 w-[260px] sm:w-[320px] md:w-[400px]">
        <Ribbon
          d="M14 214c22-58 78-82 160-88 92-7 150-32 230-104"
          offset="M38 222c26-50 80-70 156-76 90-7 150-28 210-78"
        />
        <Heart x={112} y={52} size={34} rotate={-10} />
        <g {...stroke} strokeWidth={2.4}>
          <path d="M146 30l2 14" />
          <path d="M155 28l2 14" />
        </g>
        <Star x={318} y={68} size={44} rotate={8} />
        <Star x={350} y={128} size={32} rotate={-12} />
        <Dot x={196} y={176} />
      </svg>

      {/* Góc dưới trái: ruy băng đôi + vệt gió */}
      <svg viewBox="0 0 300 230" className="absolute bottom-0 left-0 w-[200px] md:w-[300px]">
        <Ribbon
          d="M-10 60c66-4 118 26 160 74 34 39 62 72 92 104"
          offset="M-10 38c74-4 132 28 176 78 34 38 62 74 96 118"
        />
        <g {...stroke} stroke="#e57a5a" strokeWidth={2.4}>
          <path d="M22 150c8 18 22 32 42 40" />
          <path d="M18 172c8 13 18 22 32 28" />
        </g>
      </svg>

      {/* Góc dưới phải: tim nhỏ + sao nhỏ ở giữa đáy */}
      <svg viewBox="0 0 60 70" className="animate-float-slow absolute right-6 bottom-10 w-[44px] md:right-10 md:bottom-14 md:w-[60px]">
        <Heart x={42} y={16} size={16} rotate={12} width={2} />
        <Heart x={26} y={46} size={24} rotate={-8} width={2.2} />
      </svg>
      <svg viewBox="0 0 40 40" className="animate-twinkle-soft absolute bottom-4 left-[44%] w-[30px] md:w-[38px]">
        <Star x={20} y={20} size={30} rotate={-6} />
      </svg>
    </div>
  )
}
