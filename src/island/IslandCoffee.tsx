import React, { useState } from 'react';
import { PROFILE } from '../design/profile';
import type { IslandProps } from './Island';

const designs = ['Ddujji', 'Heart', 'Paw'] as const;

function Latte({ art }: { art: (typeof designs)[number] }) {
  return (
    <svg viewBox="0 0 240 192" className="latte" aria-label={art + ' latte art'} role="img">
      <circle cx="116" cy="100" r="90" fill="#934826" opacity=".25" />
      <circle cx="116" cy="95" r="90" fill="#f5ac27" />
      <circle cx="116" cy="95" r="85" fill="#ffda61" stroke="#ffe997" strokeWidth="3" />
      <circle cx="116" cy="95" r="75" fill="#ef9a21" />
      <g transform="rotate(19 116 94)">
        <rect x="174" y="77" width="49" height="35" fill="none" stroke="#dfc29f" strokeWidth="13" rx="15" />
        <rect x="174" y="74" width="49" height="35" fill="none" stroke="#fffef2" strokeWidth="13" rx="15" />
      </g>
      <circle cx="116" cy="97" r="71" fill="#dcc4a5" />
      <circle cx="116" cy="92" r="71" fill="#fffef2" />
      <circle cx="116" cy="92" r="62" fill="#8c4422" />
      <circle cx="116" cy="93" r="59" fill="#c3753d" />
      <path
        d="M67 101c-5-29 17-63 54-59m47 41c3 32-22 63-56 59"
        fill="none"
        stroke="#eaac69"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <g key={art} className="milk-foam" fill="#fff4d5">
        {art === 'Ddujji' ? (
          <>
            <circle cx="88" cy="70" r="11" />
            <circle cx="144" cy="70" r="11" />
            <path d="M75 105C75 86 90 62 116 62S157 86 157 105C157 135 75 135 75 105" />
            <g fill="#673520">
              <ellipse cx="102" cy="90" rx="4" ry="6" />
              <ellipse cx="130" cy="90" rx="4" ry="6" />
              <path d="M110 96h12l-6 6Z" />
              <path
                d="M100 104Q116 117 132 104"
                fill="none"
                stroke="#673520"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
            <path d="M111 111h10v5h-10z" fill="#fff" stroke="#673520" strokeWidth="1.5" />
            <g fill="#f7a476">
              <ellipse cx="88" cy="101" rx="8" ry="6" />
              <ellipse cx="144" cy="101" rx="8" ry="6" />
            </g>
          </>
        ) : art === 'Heart' ? (
          <path d="M116 134C42 85 91 40 116 76C141 40 190 85 116 134" />
        ) : (
          <>
            <path d="M87 116Q88 106 103 93Q116 80 129 93Q144 106 145 116C146 136 125 122 116 122S86 136 87 116" />
            {[
              [-33, 86],
              [-13, 68],
              [13, 68],
              [33, 86],
            ].map(([x, y]) => (
              <ellipse
                key={x}
                cx={116 + x}
                cy={y}
                rx="9"
                ry="12"
                transform={'rotate(' + x + ' ' + (116 + x) + ' ' + y + ')'}
              />
            ))}
          </>
        )}
      </g>
    </svg>
  );
}

export default function IslandCoffee({ world }: IslandProps) {
  const [art, setArt] = useState<(typeof designs)[number]>('Ddujji');
  return (
    <div className="coffee-shop">
      <Latte art={art} />
      <h3>
        One coffee for bbangjo,
        <br />
        one sunflower seed for me.
      </h3>
      <p>— Ddujji, island barista</p>
      <fieldset>
        <legend>Pick your latte art</legend>
        {designs.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={art === choice}
            onClick={() => {
              setArt(choice);
              world.current?.greet();
            }}
          >
            {choice}
          </button>
        ))}
      </fieldset>
      <a className="coffee-support" href={PROFILE.buyMeACoffeeUrl!} target="_blank" rel="noopener noreferrer">
        Buy me a coffee
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 19 19 5M7 5h12v12" />
        </svg>
      </a>
      <small>Opens Buy Me a Coffee in a new tab</small>
    </div>
  );
}
