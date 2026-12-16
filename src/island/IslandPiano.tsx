import React, { useEffect, useRef, useState } from 'react';
import { AudioPlayer } from '../Application/AudioPlayer';
import { EventBus } from '../Application/UI/EventBus';
import PianoPerformance, { type PianoPerformanceState } from '../Application/World/PianoPerformance';
import { PIANO_KEYS, pianoMidiForKeyboard } from '../design/piano-keys';
import pieces from '../design/piano-history.json';
import type { IslandProps } from './Island';

const stamp = (seconds: number) => Math.floor(seconds / 60) + ':' + ('0' + Math.floor(seconds % 60)).slice(-2);

export default function IslandPiano({ world, canvas }: IslandProps) {
  const player = useRef<PianoPerformance>();
  const [state, setState] = useState<PianoPerformanceState>();
  const [held, setHeld] = useState<ReadonlySet<number>>(new Set());
  const [error, setError] = useState('');
  const [video, setVideo] = useState('');
  const play = useRef<(midi: number) => void>();
  useEffect(() => {
    const audio = new AudioPlayer();
    const timers = new Map<number, number>();
    const off = EventBus.on('world-state', ({ pianoAudio }) => setError(pianoAudio?.error || ''));
    const show = (notes: ReadonlySet<number>) => {
      setHeld(notes);
      world.current?.setKeys(notes);
    };
    const recording = new PianoPerformance(audio, { onState: setState, onKeys: show });
    player.current = recording;
    setState(recording.getSnapshot());
    void audio.download();
    const clear = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      show(new Set());
    };
    const press = (midi: number) => {
      if (!Number.isInteger(midi) || midi < 48 || midi > 83) return;
      if (['playing', 'buffering'].includes(recording.getSnapshot().status)) recording.pause();
      setVideo('');
      void audio.playNote(midi);
      window.clearTimeout(timers.get(midi));
      timers.set(
        midi,
        window.setTimeout(() => {
          timers.delete(midi);
          show(new Set(timers.keys()));
        }, 250),
      );
      show(new Set(timers.keys()));
    };
    play.current = press;
    const keydown = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const midi = pianoMidiForKeyboard(e);
      if (midi !== undefined) {
        e.preventDefault();
        press(midi);
      }
    };
    const fromScene = (e: Event) => press((e as CustomEvent<number>).detail);
    const surface = canvas.current!;
    surface.addEventListener('note', fromScene);
    window.addEventListener('keydown', keydown);
    let frame = 0;
    const tick = () => {
      recording.update();
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(frame);
      off();
      clear();
      surface.removeEventListener('note', fromScene);
      window.removeEventListener('keydown', keydown);
      recording.dispose();
      audio.dispose();
    };
  }, [canvas, world]);
  const active = state?.status === 'playing' || state?.status === 'buffering';
  return (
    <div className="island-instrument">
      <div className="island-player">
        <button
          className="record-control"
          aria-label={active ? 'Pause recording' : 'Listen to recording'}
          onClick={() => {
            setVideo('');
            if (active) player.current?.pause();
            else void player.current?.play();
          }}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
            <path d={active ? 'M6 4h4v16H6zm8 0h4v16h-4z' : 'M6 3v18l15-9z'} />
          </svg>
        </button>
        <div>
          <strong>{state?.title || pieces[0].title}</strong>
          <div className="record-time">
            {stamp(state?.elapsed || 0)}
            <progress max={state?.duration || 1} value={state?.elapsed || 0} aria-label="Recording" />
            {stamp(state?.duration || 0)}
          </div>
        </div>
        {(active || state?.status === 'paused') && (
          <button aria-label="Stop recording" onClick={() => player.current?.stop()}>
            <svg width="19" height="19" viewBox="0 0 20 20" fill="currentColor">
              <rect x="3" y="3" width="14" height="14" rx="3" />
            </svg>
          </button>
        )}
      </div>
      {(error || state?.error) && <p role="alert">{error || state?.error}</p>}
      <div className="island-keys" role="group" aria-label="Piano keyboard">
        {PIANO_KEYS.map((key) => (
          <button
            key={key.midi}
            className={key.black ? 'ebony' : 'ivory'}
            data-playing={held.has(key.midi)}
            style={
              key.black ? { left: (key.blackAfter! + 1) * 12.5 + '%' } : { gridColumn: key.whiteIndex! + 1 }
            }
            aria-label={'Play ' + key.note + key.octave}
            aria-keyshortcuts={key.key}
            onPointerDown={(e) => {
              if (e.button === 0) {
                e.preventDefault();
                play.current?.(key.midi);
              }
            }}
            onClick={(e) => {
              if (!e.detail) play.current?.(key.midi);
            }}
          >
            {key.key}
          </button>
        ))}
      </div>
      <p>Tap the keys here or on the island, or use your keyboard.</p>
      <details
        className="piece-list"
        onToggle={(e) => {
          if (!e.currentTarget.open) setVideo('');
        }}
      >
        <summary>Pieces I’ve played</summary>
        {pieces.map((piece) => (
          <div key={piece.id}>
            <button
              onClick={() => {
                player.current?.pause();
                setVideo(video === piece.id ? '' : piece.id);
              }}
              aria-expanded={piece.id === video}
            >
              <span>{piece.title}</span>
              <span>{piece.id === video ? '−' : '+'}</span>
            </button>
            {video === piece.id && (
              <>
                <p>{piece.composer}</p>
                <p>{piece.text}</p>
                <iframe
                  src={'https://www.youtube-nocookie.com/embed/' + piece.youtubeId + '?rel=0&playsinline=1'}
                  title={piece.videoTitle}
                  allowFullScreen
                />
                <small>{piece.performer}</small>
              </>
            )}
          </div>
        ))}
      </details>
      <small className="sample-credit">Salamander Grand Piano · Alexander Holm · <a href="/audio/piano/index.html" target="_blank" rel="noopener noreferrer">CC BY 3.0</a></small>
    </div>
  );
}
