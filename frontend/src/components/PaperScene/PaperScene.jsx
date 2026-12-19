import { useEffect, useRef } from 'react'
import landscape from '../../assets/images/fuji-paper.webp'
import styles from './PaperScene.module.css'

const outline = 'M63 21 C183 83 577 83 697 21 Q687 113 541 146 Q605 212 738 198 Q678 271 574 243 C634 390 527 507 486 635 Q460 711 465 776 L295 776 Q300 711 274 635 C233 507 126 390 186 243 Q82 271 22 198 Q155 212 219 146 Q73 113 63 21Z'
const sheet = 'M-50 -40H810V840H-50Z '
const openings = {
  emerald: 'M152 93 Q380 162 608 93 Q578 121 505 133 Q549 217 660 223 Q581 238 533 213 C604 411 504 494 453 635 Q438 694 440 756 H320 Q322 694 307 635 C256 494 156 411 227 213 Q179 238 100 223 Q211 217 255 133 Q182 121 152 93Z',
  jade: 'M219 139 Q380 184 541 139 C542 197 582 200 594 213 Q548 208 518 188 C509 226 567 257 564 352 C560 477 470 514 446 643 Q436 684 434 738 H326 Q324 684 314 643 C290 514 200 477 196 352 C193 257 251 226 242 188 Q212 208 166 213 C178 200 218 197 219 139Z',
  scarlet: 'M235 167 Q380 206 525 167 C508 232 545 253 551 351 C562 476 454 533 438 649 L424 722 H336 L322 649 C306 533 198 476 209 351 C215 253 252 232 235 167Z',
  rust: 'M262 185 Q380 232 498 185 C491 246 553 295 527 392 C505 489 455 527 437 605 Q423 660 416 708 H344 Q337 660 323 605 C305 527 255 489 233 392 C207 295 269 246 262 185Z',
}

function PaperDefinitions() {
  return (
    <defs>
      <linearGradient id="paper-emerald" x1="0" y1=".1" x2=".95" y2=".6">
        <stop stopColor="#215a43" />
        <stop offset=".43" stopColor="#124536" />
        <stop offset="1" stopColor="#062a20" />
      </linearGradient>
      <linearGradient id="paper-jade" x1="0" y1=".1" x2=".7" y2=".8">
        <stop stopColor="#082e22" />
        <stop offset=".76" stopColor="#215a43" />
        <stop offset="1" stopColor="#124536" />
      </linearGradient>
      <linearGradient id="paper-scarlet" x2="0" y2="1">
        <stop stopColor="#692016" />
        <stop offset=".27" stopColor="#c33520" />
        <stop offset=".6" stopColor="#a82117" />
        <stop offset="1" stopColor="#821f13" />
      </linearGradient>
      <linearGradient id="paper-rust" x2="0" y2="1">
        <stop stopColor="#7b2c1c" />
        <stop offset=".45" stopColor="#942512" />
        <stop offset="1" stopColor="#de4825" />
      </linearGradient>
      <linearGradient id="paper-gold" x2="1" y2=".3">
        <stop stopColor="#a26e2a" />
        <stop offset=".21" stopColor="#ffe9a3" />
        <stop offset=".32" stopColor="#d59449" />
        <stop offset=".5" stopColor="#ffecb4" />
        <stop offset=".69" stopColor="#be8643" />
        <stop offset=".85" stopColor="#ffe1a0" />
        <stop offset="1" stopColor="#ab7134" />
      </linearGradient>
      <radialGradient id="paper-lantern-light" cy="52%" r="56%">
        <stop stopColor="#fffbd2" />
        <stop offset=".22" stopColor="#ffe48e" />
        <stop offset=".48" stopColor="#ffab38" />
        <stop offset=".75" stopColor="#f65319" />
        <stop offset="1" stopColor="#ae1b0c" />
      </radialGradient>
      <filter id="paper-shadow" colorInterpolationFilters="sRGB">
        <feDropShadow dx="4" dy="10" stdDeviation="9" floodColor="#100400" floodOpacity=".62" />
      </filter>
      <filter id="paper-edge" x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
        <feDropShadow dx="1" dy="4" stdDeviation="3.8" floodColor="#100400" floodOpacity=".72" />
      </filter>
      <clipPath id="paper-gate"><path d={outline} /></clipPath>
      <filter id="paper-fiber" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <pattern id="paper-grain" width="160" height="160" patternUnits="userSpaceOnUse">
        <rect width="160" height="160" filter="url(#paper-fiber)" />
      </pattern>
      <g id="paper-cloud" filter="url(#paper-edge)">
        <path d="M2 32 Q-4 26 6 22 H62 Q69 22 69 17 Q69 12 63 12 H50 Q44 12 44 6 Q44 0 52 0 H108 Q116 0 116 6 Q116 12 109 12 H97 Q90 12 90 17 Q90 22 98 22 H166 Q174 22 174 28 Q174 34 166 34 H8Z"
          fill="url(#paper-gold)" stroke="#ffe0a6" strokeWidth=".7" />
      </g>
      <g id="paper-lantern" filter="url(#paper-edge)">
        <path d="M0 55V85" stroke="#ae2010" strokeWidth="2.5" />
        <path d="M0 76L-5 99H5Z" fill="#d7351c" />
        <circle cy="75" r="3" fill="#ffd887" />
        <rect x="-12" y="-2" width="24" height="68" rx="3" fill="#512719" stroke="#dda255" />
        <rect x="-22" y="4" width="44" height="56" rx="19" fill="url(#paper-lantern-light)" stroke="#fb6d3b" strokeWidth=".8" />
        <path d="M-14 8Q0 12 14 8 M-20 15Q0 19 20 15 M-22 23Q0 28 22 23 M-22 31Q0 36 22 31 M-22 39Q0 44 22 39 M-20 47Q0 52 20 47 M-14 55Q0 59 14 55"
          stroke="#801a0c" opacity=".32" fill="none" />
        <path d="M-11 0H11 M-11 64H11" stroke="#ebbf65" strokeWidth="2" />
      </g>
    </defs>
  )
}

