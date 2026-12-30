import { ChevronLeft, Signal, Wifi } from 'lucide-react'
import './specimen.css'

type SpecimenProps = {
  amount: number
  label: string
  accent: boolean
  screen?: 'cart' | 'order'
}

function Jacket() {
  return (
    <svg className="sp-jacket" viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="89" rx="34" ry="2.5" fill="#dad5ca" opacity=".5" />
      <path
        fill="#242938"
        d="M39 13Q50 10 61 13L62 17L80 24Q84 26 85 35L94 76L91 77L92 82L80 84L79 79L77 79L72 55L73 86Q50 88 27 86L28 55L23 79H21L20 84L8 82L9 77L6 76L15 35Q16 26 20 24L38 17Z"
      />
      <path fill="#393f50" d="M20 25L37 18L49 27V82L28 81L29 43ZM80 25L63 18L51 27V82L72 81L71 43Z" />
      <path fill="#303646" d="M19 26L27 45L22 78L7 75L16 33ZM81 26L73 45L78 78L93 75L84 33Z" />
      <path fill="#1d2230" d="M28 43L34 76L29 81Z M72 43L66 76L71 81ZM40 14Q50 12 60 14L50 24Z" />
      <path fill="#454c5f" d="M38 13L49 23L45 31L34 19ZM62 13L51 23L55 31L66 19Z" />
      <path stroke="#181e2d" strokeWidth="2" d="M32 71L41 59M68 71L59 59" />
      <path stroke="#858a93" strokeWidth=".6" d="M50 24V87M27 82Q50 84 73 82M8 76L21 79M92 76L79 79" />
      <path stroke="#e2ded1" strokeWidth="1.5" d="M50 25V30M58 41H64" />
    </svg>
  )
}

export function Specimen({ amount, label, accent, screen = 'cart' }: SpecimenProps) {
  const title = screen === 'cart' ? '장바구니' : '주문서'
  return (
    <div className="sp-frame" role="group" aria-label={title + ' 모의 화면'}>
      <div className="sp-status" aria-hidden="true">
        9:41
        <Signal size={14} strokeWidth={3} />
        <Wifi size={13} strokeWidth={2.6} />
        <span className="sp-battery" />
      </div>
      <div className="sp-title">
        <ChevronLeft size={20} aria-hidden="true" />
        {title}
      </div>
      <div className="sp-item">
        <Jacket />
        <div className="sp-details">
          <div className="sp-category">OUTERWEAR</div>
          <div className="sp-name">코튼 집업 재킷</div>
          <div className="sp-option">네이비 / M · 1개</div>
        </div>
      </div>
      <div className="sp-summary">
        <div className="sp-pair">
          상품 합계
          <span>{amount.toLocaleString('ko-KR')}원</span>
        </div>
        <div className="sp-pair">
          적용 결과
          <span data-benefit className={accent ? 'sp-accent' : 'sp-muted'}>
            {label}
          </span>
        </div>
      </div>
      <div className="sp-home" aria-hidden="true" />
    </div>
  )
}
