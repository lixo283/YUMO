function Pagoda() {
  return (
    <g transform="translate(410 20)" strokeLinejoin="round">
      <path d="M0 0V47M-5 18H5M-6 22H6M-7 26H7M-9 30H9" stroke="#e8bd78" strokeWidth="2" />
      <circle cy="10" r="3" fill="#e8bd78" />
      {[.61, .8, 1].map((scale, index) => (
        <g key={scale} transform={`translate(0 ${32 + index * 36}) scale(${scale})`}>
          <path fill="#10291f" d="M-41 33H41V99H-41Z" />
          <path fill="#ba4827" d="M-35 42H35V64H-35Z" />
          {[-27, -16, -5, 6, 17, 28].map(x => (
            <path key={x} d={`M${x} 43v18`} stroke="#ffcd75" strokeWidth="6" />
          ))}
          <path fill="none" stroke="#532f1b" strokeWidth="2" d="M-37 51H37M0 40V63" />
          <path fill="#c14c29" d="M-65 31L-41 45H41L65 31Z" />
          <path fill="#0b3027" stroke="#dfaf64" strokeWidth="1.6"
            d="M0 0Q-39 33-72 23Q-50 47 0 34Q50 47 72 23Q39 33 0 0Z" />
          <path fill="none" stroke="#927441" d="M0 5Q-29 31-60 29M0 5Q29 31 60 29M0 8Q18 32 40 34M0 8Q-18 32-40 34" />
          <path fill="none" stroke="#dc7c39" strokeWidth="3" d="M-53 57H53M-53 65H53M-51 54V65M51 54V65" />
        </g>
      ))}
    </g>
  )
}

function Scooter() {
  return (
    <g transform="translate(283 61)" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="92" cy="133" rx="114" ry="6" fill="#061e17" />
      {[34, 157].map(x => (
        <g key={x} transform={`translate(${x} 109)`}>
          <circle r="24" fill="#071d19" stroke="#e6ab60" strokeWidth="2" />
          <circle r="15" fill="#587765" stroke="#ffe0a0" strokeWidth="3" />
          <circle r="8" fill="#193429" />
        </g>
      ))}
      <path d="M154 108L128 34" stroke="#d6b778" strokeWidth="8" />
      <path d="M135 94Q163 72 181 98Q151 88 135 100Z" fill="#ed6333" stroke="#ffc379" strokeWidth="2" />
      <path d="M-2 94Q3 64 34 61H82Q89 61 85 77Q80 98 99 97H112Q142 96 122 39L134 35Q164 81 129 108H80L65 96Z"
        fill="#cd4826" stroke="#ffc77b" strokeWidth="2" />
      <path d="M5 88Q15 70 42 70H63Q76 70 74 88Z" fill="#f1743c" />
      <path d="M67 106H34" stroke="#0a251d" strokeWidth="12" />
      <path d="M68 104H36" stroke="#dcb375" strokeWidth="3" />
      <path d="M40 55H86" stroke="#211f18" strokeWidth="13" />
      <path d="M41 51H86M107 31H135M120 32L110 14" stroke="#ffe0a0" strokeWidth="3" />
      <circle cx="108" cy="11" r="6" fill="#143a30" stroke="#f8d997" strokeWidth="2" />
      <path d="M124 32Q124 18 143 21L147 42Q126 46 124 32Z" fill="#db592b" stroke="#ffe8a6" strokeWidth="2" />
      <ellipse cx="145" cy="31" rx="4" ry="10" fill="#fff4b1" />
      <rect x="-7" y="13" rx="6" width="60" height="45" fill="#103b2c" stroke="#efc981" strokeWidth="2" />
      <path d="M-7 22H53M-20 33H-63M-14 48H-35M-9 67H-88M-25 85H-48"
        stroke="#f6d692" strokeWidth="2" />
      <path d="M10 36H36Q24 59 10 36M25 35L33 27M28 35L38 30" fill="#f6d692" stroke="#f6d692" strokeWidth="2" />
    </g>
  )
}

function Mountains() {
  return (
    <>
      <path fill="#58785d" d="M30 176Q179 150 243 65L268 66Q348 161 530 173V231H0Z" />
      <path fill="#eaddae" d="M204 105L243 65L268 66L316 111L267 83L277 99L257 84L250 104L247 85L225 101L235 87Z" />
      <path fill="#2c5a45" d="M0 159Q125 103 225 145T416 131T631 107V231H0Z" />
      <path fill="#174534" d="M0 141Q130 175 214 159T419 152T625 113V231H0Z" />
    </>
  )
}

export default function Landscape({ role }) {
  const courier = role === 'courier'
  return (
    <svg viewBox="0 0 600 230" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="evening" x2="0" y2="1">
          <stop stopColor="#194638" /><stop offset="1" stopColor="#c38644" />
        </linearGradient>
        <linearGradient id="sunset" x2="0" y2="1">
          <stop stopColor="#ffde8a" /><stop offset="1" stopColor="#ea6134" />
        </linearGradient>
      </defs>
      <rect width="600" height="230" fill="url(#evening)" />
      <circle cx="357" cy="97" r="80" fill="url(#sunset)" />
      <g fill="none" stroke="#ffdc90" opacity=".6">
        <circle cx="357" cy="97" r="87" />
        <path d="M85 62H190Q205 62 205 54T190 46H160Q154 46 154 42T160 38H301M399 71H520Q532 71 532 65T520 59H475Q453 59 465 49H600M53 80H224" />
      </g>
      <Mountains />
      {!courier && <Pagoda />}
      <g fill="none" stroke="#0c382d" strokeWidth="2">
        <path d="M308 55Q317 54 321 61Q326 54 334 54M338 45Q344 45 348 49Q352 44 358 44M292 42Q296 42 299 46Q302 43 306 43" />
      </g>
      <path fill="#0c3025" d="M0 187Q85 132 210 184T422 171T600 139V230H0Z" />
      <path fill="#09271e" d="M0 191Q176 158 325 193T600 153V230H0Z" />
      <g fill="none" stroke="#e4b46a" opacity=".7">
        {Array.from({ length: 10 }, (_, i) => <path key={i} transform={`translate(0 ${i * 5})`} d="M0 144Q85 132 210 178T467 190T635 144" />)}
      </g>
      {courier && <Scooter />}
    </svg>
  )
}
