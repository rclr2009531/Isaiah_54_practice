import { Loader2, Pause, Play, Repeat } from 'lucide-react';
import {
  ISAIAH_54_SECTIONS,
  ISAIAH_54_TOTAL_WORDS,
  ISAIAH_54_VERSES,
} from '../data/isaiah54';
import type { ActivePlaybackKind } from '../hooks/useHebrewAudio';
import type { ManuscriptFontSize, VerseData, WordEntry } from '../types/hebrew';

interface ManuscriptReaderProps {
  selectedWordId: string;
  activeWordId: string | null;
  activeVerse: number;
  playbackKind: ActivePlaybackKind;
  isPlaying: boolean;
  isLoading: boolean;
  isVerseLooping: boolean;
  fontSize: ManuscriptFontSize;
  onFontSizeChange: (size: ManuscriptFontSize) => void;
  onSelectWord: (word: WordEntry) => void;
  onPlayVerse: (verseNumber: number) => void;
  onToggleVerseLoop: (verseNumber: number) => void;
}

const FONT_SIZE_CLASSES: Record<ManuscriptFontSize, string> = {
  sm: 'text-[26px] leading-[2.35]',
  md: 'text-[31px] sm:text-[34px] leading-[2.45]',
  lg: 'text-[36px] sm:text-[40px] leading-[2.5]',
};

const FONT_OPTIONS: { id: ManuscriptFontSize; label: string }[] = [
  { id: 'sm', label: '小' },
  { id: 'md', label: '中' },
  { id: 'lg', label: '大' },
];

