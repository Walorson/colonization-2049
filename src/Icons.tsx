// The same silhouettes appear on the resource cards and in the price lists.
const icons = {
  minerals: (
    <>
      <ellipse cx="24" cy="8" rx="14" ry="4.7" />
      <path d="M10 8v32c0 6 28 6 28 0V8M8 18q16 5 32 0M8 31q16 5 32 0" />
      <path d="M16 8h4" strokeWidth="2" />
    </>
  ),
  food: (
    <path fill="currentColor" stroke="none" d="M5 45Q16 20 34 10 18 24 8 46Z
      M10 36Q2 30 5 20q8 6 7 14
      M13 30Q6 23 11 13q6 8 4 15
      M17 24Q13 16 18 9q5 8 1 14
      M22 19Q19 11 25 6q3 7-1 12
      M27 15Q26 7 33 4q1 7-5 10
      M31 12Q35 3 45 3q-3 8-14 9
      M28 15q8-6 16-2-7 5-16 2
      M23 20q9-6 19-1-9 5-19 1
      M18 25q9-6 20 1-10 4-20-1
      M14 31q9-6 19 2-10 4-19-2
      M10 37q8-5 17 3-10 3-17-3" />
  ),
  oxygen: (
    <>
      <path d="m19 23 5-5m0 10 5-5" strokeWidth="3.4" />
      <circle cx="14" cy="33" r="10.5" />
      <circle cx="34" cy="13" r="10.5" />
      <path d="M9 33a5 5 0 0 1 4-5m16-15a5 5 0 0 1 4-5" strokeWidth="2.4" />
    </>
  ),
  wheel: (
    <>
      <circle cx="24" cy="24" r="20" />
      <circle cx="24" cy="24" r="14" strokeWidth="2.5" />
      <circle cx="24" cy="24" r="4" />
      <path d="M24 10v10m0 8v10M11.9 17l8.6 5m7 4 8.6 5m-24.2 0 8.6-5m7-4 8.6-5" />
    </>
  ),
  lab: (
    <>
      <path d="M16 4h16M19 4v13L6 38q-3 6 4 6h28q7 0 4-6L29 17V4" />
      <path d="M13 27q6-3 11 0t11 0" />
      <circle cx="19" cy="35" r="2.5" fill="currentColor" stroke="none" />
      <circle cx="29" cy="37" r="1.8" fill="currentColor" stroke="none" />
    </>
  ),
  road: (
    <>
      <path d="M4 43 16 5h16l12 38ZM24 6v5m0 7v6m0 8v9" />
    </>
  ),
  water: (
    <>
      <path fill="currentColor" stroke="none" d="M24 1c-4 7-10 12-10 17a10 10 0 1 0 20 0c0-5-6-10-10-17Z" />
      <path d="M4 31v13M15 31v13M4 37h11m5 1q0-3 3-3c3 0 4 3 1 6l-4 4h7" strokeWidth="3" />
      <rect x="31" y="31" width="12" height="13" rx="5" strokeWidth="3" />
    </>
  ),
  base: <path strokeWidth="4" d="m24 3 6.4 13.6 14.8 2.1-10.7 10.4 2.6 15L24 37 10.9 44.1l2.6-15L2.8 18.7l14.8-2.1z" />,
  air: (
    <>
      <path d="M23 41C6 45-1 28 9 15L19 3l11 14q2 3 2 6" />
      <path d="M10 28q0 6 6 7" strokeWidth="2.6" />
      <rect x="24" y="26" width="11" height="14" rx="5.5" />
      <path d="M39 36q1-3 4-2t0 5l-4 4h6" strokeWidth="2.5" />
    </>
  ),
  farm: (
    <>
      <path d="M15 42H6V22l6-9V5h10v8l4 6M10 5h14M7 23h10M7 35h7" />
      <path d="M31 25c-12-7-17 4-10 15q4 6 10 3 7 3 11-4c6-11 0-21-11-14Zm0-1q0-5-3-7m4 2q0-8 10-8-1 7-10 8Z" />
    </>
  ),
  mine: (
    <>
      <path d="M4 42V19l12-7v9l11-7v8l5-3 1-14h7l1 17h3v20Z" />
      <path d="M14 30v5m10-5v5m10-5v5" strokeWidth="4" />
    </>
  ),
  peace: (
    <path fill="currentColor" stroke="none" d="M45 10q-2 4-6 5C33 38 22 30 10 41l2-9-9-2 10-6Q5 17 4 4l21 13-3-11 9 9q3-10 10-5ZM19 36q11-1 16-9l2 4q-5 7-18 5" />
  ),
  offensive: <path fill="currentColor" stroke="none" d="M25 2h16L29 19h12L12 47l7-21H7z" />,
  exchange: <path d="M4 16h38L30 5M44 32H6l12 11" strokeWidth="4" />,
}

export type IconName = keyof typeof icons

export function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5"
      strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}
