import { Volume2, X } from 'lucide-react';
import { useEffect } from 'react';
import { ISAIAH_54_WORD_MAP, MECHON_MAMRE_RULES } from '../data/isaiah54';
import type { WordEntry } from '../types/hebrew';

interface PronunciationGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onListenExample: (word: WordEntry) => void;
}

export function PronunciationGuideModal({
  isOpen,
  onClose,
  onListenExample,
}: PronunciationGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1916]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pronunciation-guide-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#ddd2be] bg-[#fbf8f1] p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#ddd2be] pb-4">
          <div>
            <p className="text-xs tracking-wide text-[#786c5f]">
              Mechon Mamre 誦讀傳統 · Abraham Shmueloff 賽法迪發音規範
            </p>
            <h2
              id="pronunciation-guide-title"
              className="mt-1 text-xl font-semibold text-[#1e1916]"
            >
              聖經希伯來文發音指南
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉發音指南"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-[#5c5146] transition-colors hover:bg-[#f4ede0] hover:text-[#1e1916] focus-visible:outline-2 focus-visible:outline-[#1f3a5f]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#5c5146]">
          本手札的單字與經節朗讀皆參照 Mechon Mamre 經典錄音（Abraham Shmueloff）所採用之傳統賽法迪／東方聖經希伯來文讀音：語速沉穩、不帶詠唱旋律、嚴守馬所拉母音點與輔音強點規範。點選下方任一範例字詞即可立即聆聽並對照解析。
        </p>

        <div className="mt-6 divide-y divide-[#ddd2be] border-t border-b border-[#ddd2be]">
          {MECHON_MAMRE_RULES.map((rule) => {
            const exampleWord = ISAIAH_54_WORD_MAP.get(rule.exampleWordId);
            return (
              <div key={rule.title} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="text-base font-semibold text-[#1e1916]">
                    {rule.title}
                  </h3>
                  {exampleWord && (
                    <button
                      type="button"
                      onClick={() => {
                        onListenExample(exampleWord);
                      }}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-md border border-[#ddd2be] bg-[#f4ede0] px-3 py-1 text-sm text-[#1f3a5f] transition-colors hover:bg-[#e6edf5] whitespace-nowrap shrink-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="font-hebrew text-lg leading-none" dir="rtl">
                        {exampleWord.hebrew}
                      </span>
                      <span className="text-xs text-[#5c5146]">
                        （{exampleWord.transliteration}）
                      </span>
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#1e1916]/85">
                  {rule.summary}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#786c5f]">
                  例證：{rule.exampleNote}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 text-xs text-[#786c5f]">
          <span>參考音源標準：Mechon Mamre（mechon-mamre.org）</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] cursor-pointer rounded-md bg-[#1f3a5f] px-4 py-2 text-sm font-medium text-[#fbf8f1] transition-colors hover:bg-[#172c48] whitespace-nowrap shrink-0"
          >
            返回閱讀手札
          </button>
        </div>
      </div>
    </div>
  );
}
