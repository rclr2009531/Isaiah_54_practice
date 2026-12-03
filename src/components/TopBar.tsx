import { Pause, Play } from 'lucide-react';
import { ISAIAH_54_SECTIONS } from '../data/isaiah54';

interface TopBarProps {
  isChapterPlaying: boolean;
  isLoading: boolean;
  onJumpSection: (sectionId: 'sec-1-5' | 'sec-6-10' | 'sec-11-17') => void;
  onOpenGuide: () => void;
  onToggleChapterPlay: () => void;
}

export function TopBar({
  isChapterPlaying,
  isLoading,
  onJumpSection,
  onOpenGuide,
  onToggleChapterPlay,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#ddd2be] bg-[#fbf8f1]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-5 py-3.5 sm:px-8">
        {/* Zone 1: Single-element Brand wordmark */}
        <a
          href="#top"
          className="font-serif-tc text-lg font-semibold tracking-tight text-[#1e1916] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1f3a5f]"
        >
          以賽亞書五十四章
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="經文段落與發音指南"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5c5146]"
        >
          {ISAIAH_54_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => onJumpSection(sec.id)}
              className="cursor-pointer border-b border-transparent py-1 transition-colors duration-150 hover:border-[#8e2e1d] hover:text-[#1e1916] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1f3a5f]"
            >
              {sec.shortLabel}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenGuide}
            className="cursor-pointer border-b border-transparent py-1 transition-colors duration-150 hover:border-[#8e2e1d] hover:text-[#1e1916] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1f3a5f]"
          >
            發音指南
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleChapterPlay}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#1f3a5f] px-4 py-2 text-sm font-medium text-[#fbf8f1] transition-colors duration-150 hover:bg-[#172c48] active:scale-[0.99] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f3a5f]"
          >
            {isChapterPlaying ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>暫停整章</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{isLoading ? '載入中…' : '播放整章'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
