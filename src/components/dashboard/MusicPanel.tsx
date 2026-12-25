import React, { useState } from 'react';
import { Pause, Play, Repeat, Shuffle, SkipForward, Square, Volume2 } from 'lucide-react';
import { AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import type { GuildSnapshot } from '../../types/aonix.ts';

interface MusicPanelProps {
  snapshot: GuildSnapshot;
  onMusicAction: (payload: {
    action?: 'toggle-pause' | 'skip' | 'stop' | 'shuffle' | 'loop' | 'volume' | 'autoplay' | 'enqueue';
    volume?: number;
    trackTitle?: string;
    trackArtist?: string;
  }) => Promise<void>;
  busy: boolean;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MusicPanel({ snapshot, onMusicAction, busy }: MusicPanelProps) {
  const music = snapshot.music;
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');

  if (!music) {
    return <p className="text-sm text-zinc-400">Music controls are not initialized for this server.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <AonixIcon name="audio-wave" className="w-5 h-5 text-[#F87171]" />
          <h1 className="text-2xl font-semibold text-white">Authorized Audio Control</h1>
        </div>
        <p className="text-sm text-zinc-400">
          Voice channel: {music.voiceChannel} · Uses authorized stream sources with voice connection recovery.
        </p>
      </div>

      {/* Now Playing */}
      <div className="aonix-card rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#F87171] font-medium">
              {music.paused ? 'Paused' : 'Now Playing'} · {music.currentTrack?.source ?? 'Idle'}
            </div>
            <h2 className="text-2xl font-semibold text-white">
              {music.currentTrack?.title ?? 'Queue is empty'}
            </h2>
            <p className="text-sm text-zinc-400">
              {music.currentTrack
                ? `${music.currentTrack.artist} · Requested by ${music.currentTrack.requestedBy}`
                : 'Add an authorized track below to begin playback.'}
            </p>
          </div>
          {music.currentTrack && (
            <div className="font-mono text-sm text-zinc-300 tabular-nums">
              {formatDuration(music.currentTrack.elapsedSec ?? 0)} / {formatDuration(music.currentTrack.durationSec)}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/[0.09]/70">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onMusicAction({ action: 'toggle-pause' })}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer disabled:opacity-60"
            >
              {music.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {music.paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onMusicAction({ action: 'skip' })}
              className="p-2.5 text-zinc-300 hover:text-white bg-white/[0.09] rounded-md cursor-pointer"
              aria-label="Skip track"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onMusicAction({ action: 'stop' })}
              className="p-2.5 text-zinc-300 hover:text-white bg-white/[0.09] rounded-md cursor-pointer"
              aria-label="Stop playback"
            >
              <Square className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onMusicAction({ action: 'shuffle' })}
              className={`p-2.5 rounded-md cursor-pointer ${
                music.shuffle ? 'bg-[#DC2626]/25 text-[#F87171]' : 'bg-white/[0.09] text-zinc-400 hover:text-white'
              }`}
              aria-label="Toggle shuffle"
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onMusicAction({ action: 'loop' })}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-md cursor-pointer ${
                music.loopMode !== 'off'
                  ? 'bg-[#DC2626]/25 text-[#F87171]'
                  : 'bg-white/[0.09] text-zinc-400 hover:text-white'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Loop: {music.loopMode}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onMusicAction({ action: 'autoplay' })}
              className={`px-3 py-2 text-xs rounded-md cursor-pointer ${
                music.autoplay
                  ? 'bg-red-600/20 text-white border border-red-500/35'
                  : 'bg-white/[0.09] text-zinc-400 hover:text-white'
              }`}
            >
              Autoplay: {music.autoplay ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center gap-3 min-w-[180px]">
            <Volume2 className="w-4 h-4 text-zinc-400" />
            <input
              type="range"
              min={0}
              max={100}
              value={music.volume}
              onChange={(e) => onMusicAction({ action: 'volume', volume: Number(e.target.value) })}
              className="flex-1 accent-red-600"
              aria-label="Volume"
            />
            <span className="text-xs font-mono tabular-nums text-zinc-300 w-9 text-right">
              {music.volume}%
            </span>
          </div>
        </div>
      </div>

      {/* Add to queue */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) return;
          await onMusicAction({
            action: 'enqueue',
            trackTitle: title.trim(),
            trackArtist: artist.trim() || 'Authorized Stream',
          });
          setTitle('');
          setArtist('');
        }}
        className="aonix-card rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Track title"
          className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
        />
        <input
          type="text"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          placeholder="Artist or playlist source"
          className="px-3 py-2 text-sm bg-[#050506] text-white aonix-hairline rounded-md"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md cursor-pointer disabled:opacity-60"
        >
          Add to Queue
        </button>
      </form>

      {/* Queue list */}
      <div className="aonix-card rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Up Next</h3>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">
            {music.queueJson.length} tracks
          </span>
        </div>
        {music.queueJson.length === 0 ? (
          <p className="text-sm text-zinc-400">No upcoming tracks in queue.</p>
        ) : (
          <div className="divide-y divide-white/[0.09]/60">
            {music.queueJson.map((track, idx) => (
              <div key={track.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="text-xs font-mono text-zinc-500 w-5">{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{track.title}</div>
                    <div className="text-xs text-zinc-400 truncate">
                      {track.artist} · {track.requestedBy}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-zinc-400">
                  {formatDuration(track.durationSec)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
