import React from 'react';

// The guide herself: a black silhouette in a passport-size picture. Her pose follows the step the buyer is on.
const Hand = ({ children }) => <><g className="w-edge">{children}</g><g className="w-ink">{children}</g></>;

const poses = {
  // Hello
  wave: { front: <g className="w-wave" ><Hand><path d="M122 186 117 108" style={{ '--w': 18 }}/><path d="M116 94v-4" style={{ '--w': 19 }}/><path d="m109 86-6-17M114 82l-2-20M120 82l2-20M125 87l6-16" style={{ '--w': 6.5 }}/><path d="m109 97-8-7" style={{ '--w': 7 }}/></Hand></g> },
  // Look here
  point: { head: 'w-look', front: <g className="w-point"><Hand><path d="M142 154 104 133" style={{ '--w': 17 }}/><path d="M98 132h.1" style={{ '--w': 23 }}/><path d="M95 138v24" style={{ '--w': 8 }}/><path d="m104 141 2 5" style={{ '--w': 7 }}/></Hand></g> },
  // Carrying an agaseke, the Rwandan basket
  basket: { body: 'w-lower', above: <g transform="translate(0 -36)"><g className="w-basket"><path className="w-cream" d="M41 45h58c-1 17-7 27-15 29H56c-8-2-14-12-15-29z"/><path className="w-zig" d="m43 55 7 8 7-8 7 8 7-8 7 8 7-8 7 8 6-7"/><path className="w-cream" d="M38 45 70 9l32 36z"/><path className="w-zig" d="m49 38 7-7 7 7 7-7 7 7 7-7 7 7"/><circle cx="70" cy="9" r="4" className="w-clay"/></g></g>, front: <Hand><path d="M127 196c12-48 10-104-17-148" style={{ '--w': 16 }}/><path d="m107 46-8-9" style={{ '--w': 9 }}/></Hand> },
  // Sending the order
  phone: { head: 'w-down', front: <><Hand><path d="M138 178 108 150" style={{ '--w': 17 }}/></Hand><g transform="rotate(-9 96 140)"><rect x="80" y="112" width="33" height="56" rx="6" className="w-case"/><rect x="84" y="118" width="25" height="43" rx="2.5" className="w-screen"/><path d="M88 126h13M88 133h9" className="w-lines"/><rect x="92" y="141" width="14" height="9" rx="3" className="w-green"/></g><Hand><path className="w-thumb" d="m114 152-9-7" style={{ '--w': 8 }}/></Hand><g className="w-bubble"><path className="w-green" d="M100 30h27a7 7 0 0 1 7 7v15a7 7 0 0 1-7 7h-16l-9 8v-8h-2a7 7 0 0 1-7-7V37a7 7 0 0 1 7-7z"/><path d="M101 40h25M101 48h16" className="w-white"/></g></> },
  // Did it work?
  ask: { head: 'w-tilt', front: <><Hand><path d="M124 190 96 122" style={{ '--w': 17 }}/><path d="M91 114h.1" style={{ '--w': 20 }}/><path d="m95 108 4-17" style={{ '--w': 7.5 }}/></Hand><g className="w-bubble"><path className="w-amber" d="M103 24h22a9 9 0 0 1 9 9v18a9 9 0 0 1-9 9h-13l-9 8v-8a9 9 0 0 1-9-9V33a9 9 0 0 1 9-9z"/><path d="M108.5 37.500c0-7.5 12-7.5 12 0 0 5-6 4.5-6 9.500M114.5 53v.1" className="w-dark"/></g></> },
  // Well done
  happy: { head: 'w-nod', front: <><g className="w-thumbs"><Hand><path d="M132 188 122 142" style={{ '--w': 18 }}/><path d="M112 130h14" style={{ '--w': 25 }}/><path d="m107 119 4-13" style={{ '--w': 11 }}/></Hand><path d="M121 124h11M122 131h11M121 138h9" className="w-notch"/></g><g className="w-bubble"><circle cx="114" cy="44" r="19" className="w-green"/><path d="m105 45 6 6 12-13" className="w-white is-thick"/></g></> },
  // Calling the shop
  call: { head: 'w-tilt', front: <><Hand><path d="M130 190c10-34 2-70-20-94" style={{ '--w': 17 }}/></Hand><rect x="91" y="54" width="17" height="44" rx="5" className="w-case" transform="rotate(9 99 76)"/><Hand><path d="m112 84-9-3M113 92l-9-3" style={{ '--w': 7 }}/></Hand><path className="w-sound" d="M115 58c5 4 7 9 7 15"/><path className="w-sound is-far" d="M120 48c8 6 11 14 11 24"/></> },
};

export default function Woman({ pose = 'wave' }) {
  const { head = '', body = '', above, front } = poses[pose];
  return <svg className={`woman pose-${pose}`} viewBox="0 0 140 180" aria-hidden="true">
    <g key={pose} className={body}>
      <g className="w-ink w-breathe"><path className="w-fill" d="M60 92v20c0 9-10 13-22 17-17 6-25 17-28 71h120c-3-54-11-65-28-71-12-4-22-8-22-17V92z"/></g>
      <path className="w-necklace" d="M50 127c6 12 34 12 40 0"/>
      <g className={`w-head ${head}`}>
        {!above && <circle cx="70" cy="29" r="15" className="w-fill"/>}
        <path className="w-fill" d="M70 34c17 0 28 12 28 29 0 10-4 18-9 23H51c-5-5-9-13-9-23 0-17 11-29 28-29z"/>
        <path className="w-fill" d="M46 62c0 24 13 42 24 42s24-18 24-42z"/>
        <circle cx="45" cy="93" r="5" className="w-ring"/><circle cx="95" cy="93" r="5" className="w-ring"/>
      </g>
      {above}
      {front}
    </g>
  </svg>;
}
