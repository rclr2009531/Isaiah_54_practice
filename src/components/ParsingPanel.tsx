import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Loader2,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import type { VerseData, WordEntry } from '../types/hebrew';

interface ParsingPanelProps {
  word: WordEntry;
  verse: VerseData;
  isSpeakingWord: boolean;
  isLoadingWord: boolean;
  hasPrevWord: boolean;
  hasNextWord: boolean;
  onSpeakWord: (word: WordEntry) => void;
  onStepWord: (delta: -1 | 1) => void;
}

export function ParsingPanel({
  word,
  verse,
  isSpeakingWord,
  isLoadingWord,
  hasPrevWord,
  hasNextWord,
  onSpeakWord,
  onStepWord,
}: ParsingPanelProps) {
  const [showVerseTranslation, setShowVerseTranslation] = useState(false);

  const parsingRows: { label: string; value: string; isHebrew?: boolean }[] = [
    { label: '詞類', value: word.parsing.partOfSpeech },
  ];

  if (word.parsing.root) {
    parsingRows.push({
      label: '三字母字根',
      value: word.parsing.root,
      isHebrew: true,
    });
  }
  if (word.parsing.stem) {
    parsingRows.push({ label: '動詞詞幹', value: word.parsing.stem });
  }
  if (word.parsing.conjugation) {
    parsingRows.push({ label: '時態與語氣', value: word.parsing.conjugation });
  }
  if (word.parsing.personGenderNumber) {
    parsingRows.push({
      label: '人稱、性與數',
      value: word.parsing.personGenderNumber,
    });
  }
  if (word.parsing.state) {
    parsingRows.push({ label: '詞形狀態', value: word.parsing.state });
  }
  if (word.parsing.affixes) {
    parsingRows.push({ label: '詞綴拆解', value: word.parsing.affixes });
  }

  return (
    <aside
      aria-label="字詞解析手札"
      className="rounded-lg border border-[#ddd2be] bg-[#f4ede0]/70 p-6"
    >
      {/* Top Quiet Reference + Stepper */}
      <div className="flex items-center justify-between gap-3 border-b border-[#ddd2be] pb-3.5">
        <div className="text-xs text-[#786c5f] tabular-nums">
          <span>以賽亞書 54:{word.verse}</span>
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          <span>第 {word.index} 詞</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!hasPrevWord}
            onClick={() => onStepWord(-1)}
            aria-label="上一詞"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#ddd2be] bg-[#fbf8f1] text-[#5c5146] transition-colors hover:bg-[#ece3d2] hover:text-[#1e1916] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!hasNextWord}
            onClick={() => onStepWord(1)}
            aria-label="下一詞"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#ddd2be] bg-[#fbf8f1] text-[#5c5146] transition-colors hover:bg-[#ece3d2] hover:text-[#1e1916] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Focal Word Display + Phonetics + Listen Button */}
      <div className="py-5 text-center border-b border-[#ddd2be]">
        <div
          dir="rtl"
          lang="he"
          className="font-hebrew text-5xl font-medium leading-tight text-[#1e1916]"
        >
          {word.hebrew}
        </div>

        <div className="mt-3 space-y-1">
          <p className="text-lg font-semibold tracking-wide text-[#1f3a5f]">
            {word.transliteration}
          </p>
          <p className="text-xs tracking-wider text-[#786c5f]">
            音節分音：{word.syllables}
          </p>
        </div>

        <p className="mt-3 text-base font-medium text-[#1e1916]">
          {word.gloss}
        </p>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => onSpeakWord(word)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#1f3a5f] px-4 py-2 text-sm font-medium text-[#fbf8f1] transition-colors duration-150 hover:bg-[#172c48] active:scale-[0.99] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f3a5f]"
          >
            {isLoadingWord ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isLoadingWord
                ? '生成發音中…'
                : isSpeakingWord
                  ? '正在朗讀此詞'
                  : '朗讀此單字'}
            </span>
          </button>
        </div>
      </div>

      {/* Pure Traditional Chinese Morphological Parsing Definition List */}
      <div className="py-4">
        <h2 className="text-xs font-semibold tracking-wide text-[#786c5f]">
          文法解析
        </h2>
        <dl className="mt-2.5 divide-y divide-[#ddd2be]/75">
          {parsingRows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[96px_1fr] items-baseline gap-3 py-2.5 text-sm"
            >
              <dt className="text-[#786c5f]">{row.label}</dt>
              <dd
                className={
                  row.isHebrew
                    ? 'font-hebrew text-xl font-medium text-[#1e1916]'
                    : 'font-medium text-[#1e1916] leading-relaxed'
                }
                dir={row.isHebrew ? 'rtl' : undefined}
                lang={row.isHebrew ? 'he' : undefined}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        {word.contextNote && (
          <p className="mt-3 text-xs leading-relaxed text-[#5c5146]">
            語境附註：{word.contextNote}
          </p>
        )}
      </div>

      {/* Mechon Mamre Pronunciation Note (clean archival inset, no thick left bar) */}
      <div className="rounded-md border border-[#ddd2be] bg-[#fbf8f1] p-4">
        <h3 className="text-xs font-semibold text-[#8e2e1d]">
          Mechon Mamre 發音要點
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#1e1916]/90">
          {word.pronunciationTip}
        </p>
      </div>

      {/* Collapsible Full-Verse Chinese Reference Translation */}
      <div className="mt-4 border-t border-[#ddd2be] pt-3.5">
        <button
          type="button"
          onClick={() => setShowVerseTranslation((prev) => !prev)}
          aria-expanded={showVerseTranslation}
          className="flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-medium text-[#5c5146] transition-colors hover:text-[#1e1916]"
        >
          <span>檢視第 {verse.verse} 節中文參考譯文</span>
          {showVerseTranslation ? (
            <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showVerseTranslation && (
          <p className="mt-2.5 text-sm leading-relaxed text-[#1e1916]/85">
            {verse.chineseTranslation}
          </p>
        )}
      </div>
    </aside>
  );
}
