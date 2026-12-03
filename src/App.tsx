import { BookOpen, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioControlBar } from './components/AudioControlBar';
import { ManuscriptReader } from './components/ManuscriptReader';
import { ParsingPanel } from './components/ParsingPanel';
import { PronunciationGuideModal } from './components/PronunciationGuideModal';
import { TopBar } from './components/TopBar';
import { ISAIAH_54_VERSES, ISAIAH_54_WORD_MAP } from './data/isaiah54';
import { useHebrewAudio } from './hooks/useHebrewAudio';
import type { ManuscriptFontSize, WordEntry } from './types/hebrew';

const STORAGE_FONT_KEY = 'isaiah54_font_size';
const STORAGE_WORD_KEY = 'isaiah54_selected_word';

function loadSavedFontSize(): ManuscriptFontSize {
  try {
    const val = localStorage.getItem(STORAGE_FONT_KEY);
    if (val === 'sm' || val === 'md' || val === 'lg') return val;
  } catch {
    // Ignore storage errors
  }
  return 'md';
}

function loadSavedWordId(): string {
  try {
    const val = localStorage.getItem(STORAGE_WORD_KEY);
    if (val && ISAIAH_54_WORD_MAP.has(val)) return val;
  } catch {
    // Ignore storage errors
  }
  return '54-1-1';
}

