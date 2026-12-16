import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Guestbook from '../Application/UI/components/Guestbook';
import { PROFILE } from '../design/profile';
import { startSea } from './SeaSound';
import { mountIsland } from './IslandScene';
import { isRoomId } from '../design/rooms';
import type { Place } from './framing';
import { IslandProfile, IslandPost } from './IslandReading';
import IslandPiano from './IslandPiano';
import IslandCoffee from './IslandCoffee';
import IslandArcade from './IslandArcade';
import './island.css';
import './places.css';
import DdujjiChat from './DdujjiChat';
import './chat.css';

const icons = {
  steps: (
    <>
      <path d="M9 12c0-2 1-3 1-5 0-6-6-6-6 2v3zm-5 3v1a2.5 2.5 0 0 0 5 0v-1zM15 15c0-2-1-3-1-5 0-6 6-6 6 2v3zm0 3v1a2.5 2.5 0 0 0 5 0v-1z" />
    </>
  ),
  coffee: (
    <>
      <path d="M3 9h14v5a6 6 0 01-6 6H9a6 6 0 01-6-6zM17 10h2a3 3 0 010 6h-2M6 2c-2 2 2 2 0 4m5-4c-2 2 2 2 0 4M2 22h17" />
    </>
  ),
  developer: (
    <>
      <circle cx="12" cy="7.5" r="4" />
      <path d="M4.5 20.5c0-4.2 3.5-6.8 7.5-6.8s7.5 2.6 7.5 6.8z" />
    </>
  ),
  piano: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2.5" />
      <path d="M8.5 5v14M15.5 5v14" />
      <path d="M8.5 5v7m7-7v7" strokeWidth="4" />
    </>
  ),
  blog: (
    <>
      <path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14" />
    </>
  ),
  ai: (
    <>
      <path d="M7 6h10c3 0 4 3 5 10 .5 3.2-2 4-4 2l-2-2H8l-2 2c-2 2-4.5 1.2-4-2C3 9 4 6 7 6Z" />
      <path d="M6 11h4m-2-2v4m8-1h.1m2-2h.1" />
    </>
  ),
  pause: <path d="M9 6v12m6-12v12" strokeWidth="3.5" />,
  play: <path d="m7 5 11 7-11 7Z" fill="currentColor" />,
  sound: <path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12" />,
  mute: <path d="M2 9h4l5-4v14l-5-4H2zm14 1 5 5m0-5-5 5" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6M20 20l-1.6-1.6M4 20l1.6-1.6M20 4l-1.6 1.6" />
    </>
  ),
  moon: <path d="M21 14A9.4 9.4 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z" />,
  mail: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="3" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  orbit: (
    <>
      <path d="M5 7c-2 1-3 2-3 4 0 3 5 5 10 5s10-2 10-5c0-2-2-4-5-4.5M8 13l4 3-4 3" />
      <circle cx="12" cy="8" r="3" />
    </>
  ),
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  close: <path d="m6 6 12 12m0-12L6 18" />,
  github: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 1.5A10.6 10.6 0 0 0 8.7 22.2c.54.1.72-.23.72-.51v-2c-3 .64-3.63-1.26-3.63-1.26-.45-1.22-1.18-1.55-1.18-1.55-.98-.66.08-.65.08-.65 1.06.08 1.63 1.09 1.63 1.09.94 1.62 2.48 1.15 3.12.88.09-.69.36-1.15.67-1.42-2.38-.27-4.88-1.19-4.88-5.3 0-1.17.42-2.13 1.1-2.89-.1-.27-.47-1.36.11-2.84 0 0 .9-.29 2.95 1.09a10 10 0 0 1 5.36 0c2.06-1.38 2.95-1.09 2.95-1.09.59 1.48.22 2.57.11 2.84.69.76 1.1 1.72 1.1 2.89 0 4.12-2.5 5.02-4.89 5.29.39.34.73 1 .73 1.99v2.93c0 .29.19.62.74.51A10.6 10.6 0 0 0 12 1.5"
    />
  ),
  linkedin: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" stroke="none" />
      <path d="M7 10v7m0-10v.1m4 3v7m0-4c0-4 6-5 6 0v4" stroke="var(--sea)" strokeWidth="2.4" />
    </>
  ),
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

