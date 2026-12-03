import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import type { HebrewAudioController } from '../hooks/useHebrewAudio';
import type { PlaybackSpeed } from '../types/hebrew';

interface AudioControlBarProps {
  audio: HebrewAudioController;
}

const SPEED_OPTIONS: PlaybackSpeed[] = [0.6, 0.75, 0.9, 1, 1.25];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AudioControlBar({ audio }: AudioControlBarProps) {
  const isMechonMode = audio.chapterSource === 'mechon-mamre';
  const isChapterOrVerseActive =
    audio.isPlaying && audio.kind !== 'word';

  const statusText = audio.isLoading
    ? '載入語音中'
    : audio.kind === 'word' && audio.isPlaying
      ? '單字朗讀中'
      : audio.kind === 'chapter-mechon' && audio.isPlaying
        ? 'Mechon Mamre 原版播放中'
        : audio.isPlaying
          ? audio.isVerseLooping
            ? `第 ${audio.activeVerse} 節循環中`
            : `第 ${audio.activeVerse} / 17 節朗讀中`
          : isMechonMode
            ? '原版整章錄音待命'
            : `焦點：第 ${audio.activeVerse} / 17 節`;

  return (
    <div
      role="region"
      aria-label="朗讀與語速控制列"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#ddd2be] bg-[#fbf8f1]/97 shadow-[0_-4px_20px_rgba(30,25,22,0.06)] backdrop-blur-sm"
    >
      {/* Inline Error Banner with Recovery Action */}
      {audio.errorMessage && (
        <div className="border-b border-[#8e2e1d]/25 bg-[#f6e7e3] px-4 py-2 text-xs text-[#8e2e1d]">
          <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{audio.errorMessage}</span>
            </div>
            <div className="flex items-center gap-2">
              {isMechonMode && (
                <button
                  type="button"
                  onClick={() => {
                    audio.setChapterSource('verse-sync');
                    audio.clearError();
                  }}
                  className="cursor-pointer rounded border border-[#8e2e1d]/40 bg-[#fbf8f1] px-2.5 py-1 font-medium text-[#8e2e1d] hover:bg-[#f4ede0] whitespace-nowrap"
                >
                  切換至逐節同步朗讀
                </button>
              )}
              <button
                type="button"
                onClick={audio.clearError}
                aria-label="關閉提示"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-[#8e2e1d]/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-2.5 sm:px-8">
        {/* Left: Transport Controls + Status */}
        <div className="flex items-center gap-2 sm:gap-3">
          {!isMechonMode && (
            <button
              type="button"
              onClick={() => void audio.stepVerse(-1)}
              disabled={audio.activeVerse <= 1}
              aria-label="上一節"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#ddd2be] bg-[#f4ede0] text-[#1e1916] transition-colors hover:bg-[#ece3d2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => void audio.toggleChapterPlayback()}
            aria-label={isChapterOrVerseActive ? '暫停朗讀' : '開始整章朗讀'}
            className="inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#1f3a5f] px-3.5 text-sm font-medium text-[#fbf8f1] transition-colors hover:bg-[#172c48] whitespace-nowrap shrink-0"
          >
            {audio.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : isChapterOrVerseActive ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isChapterOrVerseActive ? '暫停' : '播放整章'}
            </span>
          </button>

          {!isMechonMode && (
            <button
              type="button"
              onClick={() => void audio.stepVerse(1)}
              disabled={audio.activeVerse >= 17}
              aria-label="下一節"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#ddd2be] bg-[#f4ede0] text-[#1e1916] transition-colors hover:bg-[#ece3d2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {!isMechonMode && (
            <button
              type="button"
              onClick={() => audio.toggleVerseLoop()}
              aria-pressed={audio.isVerseLooping}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                audio.isVerseLooping
                  ? 'border-[#8e2e1d] bg-[#f6e7e3] text-[#8e2e1d]'
                  : 'border-[#ddd2be] bg-[#fbf8f1] text-[#5c5146] hover:bg-[#f4ede0] hover:text-[#1e1916]'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {audio.isVerseLooping ? '單節循環開啟' : '單節循環'}
              </span>
            </button>
          )}

          <span className="hidden text-xs text-[#5c5146] tabular-nums lg:inline whitespace-nowrap">
            {statusText}
          </span>
        </div>

        {/* Center: Mechon Mamre Scrub Bar OR Chapter Audio Source Switch */}
        <div className="flex flex-1 items-center justify-center gap-3 min-w-[200px]">
          {isMechonMode && (
            <div className="flex w-full max-w-xs items-center gap-2.5">
              <span className="font-mono-tabular text-xs text-[#5c5146]">
                {formatTime(audio.mechonCurrentTime)}
              </span>
              <input
                type="range"
                aria-label="Mechon Mamre 原版錄音進度"
                min={0}
                max={audio.mechonDuration || 100}
                step={0.5}
                value={audio.mechonCurrentTime}
                onChange={(e) => audio.seekMechon(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[#1f3a5f]"
              />
              <span className="font-mono-tabular text-xs text-[#786c5f]">
                {formatTime(audio.mechonDuration)}
              </span>
            </div>
          )}

          <div
            role="group"
            aria-label="整章朗讀音源模式"
            className="hidden md:inline-flex items-center rounded-md border border-[#ddd2be] bg-[#f4ede0] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => audio.setChapterSource('verse-sync')}
              aria-pressed={!isMechonMode}
              className={`min-h-[32px] cursor-pointer rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                !isMechonMode
                  ? 'bg-[#fbf8f1] text-[#1e1916] shadow-xs'
                  : 'text-[#5c5146] hover:text-[#1e1916]'
              }`}
            >
              逐節同步朗讀
            </button>
            <button
              type="button"
              onClick={() => audio.setChapterSource('mechon-mamre')}
              aria-pressed={isMechonMode}
              className={`min-h-[32px] cursor-pointer rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isMechonMode
                  ? 'bg-[#fbf8f1] text-[#1e1916] shadow-xs'
                  : 'text-[#5c5146] hover:text-[#1e1916]'
              }`}
            >
              Mechon Mamre 原版
            </button>
          </div>
        </div>

        {/* Right: Playback Speed Segmented Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden text-xs text-[#786c5f] xl:inline whitespace-nowrap">
            語速
          </span>
          <div
            role="group"
            aria-label="朗讀語速調整"
            className="inline-flex items-center rounded-md border border-[#ddd2be] bg-[#f4ede0] p-0.5"
          >
            {SPEED_OPTIONS.map((rate) => {
              const active = audio.speed === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => audio.setSpeed(rate)}
                  aria-pressed={active}
                  className={`font-mono-tabular min-h-[32px] cursor-pointer rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1f3a5f] text-[#fbf8f1]'
                      : 'text-[#5c5146] hover:text-[#1e1916]'
                  }`}
                >
                  {rate === 1 ? '1.0x' : `${rate}x`}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