export function ManuscriptReader({
  selectedWordId,
  activeWordId,
  activeVerse,
  playbackKind,
  isPlaying,
  isLoading,
  isVerseLooping,
  fontSize,
  onFontSizeChange,
  onSelectWord,
  onPlayVerse,
  onToggleVerseLoop,
}: ManuscriptReaderProps) {
  const sectionByFirstVerse = new Map(
    ISAIAH_54_SECTIONS.map((s) => [s.firstVerse, s])
  );

  return (
    <section
      id="top"
      aria-label="以賽亞書第五十四章希伯來文經文"
      className="min-w-0"
    >
      {/* Archival Manuscript Folio Header */}
      <div className="border-b border-[#ddd2be] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-xs tracking-wide text-[#786c5f]">
              BHS 馬所拉希伯來文抄本 · 共 17 節 · {ISAIAH_54_TOTAL_WORDS} 字詞 ·
              Mechon Mamre 賽法迪發音
            </p>
            <h1 className="mt-2 font-serif-tc text-2xl font-semibold tracking-tight text-[#1e1916] sm:text-3xl [text-wrap:balance]">
              以賽亞書 第五十四章
            </h1>
          </div>

          <div
            className="font-hebrew text-right text-2xl font-medium text-[#5c5146] sm:text-3xl"
            dir="rtl"
            lang="he"
          >
            יְשַׁעְיָהוּ נ״ד
          </div>
        </div>

        {/* Reading Utility Bar: subtle instruction + font size segmented control */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-1">
          <p className="text-sm text-[#5c5146]">
            點擊經文中任意希伯來文字詞，即刻朗讀並於右側手札檢視純繁體中文文法解析。
          </p>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs text-[#786c5f] whitespace-nowrap">經文字級</span>
            <div
              role="group"
              aria-label="經文字級調整"
              className="inline-flex items-center rounded-md border border-[#ddd2be] bg-[#f4ede0] p-0.5"
            >
              {FONT_OPTIONS.map((opt) => {
                const active = fontSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onFontSizeChange(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[34px] min-w-[36px] cursor-pointer rounded px-2.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#fbf8f1] text-[#1e1916] shadow-xs'
                        : 'text-[#5c5146] hover:text-[#1e1916]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Verse Stream */}
      <div className="divide-y divide-[#ddd2be]/80">
        {ISAIAH_54_VERSES.map((verse: VerseData) => {
          const sectionIntro = sectionByFirstVerse.get(verse.verse);
          const isCurrentVersePlaying =
            activeVerse === verse.verse &&
            (playbackKind === 'verse' || playbackKind === 'chapter-sync') &&
            isPlaying;
          const isCurrentVerseLoading =
            activeVerse === verse.verse &&
            (playbackKind === 'verse' || playbackKind === 'chapter-sync') &&
            isLoading;
          const isThisVerseLooping =
            activeVerse === verse.verse && isVerseLooping;

          return (
            <div
              key={verse.verse}
              id={sectionIntro ? sectionIntro.id : `verse-${verse.verse}`}
              data-verse={verse.verse}
              className={`scroll-mt-24 py-6 transition-colors duration-200 ${
                isCurrentVersePlaying || isCurrentVerseLoading
                  ? ' -mx-4 rounded-lg bg-[#f4ede0]/85 px-4 ring-1 ring-[#ddd2be] sm:-mx-5 sm:px-5'
                  : ''
              }`}
            >
              {/* Quiet Section Heading when a new pericope begins */}
              {sectionIntro && (
                <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-[#ddd2be]/60 pb-2.5">
                  <h2 className="text-sm font-semibold text-[#5c5146]">
                    {sectionIntro.range} · {sectionIntro.title}
                  </h2>
                </div>
              )}

              {/* Verse Header Row: Verse Ref (left) + Per-Verse Audio Controls (right) */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-tabular text-xs font-medium text-[#8e2e1d]">
                    54:{verse.verse}
                  </span>
                  <span
                    className="font-hebrew text-sm font-semibold text-[#8e2e1d]/85"
                    dir="rtl"
                    lang="he"
                  >
                    {verse.hebrewNumeral}
                  </span>
                  {isCurrentVersePlaying && (
                    <span className="text-xs text-[#1f3a5f]">
                      · {isThisVerseLooping ? '單節循環朗讀中' : '朗讀中'}
                    </span>
                  )}
                  {isCurrentVerseLoading && (
                    <span className="text-xs text-[#786c5f]">· 準備語音中</span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlayVerse(verse.verse)}
                    aria-label={
                      isCurrentVersePlaying
                        ? `停止朗讀第 ${verse.verse} 節`
                        : `朗讀第 ${verse.verse} 節`
                    }
                    className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1f3a5f] ${
                      isCurrentVersePlaying
                        ? 'border-[#1f3a5f] bg-[#1f3a5f] text-[#fbf8f1]'
                        : 'border-[#ddd2be] bg-[#fbf8f1] text-[#1e1916] hover:border-[#bcae96] hover:bg-[#f4ede0]'
                    }`}
                  >
                    {isCurrentVerseLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : isCurrentVersePlaying ? (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{isCurrentVersePlaying ? '停止' : '朗讀此節'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleVerseLoop(verse.verse)}
                    aria-pressed={isThisVerseLooping}
                    aria-label={`單節循環第 ${verse.verse} 節`}
                    className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#8e2e1d] ${
                      isThisVerseLooping
                        ? 'border-[#8e2e1d] bg-[#f6e7e3] text-[#8e2e1d]'
                        : 'border-[#ddd2be] bg-[#fbf8f1] text-[#5c5146] hover:border-[#bcae96] hover:bg-[#f4ede0] hover:text-[#1e1916]'
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isThisVerseLooping ? '循環中' : '單節循環'}</span>
                  </button>
                </div>
              </div>

              {/* Clean, Uncluttered RTL BHS Hebrew Text */}
              <div
                dir="rtl"
                lang="he"
                className={`font-hebrew text-right tracking-normal text-[#1e1916] select-text ${FONT_SIZE_CLASSES[fontSize]}`}
              >
                {verse.words.map((word) => {
                  const isSelected = selectedWordId === word.id;
                  const isSpeakingThisWord = activeWordId === word.id;

                  return (
                    <span key={word.id} className="inline">
                      <button
                        type="button"
                        onClick={() => onSelectWord(word)}
                        aria-pressed={isSelected}
                        title="點擊聆聽發音並檢視解析"
                        className={`inline cursor-pointer rounded-md px-1.5 py-0.5 align-baseline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f3a5f] ${
                          isSpeakingThisWord
                            ? 'bg-[#1f3a5f] text-[#fbf8f1]'
                            : isSelected
                              ? 'bg-[#e6edf5] text-[#1f3a5f] ring-1 ring-[#1f3a5f]/35'
                              : 'hover:bg-[#ece3d2] hover:text-[#1f3a5f]'
                        }`}
                      >
                        {word.hebrew}
                      </button>
                      {word.hasMaqqef ? (
                        <span
                          aria-hidden="true"
                          className="select-none text-[#786c5f]"
                        >
                          ־
                        </span>
                      ) : (
                        ' '
                      )}
                    </span>
                  );
                })}
                {verse.masoreticMarker && (
                  <span
                    className="mr-3 inline-block font-hebrew text-xl font-medium text-[#8e2e1d]/80"
                    title="馬所拉段落結束記號（Setumah）"
                  >
                    {verse.masoreticMarker}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