function Compass() {
  return (
    <svg
      className="island-compass"
      viewBox="-50 -60 100 110"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <text x="0" y="-43" textAnchor="middle" stroke="none" fill="currentColor" fontSize="14" fontWeight="900">
        N
      </text>
      <circle r="35" strokeWidth="1.6" />
      {Array.from({ length: 32 }, (_, i) => (
        <path key={i} d={i % 4 ? 'M0 31v4' : 'M0 27v10'} transform={`rotate(${i * 11.25})`} />
      ))}
      <g transform="rotate(26)" stroke="none">
        <path d="M0-30 8 1h-16Z" fill="#f34830" />
        <path d="M0 30 8 0h-16Z" fill="currentColor" />
        <circle r="3.3" fill="white" />
      </g>
    </svg>
  );
}

function DdujjiFace() {
  return (
    <svg viewBox="0 0 40 36" width="34" height="32" aria-hidden="true">
      <circle cx="9" cy="7" r="5" fill="#d44232" />
      <circle cx="31" cy="7" r="5" fill="#d44232" />
      <path d="M2 21C2 10 11 4 20 4S38 10 38 21C38 37 2 37 2 21" fill="#ffe3a7" />
      <ellipse cx="20" cy="24" rx="13" ry="8" fill="#fff5df" />
      <g fill="#583823">
        <ellipse cx="14" cy="16" rx="2" ry="3" />
        <ellipse cx="26" cy="16" rx="2" ry="3" />
      </g>
      <path d="M17 19h6l-3 3ZM12 23Q20 30 28 23" fill="#dd6951" stroke="#b45341" strokeWidth="1.2" />
      <path d="M17 24h6v3h-6z" fill="white" />
      <g fill="#fa9483">
        <ellipse cx="7" cy="22" rx="3" ry="2.5" />
        <ellipse cx="33" cy="22" rx="3" ry="2.5" />
      </g>
    </svg>
  );
}

const pins = [
  ['developer', 'About me'],
  ['piano', 'Piano'],
  ['blog', 'Blog'],
  ['ai', 'Play'],
  ['coffee', 'Coffee'],
] as const;

export interface IslandProps {
  world: React.MutableRefObject<ReturnType<typeof mountIsland> | undefined>;
  canvas: React.RefObject<HTMLCanvasElement>;
  night: boolean;
}

