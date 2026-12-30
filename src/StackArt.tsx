/** Original vector exploded view. All geometry is local, including the brand mark. */
export function Mark() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path
        fill="currentColor"
        d="M1 8.6 16 .6l15 8-15 8ZM1 16l4.6-2.5L16 19l10.4-5.5L31 16l-15 8ZM1 23.3l4.6-2.5L16 26.4l10.4-5.6 4.6 2.5-15 8Z"
      />
    </svg>
  )
}
const surface =
  'M-166 -9 L-17 -85 Q0 -94 17 -85 L166 -9 Q183 0 166 9 L17 85 Q0 94 -17 85 L-166 9 Q-183 0 -166 -9Z'
const side = 'M-174.5 0 V11 Q-174.5 16 -166 20 L-17 96 Q0 105 17 96 L166 20 Q174.5 16 174.5 11 V0 Z'
const edge = 'M-174.5 0 Q-174.5 5 -166 9 L-17 85 Q0 94 17 85 L166 9 Q174.5 5 174.5 0'
function Plate({ y, type }: { y: number; type: 'cap' | 'white' | 'orange' | 'base' }) {
  const hot = type === 'orange'
  const dark = type === 'base'
  const rim = hot ? '#ffb26a' : dark ? '#848895' : '#fff'
  const stroke = hot ? '#ff6c12' : dark ? '#292b33' : '#bcc3cc'
  return (
    <g transform={'translate(310 ' + y + ')'}>
      <path
        d={side}
        fill={'url(#' + (dark ? 'd' : hot ? 'o' : 'w') + 'Edge)'}
        stroke={stroke}
        strokeWidth=".9"
      />
      <path d={edge} transform="translate(0 9)" stroke={rim} fill="none" opacity=".65" />
      <path d={surface} fill={'url(#' + type + ')'} stroke={stroke} strokeWidth="1" />
      <path d={surface} transform="scale(.98 .97)" fill="none" stroke={rim} strokeWidth="1.6" />
      <path
        d={surface}
        transform="scale(.91 .9)"
        fill="none"
        stroke={hot ? 'white' : dark ? '#bbb' : '#c3c8d2'}
        strokeWidth=".8"
        opacity={hot ? '.65' : '.48'}
      />
      {type !== 'cap' && (
        <>
          <path
            d={surface}
            filter="url(#haze)"
            transform="translate(0 -24) scale(.92 .87)"
            fill={hot ? '#c43d00' : dark ? '#181925' : '#555974'}
            opacity={dark ? '.8' : '.32'}
          />
          <path
            d={edge}
            transform="scale(.84 .84)"
            stroke={rim}
            strokeDasharray="2 4"
            opacity=".9"
            fill="none"
          />
          {[-1, 1].map((s) => (
            <g
              key={s}
              transform={'scale(' + s + ' 1)'}
              stroke={hot ? '#fff' : dark ? '#9a9caa' : '#bec5d1'}
              strokeWidth=".8"
              fill="none"
              opacity=".85"
            >
              <path d="M5 15l80 41 26 -13m-86 -34 61 31 27 -14 13 7m-81 -31 77 39 23 -12M46 28v19l-20 10" />
              <circle cx="26" cy="57" r="2.2" />
              <circle cx="111" cy="43" r="2.2" />
            </g>
          ))}
        </>
      )}
      {type === 'cap' && (
        <>
          <path d={surface} transform="scale(.79)" fill="none" stroke="#c7cdd7" strokeDasharray="3 5" />
          <path
            d="M-127 0h9m-4 -2v4M118 0h9m-5 -2v4M-5 62h10m-5 -2v4M-5 -62h10m-5 -2v4"
            stroke="#9ca3b0"
            strokeWidth="1"
          />
          <ellipse cy="6" rx="64" ry="31" filter="url(#haze)" fill="#f86d22" opacity=".28" />
          {[0, -14, -28].map((h, i) => (
            <g key={i} transform={'translate(0 ' + (h + 13) + ') scale(.355 .355)'}>
              <path d={side} transform="scale(1 1.15)" fill="url(#oEdge)" stroke="#ef4c00" strokeWidth="2" />
              <path d={surface} fill="url(#logo)" stroke="#ff6513" strokeWidth="2" />
              <path d={edge} fill="none" stroke="#ffbf78" strokeWidth="2.7" />
            </g>
          ))}
        </>
      )}
      {dark ? (
        <g transform="matrix(1 -.51 0 1 53 68)">
          {[0, 9, 18].map((x, i) => (
            <circle key={x} cx={x} cy="0" r="2" fill={i === 0 ? '#ff6a1b' : '#aaaebc'} />
          ))}
          <rect x="37" y="-2" width="32" height="3.8" rx="1.9" fill="#17191e" />
        </g>
      ) : (
        <g transform="matrix(1 .51 0 1 -135 30)">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={'M' + i * 3 + ' 2v4'} stroke={hot ? '#ffd6ad' : '#a9afbd'} strokeWidth="1.3" />
          ))}
        </g>
      )}
    </g>
  )
}
export function StackArt() {
  return (
    <div className="stack-art" aria-hidden="true">
      <svg viewBox="0 0 620 462" fill="none">
        <defs>
          {Object.entries({
            cap: ['#edf0f5', '#fff', '#f9fafb', '#e2e6ec'],
            white: ['#e8ebf0', '#fff', '#f8f9fb', '#dee2e9'],
            orange: ['#ff8d32', '#ff6b08', '#ff5a00', '#ff9241'],
            base: ['#585d67', '#353943', '#555965', '#373946'],
            logo: ['#ff933c', '#ff751f', '#ff6113', '#ff4f04'],
            wEdge: ['#d4d8df', '#fdfdff', '#eceff5', '#d2d6df', '#f9faff', '#e9edf3', '#c9ced8', '#e6eaf2'],
            oEdge: ['#ff6813', '#ff9443', '#ff6f10', '#ff5400', '#ff8731', '#ff5100', '#ed4300', '#ff6a17'],
            dEdge: ['#252731', '#424751', '#363a43', '#252831', '#484c54', '#262931', '#181a22', '#343843'],
          }).map(([id, stops]) => (
            <linearGradient id={id} key={id} x2="100%" y2={stops.length > 4 ? '0' : '38%'}>
              {stops.map((color, i) => (
                <stop
                  key={i}
                  offset={stops.length === 8 ? [0, 0.028, 0.24, 0.478, 0.5, 0.53, 0.96, 1][i] : i / 3}
                  stopColor={color}
                />
              ))}
            </linearGradient>
          ))}
          <filter id="haze" x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <linearGradient id="fade">
            <stop stopColor="#bec4d0" stopOpacity="0" />
            <stop offset=".3" stopColor="#bec4d0" />
            <stop offset=".7" stopColor="#bec4d0" />
            <stop offset="1" stopColor="#bec4d0" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g stroke="url(#fade)" opacity=".55" strokeWidth=".85" strokeDasharray="4 4">
          {[-1, 1].map((n) => (
            <g key={n} transform={n === -1 ? 'translate(620 0) scale(-1 1)' : ''}>
              <path d="M0 122 620 438M0 224 475 466M0 21 620 337M150 -8 620 232" />
            </g>
          ))}
        </g>
        {[
          [98, 84],
          [510, 72],
          [57, 286],
          [508, 353],
          [198, 408],
          [307, 13],
        ].map(([x, y]) => (
          <path
            key={x}
            transform={'translate(' + x + ' ' + y + ')'}
            d="M-5 0h10M0 -5v10"
            stroke="#a3aab6"
            strokeWidth="1"
          />
        ))}
        <path
          d={surface}
          transform="translate(311 355) scale(1.02 .96)"
          filter="url(#haze)"
          fill="#30374c"
          opacity=".24"
        />
        <path
          d={surface}
          transform="translate(310 362) scale(1.18 1.08)"
          stroke="#939ba9"
          strokeWidth=".8"
          strokeDasharray="3 5"
        />
        <path d="M136 98V367M484 98V367M310 15V361" stroke="#939ba9" strokeWidth=".8" strokeDasharray="3 4" />
        <Plate y={324} type="base" />
        <Plate y={268} type="white" />
        <Plate y={212} type="orange" />
        <Plate y={156} type="white" />
        <Plate y={100} type="cap" />
        <g stroke="#f97235" strokeWidth=".95" strokeDasharray="3 4">
          <path d="M163 130v37m294 -37v37M163 186v37m294 -37v37M163 242v37m294 -37v37M163 298v37m294 -37v37" />
        </g>
        {[
          { x: 186, y: 79, dx: -45, dy: -29, label: 'Policy' },
          { x: 452, y: 162, dx: 55, dy: -32, label: 'Design' },
          { x: 172, y: 225, dx: -62, dy: -37, label: 'Build' },
          { x: 450, y: 278, dx: 56, dy: -30, label: 'Device QA' },
          { x: 190, y: 355, dx: -61, dy: -34, label: 'Report' },
        ].map(({ x, y, dx, dy, label }) => {
          const s = Math.sign(dx)
          return (
            <g key={label} transform={'translate(' + x + ' ' + y + ')'}>
              <path d={'M0 0l' + dx + ' ' + dy + 'h' + s * 26} stroke="#858d98" strokeWidth="1" />
              <circle r="5" fill="#fff" stroke="#ff611b" strokeWidth="1.25" />
              <circle r="2.3" fill="#ff611b" />
              <text
                x={dx + s * 34}
                y={dy + 5}
                fill="#464b55"
                fontFamily="Geist Variable, sans-serif"
                fontWeight={540}
                letterSpacing="-.25"
                textAnchor={s === 1 ? 'start' : 'end'}
                fontSize="15.5"
              >
                {label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
