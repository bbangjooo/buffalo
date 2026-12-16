import React, { useLayoutEffect, useState } from 'react';
import { EventBus } from '../Application/UI/EventBus';
import RhythmGameUI from '../Application/UI/components/RhythmGameUI';
import RhythmGame from '../Application/World/RhythmGame';
import { initialRhythmMusicState, type RhythmMusicState } from '../Application/World/RhythmMusic';
import Leaderboard from '../Application/UI/components/Leaderboard';
import { RHYTHM_KEYS, TRACK } from '../design/rhythm-game';
import type { IslandProps } from './Island';

function pause() {
  EventBus.dispatch('rhythm-action', { action: 'pause' });
}

export default function IslandArcade({ world, night }: IslandProps) {
  const [scores, setScores] = useState(false);
  const [muted, setMuted] = useState(false);
  useLayoutEffect(() => {
    let music = initialRhythmMusicState(),
      starting = false,
      offset = 0,
      activeOffset = 0;
    const lit = new Set<number>();
    const game = new RhythmGame({
      onState: (state) => EventBus.dispatch('rhythm-state', state),
      onJudgement: (hit) => EventBus.dispatch('rhythm-hit', hit),
      onPad: (lane, on) => {
        if (on) lit.add(lane);
        else lit.delete(lane);
        world.current?.setBeat(lit.size ? 1 : 0);
      },
    });
    const showScores = () => {
      pause();
      setScores(true);
    };
    function action({ action }: { action: string }) {
      if (action === 'pause') {
        starting = false;
        game.pause();
        EventBus.dispatch('rhythm-music-action', { action: 'pause' });
      } else if (music.ready) {
        if (action === 'start' || action === 'restart') {
          starting = true;
          activeOffset = offset;
          game.cancel();
          EventBus.dispatch('rhythm-music-action', { action: 'restart' });
        } else if (action === 'resume') EventBus.dispatch('rhythm-music-action', { action: 'play' });
      }
    }
    function update(next: RhythmMusicState) {
      music = next;
      world.current?.music(next.time, next.playing);
      if (music.error) {
        starting = false;
        game.pause();
        return;
      }
      if (starting) {
        if (!music.playing) return;
        starting = false;
        game.start();
      }
      if (music.playerState === 'ended') game.update(TRACK.duration, true);
      else if (music.playing) game.update(music.time + activeOffset, true);
      else if (music.playerState === 'paused' || music.playerState === 'buffering') game.pause();
    }
    function input({ down, source, lane }: { down: boolean; source: string; lane: number }) {
      if (!down) game.release(source);
      else if (music.playing) {
        game.update(music.time + activeOffset, true);
        game.press(lane, source);
      }
    }
    function key(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]'))
      )
        return;
      const key = RHYTHM_KEYS.find((k) => k.code === event.code);
      if (key) {
        event.preventDefault();
        input({ lane: key.lane, down: event.type === 'keydown', source: 'key-' + event.code });
      }
    }
    const unsubscribe = [
      EventBus.on('rhythm-action', action),
      EventBus.on('rhythm-input', input),
      EventBus.on('rhythm-request-state', () => EventBus.dispatch('rhythm-state', game.getSnapshot())),
      EventBus.on('rhythm-music-state', update),
      EventBus.on('rhythm-timing', ({ offsetMs }) => {
        offset = offsetMs / 1000;
      }),
      EventBus.on('leaderboard-open', showScores),
    ];
    const hidden = () => {
      if (document.hidden) pause();
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', hidden);
      unsubscribe.forEach((off) => off());
      game.dispose();
      world.current?.setBeat(0);
      world.current?.music(0, false);
    };
  }, [world]);
  return (
    <div className="island-arcade">
      <div className="arcade-switch">
        <button aria-pressed={!scores} onClick={() => setScores(false)}>
          Rhythm game
        </button>
        <button
          aria-pressed={scores}
          onClick={() => {
            pause();
            setScores(true);
          }}
        >
          Leaderboard
        </button>
        <button onClick={() => setMuted(!muted)}>{muted ? 'Unmute' : 'Mute'}</button>
      </div>
      <div hidden={scores} className="cabinet">
        <RhythmGameUI night={night} muted={muted} />
      </div>
      {scores && <Leaderboard />}
    </div>
  );
}
