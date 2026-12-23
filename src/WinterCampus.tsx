// Decorative landscape shared by the sign-in panel and the admin page headers.
function Fir({ x, y, scale, lights = false }: { x: number; y: number; scale: number; lights?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path fill="#724638" d="M-4-20h8V2h-8z" />
      <path fill="#09665d" d="M0-108l-20 36h7l-16 29h10l-19 33q38 9 76 0L19-43h10L13-72h7Z" />
      <path fill="#034148" d="M0-108l20 36h-7l16 29H19l19 33Q16-5 0-6Z" />
      <path
        fill="#f4ffff"
        d="M0-108l-18 32 10-3 8 4 6-5 11 4ZM-13-72l-14 25 14-4q7 6 13-1 8 6 13 1l14 4-13-24q-11 17-27-1ZM-19-42l-17 29 14-2q6 5 13-1 9 6 17-1 6 6 13 1l13 2-15-28q-19 22-38 0Z"
      />
      {lights && (
        <>
          <path fill="#ffcc59" d="M0-122l3 8 9 1-7 6 2 9-7-5-8 5 3-9-7-6 9-1Z" />
          <path d="M-16-64q20 10 32-2M-23-37q19 10 46-2" stroke="#ffc66b" strokeWidth="1.5" fill="none" />
          {[-15, 0, 14, -21, -7, 9, 22].map((cx, i) => (
            <circle
              className="light"
              key={cx}
              cx={cx}
              cy={[-63, -60, -65, -36, -33, -34, -38][i]}
              r="3"
              fill={i % 2 ? '#ff5261' : '#ffdf75'}
            />
          ))}
        </>
      )}
    </g>
  );
}
export default function WinterCampus() {
  return (
    <svg viewBox="0 0 470 176" className="winter-campus" aria-hidden="true" focusable="false">
      <circle cx="334" cy="70" r="62" fill="#ffe6ab" opacity=".07" />
      <circle cx="334" cy="70" r="46" fill="#ffe6ab" opacity=".14" />
      <circle cx="334" cy="70" r="36" fill="#ffe4a2" />
      <path fill="#468c94" d="M75 145 177 58l39 35 63-52 56 48 54-31 81 59v59H75Z" />
      <path fill="#c8eaf0" d="m148 83 29-25 26 22-20-6-8 5-7-5Zm96-14 35-28 33 29-24-10-9 6-11-7Z" />
      <path fill="#a0d7de" d="M17 173Q96 86 270 137Q409 71 470 121V176H17Z" />
      <Fir x={155} y={148} scale={0.7} />
      <Fir x={419} y={127} scale={0.75} />
      <path fill="#be3c40" d="M198 90h136v52H198Z" />
      <path fill="#762d3e" d="m188 94 19-28h116l20 28Z" />
      <path fill="#fbffff" d="m185 95 21-32h117l21 30-16-6-8 2-11-7H210Z" />
      {[206, 223, 295, 312].map(x => (
        <g key={x}>
          <rect x={x} y="101" width="12" height="22" rx="3" fill="#ffd373" />
          <path stroke="#a44030" strokeWidth="2" d={`M${x} 110h12`} />
        </g>
      ))}
      <path d="M265 50V13" strokeWidth="3" stroke="#ffda84" />
      <path fill="#ff515e" d="M266 14q14-7 29 1l-7 6 7 8q-18-7-29-1Z" />
      <path d="M238 142V76l27-37 27 37v66Z" fill="#ec594c" />
      <path d="m231 76 34-36 34 36" stroke="#7f2742" strokeWidth="10" fill="none" />
      <path
        d="m230 71 35-37 35 37"
        stroke="white"
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="265" cy="79" r="16" fill="#fff7da" stroke="#993238" strokeWidth="4" />
      <path d="M265 68v11l8 4" stroke="#0c3841" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M252 142v-23a13 13 0 0 1 26 0v23Z" fill="#0c4053" stroke="#ffc56d" strokeWidth="4" />
      <path fill="#f3fcff" d="M0 176q125-35 203-37 164 10 267-19v56Z" />
      <path d="M252 140h27q-24 23 22 36h-79q37-16 30-36" fill="#bddfea" />
      <Fir x={359} y={149} scale={1.09} lights />
      <Fir x={404} y={158} scale={0.54} />
      <Fir x={180} y={153} scale={0.96} lights />
      <Fir x={114} y={159} scale={0.5} />
      <rect x="311" y="136" width="31" height="25" rx="3" fill="#d72944" />
      <path
        d="M326 161v-25c-20-18-20 0 0 0 20 0 20-18 0 0m-17 7h35"
        fill="none"
        stroke="#ffcb50"
        strokeWidth="4"
      />
      {[
        [102, 64],
        [211, 29],
        [437, 45],
        [64, 115],
        [143, 24],
        [385, 18],
      ].map(([x, y]) => (
        <path
          key={x}
          fill="#ffe097"
          transform={`translate(${x} ${y})`}
          d="M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7"
        />
      ))}
      <g className="flurries">
        {Array.from({ length: 39 }, (_, i) => (
          <circle
            key={i}
            cx={34 + ((i * 107) % 435)}
            cy={(i * 43) % 145}
            r={i % 3 ? 1.45 : 2.3}
            fill="white"
            opacity={i % 2 ? 0.78 : 0.45}
          />
        ))}
      </g>
    </svg>
  );
}