export default function App() {
  const [selectedWordId, setSelectedWordId] = useState<string>(loadSavedWordId);
  const [fontSize, setFontSizeState] = useState<ManuscriptFontSize>(loadSavedFontSize);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isMobilePanelOpen, setIsMobilePanelOpen] = useState(false);

  const allWords = useMemo(
    () => ISAIAH_54_VERSES.flatMap((v) => v.words),
    []
  );

  const selectedWordIndex = useMemo(() => {
    const idx = allWords.findIndex((w) => w.id === selectedWordId);
    return idx >= 0 ? idx : 0;
  }, [allWords, selectedWordId]);

  const selectedWord: WordEntry = allWords[selectedWordIndex] ?? allWords[0];
  const selectedVerse = useMemo(
    () =>
      ISAIAH_54_VERSES.find((v) => v.verse === selectedWord.verse) ??
      ISAIAH_54_VERSES[0],
    [selectedWord.verse]
  );

  const handleVerseFocusChange = useCallback((verseNumber: number) => {
    const el = document.querySelector(`[data-verse="${verseNumber}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const audio = useHebrewAudio(handleVerseFocusChange);

  const setFontSize = useCallback((next: ManuscriptFontSize) => {
    setFontSizeState(next);
    try {
      localStorage.setItem(STORAGE_FONT_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const selectWordAndSpeak = useCallback(
    (word: WordEntry, openMobileDrawer = false) => {
      setSelectedWordId(word.id);
      try {
        localStorage.setItem(STORAGE_WORD_KEY, word.id);
      } catch {
        // Ignore storage errors
      }
      if (openMobileDrawer) {
        setIsMobilePanelOpen(true);
      }
      void audio.playWord(word);
    },
    [audio]
  );

  const handleStepWord = useCallback(
    (delta: -1 | 1) => {
      const nextIdx = selectedWordIndex + delta;
      if (nextIdx < 0 || nextIdx >= allWords.length) return;
      const target = allWords[nextIdx];
      selectWordAndSpeak(target, false);
      const verseEl = document.querySelector(`[data-verse="${target.verse}"]`);
      if (verseEl && target.verse !== selectedWord.verse) {
        verseEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    [allWords, selectWordAndSpeak, selectedWord.verse, selectedWordIndex]
  );

  const handleJumpSection = useCallback(
    (sectionId: 'sec-1-5' | 'sec-6-10' | 'sec-11-17') => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    []
  );

  const handleListenGuideExample = useCallback(
    (word: WordEntry) => {
      setIsGuideOpen(false);
      selectWordAndSpeak(word, false);
      const verseEl = document.querySelector(`[data-verse="${word.verse}"]`);
      if (verseEl) {
        verseEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    [selectWordAndSpeak]
  );

  // Keyboard shortcuts: Left/Right to step Hebrew words in RTL reading order
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isGuideOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepWord(1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepWord(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStepWord, isGuideOpen]);

  const isChapterPlaying =
    audio.isPlaying &&
    (audio.kind === 'chapter-sync' || audio.kind === 'chapter-mechon');

  return (
    <div className="min-h-screen bg-[#fbf8f1] text-[#1e1916]">
      <TopBar
        isChapterPlaying={isChapterPlaying}
        isLoading={
          audio.isLoading &&
          (audio.kind === 'chapter-sync' || audio.kind === 'chapter-mechon')
        }
        onJumpSection={handleJumpSection}
        onOpenGuide={() => setIsGuideOpen(true)}
        onToggleChapterPlay={() => void audio.toggleChapterPlayback()}
      />

      {/* Asymmetric Two-Column Archival Study Canvas (66% Manuscript / 34% Marginalia) */}
      <main className="mx-auto max-w-[1380px] px-5 pt-8 pb-32 sm:px-8 lg:pt-10">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]">
          <ManuscriptReader
            selectedWordId={selectedWord.id}
            activeWordId={audio.activeWordId}
            activeVerse={audio.activeVerse}
            playbackKind={audio.kind}
            isPlaying={audio.isPlaying}
            isLoading={audio.isLoading}
            isVerseLooping={audio.isVerseLooping}
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
            onSelectWord={(word) => selectWordAndSpeak(word, true)}
            onPlayVerse={(v) => void audio.playVerse(v)}
            onToggleVerseLoop={(v) => audio.toggleVerseLoop(v)}
          />

          {/* Desktop Sticky Marginalia Parsing Column */}
          <div className="hidden lg:block lg:sticky lg:top-20">
            <ParsingPanel
              word={selectedWord}
              verse={selectedVerse}
              isSpeakingWord={
                audio.isPlaying &&
                audio.kind === 'word' &&
                audio.activeWordId === selectedWord.id
              }
              isLoadingWord={
                audio.isLoading &&
                audio.kind === 'word' &&
                audio.activeWordId === selectedWord.id
              }
              hasPrevWord={selectedWordIndex > 0}
              hasNextWord={selectedWordIndex < allWords.length - 1}
              onSpeakWord={(w) => void audio.playWord(w)}
              onStepWord={handleStepWord}
            />
          </div>
        </div>

        {/* Quiet Archival Footer */}
        <footer className="mt-12 border-t border-[#ddd2be] pt-6 text-xs text-[#786c5f]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span>
              經文底本：Biblia Hebraica Stuttgartensia（BHS）以賽亞書第 54 章 · 發音基準：Mechon Mamre 賽法迪傳統
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                className="cursor-pointer underline decoration-[#cbbda6] underline-offset-4 transition-colors hover:text-[#1e1916]"
              >
                查閱 Mechon Mamre 發音規則指南
              </button>
            </div>
          </div>
        </footer>
      </main>

      {/* Mobile Floating Button to Open Parsing Drawer */}
      <button
        type="button"
        onClick={() => setIsMobilePanelOpen(true)}
        className="fixed right-4 bottom-20 z-20 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-[#1f3a5f]/25 bg-[#f4ede0] px-3.5 py-2 text-xs font-medium text-[#1f3a5f] shadow-md lg:hidden"
      >
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        <span className="font-hebrew text-base leading-none" dir="rtl">
          {selectedWord.hebrew}
        </span>
        <span>解析</span>
      </button>

      {/* Mobile Parsing Sheet Overlay */}
      {isMobilePanelOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-[#1e1916]/40 backdrop-blur-[1px] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="字詞文法解析"
          onClick={() => setIsMobilePanelOpen(false)}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-xl border-t border-[#ddd2be] bg-[#fbf8f1] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[#786c5f]">
                字詞解析手札
              </span>
              <button
                type="button"
                onClick={() => setIsMobilePanelOpen(false)}
                aria-label="收合解析視窗"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#5c5146] hover:bg-[#f4ede0]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <ParsingPanel
              word={selectedWord}
              verse={selectedVerse}
              isSpeakingWord={
                audio.isPlaying &&
                audio.kind === 'word' &&
                audio.activeWordId === selectedWord.id
              }
              isLoadingWord={
                audio.isLoading &&
                audio.kind === 'word' &&
                audio.activeWordId === selectedWord.id
              }
              hasPrevWord={selectedWordIndex > 0}
              hasNextWord={selectedWordIndex < allWords.length - 1}
              onSpeakWord={(w) => void audio.playWord(w)}
              onStepWord={handleStepWord}
            />
          </div>
        </div>
      )}

      <AudioControlBar audio={audio} />

      <PronunciationGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onListenExample={handleListenGuideExample}
      />
    </div>
  );
}