function Island() {
  const [night, setNight] = useState(() => new URLSearchParams(location.search).get('night') === '1');
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [walk, setWalk] = useState(false);
  const [language, setLanguage] = useState<'ko' | 'en'>('ko');
  const talkButton = useRef<HTMLButtonElement>(null);
  const [sound, setSound] = useState(false);
  const [place, setPlace] = useState<Place | null>(() => {
    const requested = new URLSearchParams(location.search).get('room');
    return isRoomId(requested) || requested === 'coffee' ? requested : null;
  });
  const panel = useRef<HTMLElement>(null);
  const last = useRef<Place | null>(null);
  const [article, setArticle] = useState<string>();
  function go(next: Place | null, post?: string) {
    setArticle(post);
    // Older bookmarks can still open directly on the island.
    const url = new URL(location.href);
    if (url.searchParams.has('room')) {
      url.searchParams.delete('room');
      history.replaceState(history.state, '', url);
    }
    setWalk(false);
    setPlace(next);
  }
  const audio = useRef<AudioContext>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const map = useRef<HTMLElement>(null);
  const compass = useRef<HTMLButtonElement>(null);
  const world = useRef<ReturnType<typeof mountIsland>>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    try {
      world.current = mountIsland(canvas.current!, map.current!, compass.current!, setStatus, () => go('chat'));
    } catch (error) {
      console.error('WebGL is unavailable', error);
      setStatus('failed');
    }
    return () => world.current?.dispose();
  }, []);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setPaused(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    world.current?.setPaused(paused);
  }, [paused]);
  useEffect(() => {
    world.current?.focus(walk ? 'walk' : place);
    if (place) {
      panel.current?.focus({ preventScroll: true });
    } else if (last.current === 'chat') {
      talkButton.current?.focus({ preventScroll: true });
    } else if (last.current) {
      const selector = last.current === 'guestbook' ? '.island-mail' : '.pin-' + last.current;
      document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    }
    last.current = place;
    function dismiss(event: KeyboardEvent) {
      if ((place || walk) && event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        go(null);
      }
    }
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [place, walk]);

  const scene = night ? 'night' : 'day';
  const props = { world, canvas, night };

  useEffect(() => {
    world.current?.setNight(night);
    document.body.dataset.night = String(night);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#00284a' : '#77cad6');
  }, [night]);

  useEffect(() => {
    const stop = () => {
      void audio.current?.close();
      audio.current = undefined;
      setSound(false);
    };
    window.addEventListener('pagehide', stop);
    return () => {
      window.removeEventListener('pagehide', stop);
      stop();
    };
  }, []);

  function toggleSound() {
    if (audio.current) {
      void audio.current.close();
      audio.current = undefined;
    } else {
      audio.current = startSea();
    }
    setSound(Boolean(audio.current));
  }

  return (
    <main className="island" data-light={scene} data-place={place || undefined} data-walk={walk || undefined}>
      <header className="island-top">
        <h1>
          <button aria-label="bbangjo · Island overview" onClick={() => go(null)}>
            <svg viewBox="0 0 54 51" width="50" height="48" aria-hidden="true">
              <path d="M27 16V5" stroke="#163750" strokeWidth="3" />
              <circle cx="27" cy="5" r="4.6" fill="#ff4b35" />
              <rect x="1" y="23" width="52" height="15" rx="6" fill="#13808a" />
              <rect x="5" y="13" width="44" height="34" rx="13" fill="#fffef6" />
              <rect x="10" y="18" width="34" height="23" rx="9" fill="#123953" />
              <path d="M20 27v5m14-5v5" stroke="#9bfff7" strokeWidth="4" strokeLinecap="round" />
            </svg>
            bbangjo
          </button>
        </h1>
        <div className="island-tools">
          <button
            disabled={status !== 'ready'}
            aria-label={paused ? 'Play animation' : 'Pause animation'}
            title={paused ? 'Play animation' : 'Pause animation'}
            onClick={() => setPaused(!paused)}
          >
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
          {typeof AudioContext !== 'undefined' && (
            <button
              aria-label="Ocean sounds"
              aria-pressed={sound}
              title={sound ? 'Mute ocean' : 'Listen to the ocean'}
              onClick={toggleSound}
            >
              <Icon name={sound ? 'sound' : 'mute'} />
            </button>
          )}
          <button
            role="switch"
            aria-checked={night}
            aria-label="Night mode"
            title={night ? 'Daytime' : 'Nighttime'}
            onClick={() => setNight(!night)}
          >
            <Icon name={night ? 'moon' : 'sun'} />
          </button>
          <button
            aria-label="Guestbook"
            className="island-mail"
            aria-pressed={place === 'guestbook'}
            onClick={() => go(place === 'guestbook' ? null : 'guestbook')}
          >
            <Icon name="mail" />
            <span>Guestbook</span>
          </button>
        </div>
      </header>

      <canvas
        className="island-canvas"
        ref={canvas}
        tabIndex={0}
        aria-label="Lighthouse Island. Drag or use left and right arrows to orbit. Press Home to reset."
      />
      {!place && status !== 'ready' && (
        <p className="island-status" role="status">
          {status === 'loading' ? 'Sailing to the island…' : '3D unavailable. Choose a destination below.'}
        </p>
      )}
      <nav
        hidden={walk}
        ref={map}
        className="island-chart"
        aria-label="Island destinations"
        data-state={status}
      >
        {pins.map(([id, name]) => (
          <button
            className={`island-pin pin-${id}`}
            key={id}
            aria-pressed={place === id}
            onClick={() => go(id)}
          >
            <span>
              <Icon name={id} />
              {id === 'coffee' && !place ? 'Buy me a coffee' : name}
            </span>
          </button>
        ))}
      </nav>
      <footer className="island-bottom">
        <nav aria-label="Profiles" hidden={!!place}>
          <a
            href={PROFILE.githubUrl}
            aria-label="GitHub"
            title="GitHub"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="github" />
          </a>
          {PROFILE.linkedinUrl && (
            <a
              href={PROFILE.linkedinUrl}
              aria-label="LinkedIn"
              title="LinkedIn"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="linkedin" />
            </a>
          )}
        </nav>
        {!place &&
          status === 'ready' &&
          (world.current?.hasPet() ? (
            <div className="island-tour companion-tools">
              <button
                className="chat-trigger"
                ref={talkButton}
                aria-label="Talk to Ddujji"
                onClick={() => go('chat')}
              >
                <DdujjiFace />
                <span>
                  Talk<span className="chat-name"> to Ddujji</span>
                </span>
              </button>
              <button
                className="walk-button"
                aria-pressed={walk}
                aria-label={walk ? 'Back to island' : 'Walk with Ddujji'}
                title={walk ? 'Back to island' : 'Walk with Ddujji'}
                onClick={() => setWalk(!walk)}
              >
                <Icon name={walk ? 'close' : 'steps'} />
                <span>{walk ? 'Back' : 'Walk'}</span>
              </button>
            </div>
          ) : (
            <span className="island-tour">
              <Icon name="orbit" />
              Drag to rotate
            </span>
          ))}
        <button
          ref={compass}
          className="island-reset"
          aria-label="Reset island view"
          title="Reset island view"
          disabled={status !== 'ready'}
        >
          <Compass />
        </button>
      </footer>
      {place && (
        <section key={place} className="island-panel" tabIndex={-1} ref={panel} aria-labelledby="place-title">
          <header className="place-header">
            <h2 id="place-title">
              {place === 'chat' ? <DdujjiFace /> : <Icon name={place === 'guestbook' ? 'mail' : place} />}
              {place === 'chat'
                ? language === 'ko'
                  ? '두찌'
                  : 'Ddujji'
                : place === 'guestbook'
                  ? 'Guestbook'
                  : place === 'coffee'
                    ? 'Ddujji’s Café'
                    : pins.find(([id]) => id === place)?.[1]}
            </h2>
            {place === 'chat' && (
              <button
                className="chat-language"
                onClick={() => setLanguage(language === 'ko' ? 'en' : 'ko')}
                aria-label={language === 'ko' ? 'English' : '한국어'}
              >
                {language === 'ko' ? 'EN' : '한국어'}
              </button>
            )}
            <button onClick={() => go(null)} aria-label="Back to island" title="Back to island (Esc)">
              <Icon name="close" />
            </button>
          </header>
          <div className="place-body">
            {place === 'chat' && (
              <DdujjiChat language={language} onAnswer={() => world.current?.speak()} onVisit={go} />
            )}
            {place === 'developer' && <IslandProfile />}
            {place === 'blog' && <IslandPost {...props} initialPost={article} />}
            {place === 'piano' && <IslandPiano {...props} />}
            {place === 'ai' && <IslandArcade {...props} />}
            {place === 'coffee' && <IslandCoffee {...props} />}
            {place === 'guestbook' && <Guestbook />}
          </div>
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById('ui-interactive')!).render(<Island />);