function PaperLayer({ color, depth, gilded = false }) {
  const opening = openings[color]
  return (
    <g className={styles.layer} style={{ '--depth': depth }}>
      <path d={sheet + opening} fillRule="evenodd" filter="url(#paper-shadow)" fill={`url(#paper-${color})`} />
      <path d={opening} fill="none" stroke={gilded ? 'url(#paper-gold)' : '#ffdba2'}
        opacity={gilded ? .88 : .28} strokeWidth={gilded ? 2.4 : 1.2} />
    </g>
  )
}

function Lantern({ x, y, length, size, period, delay }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.lantern} style={{ animationDuration: period, animationDelay: delay }}>
        <path d={`M0 -12V${length}`} stroke="#f8c46e" strokeWidth="1.6" />
        <use href="#paper-lantern" transform={`translate(0 ${length}) scale(${size})`} />
      </g>
    </g>
  )
}

export default function PaperScene() {
  const scene = useRef(null)

  useEffect(() => {
    const element = scene.current
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover)')

    function move(event) {
      if (!motion.matches) return
      element.style.setProperty('--shift-x', `${(event.clientX / window.innerWidth - .5) * 8}px`)
      element.style.setProperty('--shift-y', `${(event.clientY / window.innerHeight - .5) * 6}px`)
    }

    function reset() {
      element.style.removeProperty('--shift-x')
      element.style.removeProperty('--shift-y')
    }

    document.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', reset)
    return () => {
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
    }
  }, [])

  return (
    <svg ref={scene} className={styles.scene} viewBox="0 0 760 800" aria-hidden="true" focusable="false">
      <PaperDefinitions />
      <g clipPath="url(#paper-gate)">
        <rect width="760" height="800" fill="#5f2b1d" />
        <g className={styles.layer} style={{ '--depth': 2 }}>
          <image x="159" y="175" width="442" height="553" href={landscape} preserveAspectRatio="xMidYMid slice" />
        </g>
        <PaperLayer color="rust" depth={1.3} />
        <PaperLayer color="scarlet" depth={.8} />
        <g className={styles.layer} style={{ '--depth': .75 }}>
          <use href="#paper-cloud" transform="translate(451 323) scale(.48)" />
          <use href="#paper-cloud" transform="translate(208 338) scale(.55)" />
        </g>
        <Lantern x={282} y={146} length={69} size={.84} period="4.2s" delay="-1.13s" />
        <Lantern x={324} y={154} length={40} size={.64} period="3.8s" delay="-2.75s" />
        <Lantern x={472} y={153} length={51} size={.88} period="4.65s" delay="-.91s" />
        <PaperLayer color="jade" depth={.42} gilded />
        <PaperLayer color="emerald" depth={.1} />
        <path d={sheet + outline} fillRule="evenodd" filter="url(#paper-shadow)" fill="#06160e" />
        <rect width="760" height="800" fill="url(#paper-grain)" opacity=".29" style={{ mixBlendMode: 'overlay' }} />
      </g>
      <path d={outline} fill="none" stroke="url(#paper-gold)" strokeWidth="1.8" opacity=".8" />
      <g className={styles.cloud}><use href="#paper-cloud" transform="translate(79 375) scale(.88)" /></g>
      <g className={styles.cloud}><use href="#paper-cloud" transform="translate(467 482) scale(.81)" /></g>
      <g className={styles.cloud}><use href="#paper-cloud" transform="translate(225 601) scale(.49)" /></g>
    </svg>
  )
}
