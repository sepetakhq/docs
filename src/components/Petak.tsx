import React from 'react';

// The nine squares of the Sepetak mark, with the ones in `lit` in brick: one
// pattern per product or API. Decoration, so a screen reader skips it.
export default function Petak({lit}: {lit: string}) {
  return (
    <svg className="petak" viewBox="0 0 27 27" width="36" height="36" aria-hidden="true">
      {[...'012345678'].map((n, i) => (
        <rect
          key={n}
          x={(i % 3) * 9.5}
          y={Math.floor(i / 3) * 9.5}
          width="8"
          height="8"
          className={lit.includes(n) ? 'lit' : undefined}
        />
      ))}
    </svg>
  );
}
