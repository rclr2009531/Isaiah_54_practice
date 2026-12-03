import { useCallback, useEffect, useRef, useState } from 'react';
import { ISAIAH_54_VERSES } from '../data/isaiah54';
import type { ChapterAudioSource, PlaybackSpeed, VerseData, WordEntry } from '../types/hebrew';

const STORAGE_SPEED_KEY = 'isaiah54_playback_speed';
const VALID_SPEEDS: PlaybackSpeed[] = [0.6, 0.75, 0.9, 1, 1.25];

function loadSavedSpeed(): PlaybackSpeed {
  try {
    const raw = Number(localStorage.getItem(STORAGE_SPEED_KEY));
    if (VALID_SPEEDS.includes(raw as PlaybackSpeed)) {
      return raw as PlaybackSpeed;
    }
  } catch {
    // Ignore storage access errors
  }
  return 1;
}

export type ActivePlaybackKind =
  | 'idle'
  | 'word'
  | 'verse'
  | 'chapter-sync'
  | 'chapter-mechon';

export interface HebrewAudioController {
  kind: ActivePlaybackKind;
  chapterSource: ChapterAudioSource;
  setChapterSource: (source: ChapterAudioSource) => void;
  isPlaying: boolean;
  isLoading: boolean;
  activeWordId: string | null;
  activeVerse: number;
  isVerseLooping: boolean;
  speed: PlaybackSpeed;
  setSpeed: (speed: PlaybackSpeed) => void;
  errorMessage: string | null;
  clearError: () => void;
  mechonCurrentTime: number;
  mechonDuration: number;
  seekMechon: (seconds: number) => void;
  playWord: (word: WordEntry) => Promise<void>;
  playVerse: (verseNumber: number, forceLoop?: boolean) => Promise<void>;
  toggleVerseLoop: (verseNumber?: number) => void;
  toggleChapterPlayback: () => Promise<void>;
  stepVerse: (delta: -1 | 1) => Promise<void>;
  stopAll: () => void;
}

export function useHebrewAudio(
  onVerseFocusChange?: (verseNumber: number) => void
): HebrewAudioController {
  const [kind, setKind] = useState<ActivePlaybackKind>('idle');
  const [chapterSource, setChapterSourceState] = useState<ChapterAudioSource>('verse-sync');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  const [activeVerse, setActiveVerse] = useState<number>(1);
  const [isVerseLooping, setIsVerseLooping] = useState(false);
  const [speed, setSpeedState] = useState<PlaybackSpeed>(loadSavedSpeed);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mechonCurrentTime, setMechonCurrentTime] = useState(0);
  const [mechonDuration, setMechonDuration] = useState(0);

  // Refs for stable async coordination without stale closures
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const mechonAudioRef = useRef<HTMLAudioElement | null>(null);
  const blobCacheRef = useRef<Map<string, string>>(new Map());
  const inflightFetchRef = useRef<Map<string, Promise<string>>>(new Map());
  const loopTimerRef = useRef<number | null>(null);
  const requestSeqRef = useRef(0);

  const speedRef = useRef(speed);
  speedRef.current = speed;
  const isVerseLoopingRef = useRef(isVerseLooping);
  isVerseLoopingRef.current = isVerseLooping;
  const kindRef = useRef(kind);
  kindRef.current = kind;
  const activeVerseRef = useRef(activeVerse);
  activeVerseRef.current = activeVerse;
  const chapterSourceRef = useRef(chapterSource);
  chapterSourceRef.current = chapterSource;

  const applyPlaybackRate = useCallback((el: HTMLAudioElement | null, rate: number) => {
    if (!el) return;
    el.playbackRate = rate;
    const pitchEl = el as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if ('preservesPitch' in pitchEl) pitchEl.preservesPitch = true;
    if ('mozPreservesPitch' in pitchEl) pitchEl.mozPreservesPitch = true;
    if ('webkitPreservesPitch' in pitchEl) pitchEl.webkitPreservesPitch = true;
  }, []);

  const clearLoopTimer = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
  }, []);

  const pauseAllAudioElements = useCallback(() => {
    clearLoopTimer();
    if (ttsAudioRef.current) {
      ttsAudioRef.current.onended = null;
      ttsAudioRef.current.onerror = null;
      ttsAudioRef.current.pause();
    }
    if (mechonAudioRef.current) {
      mechonAudioRef.current.pause();
    }
  }, [clearLoopTimer]);

  const stopAll = useCallback(() => {
    requestSeqRef.current += 1;
    pauseAllAudioElements();
    setIsPlaying(false);
    setIsLoading(false);
    setActiveWordId(null);
    setKind('idle');
  }, [pauseAllAudioElements]);

  const fetchTtsUrl = useCallback(
    async (cacheKey: string, hebrewText: string, scope: 'word' | 'verse'): Promise<string> => {
      const fullKey = `${scope}:${cacheKey}`;
      const existing = blobCacheRef.current.get(fullKey);
      if (existing) return existing;

      const inflight = inflightFetchRef.current.get(fullKey);
      if (inflight) return inflight;

      const promise = (async () => {
        const res = await fetch('/api/tts/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cacheKey, hebrewText, scope }),
        });

        if (!res.ok) {
          let errText = '語音生成失敗，請稍後再試。';
          try {
            const payload = (await res.json()) as { error?: string };
            if (payload.error) errText = payload.error;
          } catch {
            // Keep default message
          }
          throw new Error(errText);
        }

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        blobCacheRef.current.set(fullKey, url);
        return url;
      })();

      inflightFetchRef.current.set(fullKey, promise);
      try {
        return await promise;
      } finally {
        inflightFetchRef.current.delete(fullKey);
      }
    },
    []
  );

  const prefetchVerse = useCallback(
    (verseNumber: number) => {
      const verseObj = ISAIAH_54_VERSES.find((v) => v.verse === verseNumber);
      if (!verseObj) return;
      void fetchTtsUrl(`verse-${verseObj.verse}`, verseObj.spokenFullHebrew, 'verse').catch(
        () => {
          // Silent background prefetch
        }
      );
    },
    [fetchTtsUrl]
  );

  const playTtsVerseInternal = useCallback(
    async (verseNumber: number, modeKind: 'verse' | 'chapter-sync') => {
      const verseObj: VerseData | undefined = ISAIAH_54_VERSES.find(
        (v) => v.verse === verseNumber
      );
      if (!verseObj) {
        stopAll();
        return;
      }

      const seq = ++requestSeqRef.current;
      pauseAllAudioElements();
      setErrorMessage(null);
      setKind(modeKind);
      setActiveWordId(null);
      setActiveVerse(verseNumber);
      setIsLoading(true);
      setIsPlaying(false);
      onVerseFocusChange?.(verseNumber);

      // Prefetch next verse during continuous chapter reading
      if (modeKind === 'chapter-sync' && verseNumber < ISAIAH_54_VERSES.length) {
        prefetchVerse(verseNumber + 1);
      }

      try {
        const audioUrl = await fetchTtsUrl(
          `verse-${verseObj.verse}`,
          verseObj.spokenFullHebrew,
          'verse'
        );

        if (seq !== requestSeqRef.current) return;

        if (!ttsAudioRef.current) {
          ttsAudioRef.current = new Audio();
        }
        const audio = ttsAudioRef.current;
        audio.src = audioUrl;
        audio.currentTime = 0;
        applyPlaybackRate(audio, speedRef.current);

        audio.onended = () => {
          if (seq !== requestSeqRef.current) return;

          if (isVerseLoopingRef.current) {
            setIsPlaying(false);
            clearLoopTimer();
            loopTimerRef.current = window.setTimeout(() => {
              if (seq !== requestSeqRef.current) return;
              void playTtsVerseInternal(verseNumber, modeKind);
            }, 700);
            return;
          }

          if (modeKind === 'chapter-sync' && verseNumber < ISAIAH_54_VERSES.length) {
            setIsPlaying(false);
            clearLoopTimer();
            loopTimerRef.current = window.setTimeout(() => {
              if (seq !== requestSeqRef.current) return;
              void playTtsVerseInternal(verseNumber + 1, 'chapter-sync');
            }, 550);
            return;
          }

          setIsPlaying(false);
          setKind('idle');
        };

        audio.onerror = () => {
          if (seq !== requestSeqRef.current) return;
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMessage('無法播放該節音訊，請再點擊一次重試。');
        };

        await audio.play();
        if (seq !== requestSeqRef.current) return;
        setIsLoading(false);
        setIsPlaying(true);
      } catch (err: unknown) {
        if (seq !== requestSeqRef.current) return;
        setIsLoading(false);
        setIsPlaying(false);
        setKind('idle');
        setErrorMessage(
          err instanceof Error ? err.message : '語音載入失敗，請稍後再試。'
        );
      }
    },
    [
      applyPlaybackRate,
      clearLoopTimer,
      fetchTtsUrl,
      onVerseFocusChange,
      pauseAllAudioElements,
      prefetchVerse,
      stopAll,
    ]
  );

  const playWord = useCallback(
    async (word: WordEntry) => {
      const seq = ++requestSeqRef.current;
      pauseAllAudioElements();
      setErrorMessage(null);
      setKind('word');
      setActiveWordId(word.id);
      setActiveVerse(word.verse);
      setIsLoading(true);
      setIsPlaying(false);

      const textToSpeak = word.spokenHebrew ?? word.hebrew;

      try {
        const audioUrl = await fetchTtsUrl(word.id, textToSpeak, 'word');
        if (seq !== requestSeqRef.current) return;

        if (!ttsAudioRef.current) {
          ttsAudioRef.current = new Audio();
        }
        const audio = ttsAudioRef.current;
        audio.src = audioUrl;
        audio.currentTime = 0;
        applyPlaybackRate(audio, speedRef.current);

        audio.onended = () => {
          if (seq !== requestSeqRef.current) return;
          setIsPlaying(false);
          setActiveWordId(null);
          setKind('idle');
        };

        audio.onerror = () => {
          if (seq !== requestSeqRef.current) return;
          setIsLoading(false);
          setIsPlaying(false);
          setActiveWordId(null);
          setErrorMessage('單字發音播放失敗，請重試。');
        };

        await audio.play();
        if (seq !== requestSeqRef.current) return;
        setIsLoading(false);
        setIsPlaying(true);
      } catch (err: unknown) {
        if (seq !== requestSeqRef.current) return;
        setIsLoading(false);
        setIsPlaying(false);
        setActiveWordId(null);
        setKind('idle');
        setErrorMessage(
          err instanceof Error ? err.message : '無法生成單字語音，請稍後再試。'
        );
      }
    },
    [applyPlaybackRate, fetchTtsUrl, pauseAllAudioElements]
  );

  const playVerse = useCallback(
    async (verseNumber: number, forceLoop?: boolean) => {
      if (typeof forceLoop === 'boolean') {
        setIsVerseLooping(forceLoop);
        isVerseLoopingRef.current = forceLoop;
      }
      // If clicking the currently playing same verse without forcing loop on, toggle pause
      if (
        kindRef.current === 'verse' &&
        activeVerseRef.current === verseNumber &&
        isPlaying &&
        forceLoop === undefined
      ) {
        stopAll();
        return;
      }
      await playTtsVerseInternal(verseNumber, 'verse');
    },
    [isPlaying, playTtsVerseInternal, stopAll]
  );

  const toggleVerseLoop = useCallback(
    (verseNumber?: number) => {
      const targetVerse = verseNumber ?? activeVerseRef.current;
      const turningOn =
        verseNumber !== undefined && verseNumber !== activeVerseRef.current
          ? true
          : !isVerseLoopingRef.current;

      setIsVerseLooping(turningOn);
      isVerseLoopingRef.current = turningOn;

      if (turningOn) {
        // Ensure we are playing the target verse in loop mode
        if (
          !isPlaying ||
          activeVerseRef.current !== targetVerse ||
          kindRef.current === 'word' ||
          kindRef.current === 'chapter-mechon'
        ) {
          void playTtsVerseInternal(targetVerse, 'verse');
        }
      }
    },
    [isPlaying, playTtsVerseInternal]
  );

  const ensureMechonAudio = useCallback(() => {
    if (!mechonAudioRef.current) {
      const el = new Audio('/api/audio/mechon-mamre');
      el.preload = 'metadata';
      el.ontimeupdate = () => {
        setMechonCurrentTime(el.currentTime || 0);
      };
      el.onloadedmetadata = () => {
        if (Number.isFinite(el.duration)) {
          setMechonDuration(el.duration);
        }
      };
      el.onended = () => {
        setIsPlaying(false);
        setKind('idle');
      };
      el.onerror = () => {
        setIsLoading(false);
        setIsPlaying(false);
        setKind('idle');
        setErrorMessage(
          'Mechon Mamre 原版錄音串流目前無法連線，請點擊下方切換為「逐節同步朗讀」繼續練習整章。'
        );
      };
      mechonAudioRef.current = el;
    }
    return mechonAudioRef.current;
  }, []);

  const toggleChapterPlayback = useCallback(async () => {
    setErrorMessage(null);
    const source = chapterSourceRef.current;

    if (source === 'mechon-mamre') {
      const el = ensureMechonAudio();
      if (kindRef.current === 'chapter-mechon' && isPlaying) {
        el.pause();
        setIsPlaying(false);
        return;
      }

      requestSeqRef.current += 1;
      clearLoopTimer();
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
      }
      setIsVerseLooping(false);
      isVerseLoopingRef.current = false;
      setActiveWordId(null);
      setKind('chapter-mechon');
      setIsLoading(true);
      applyPlaybackRate(el, speedRef.current);

      try {
        await el.play();
        setIsLoading(false);
        setIsPlaying(true);
      } catch {
        setIsLoading(false);
        setIsPlaying(false);
        setKind('idle');
        setErrorMessage(
          'Mechon Mamre 原版錄音串流載入失敗，建議切換為「逐節同步朗讀」模式。'
        );
      }
      return;
    }

    // Verse-sync chapter playback
    if (kindRef.current === 'chapter-sync' && isPlaying) {
      stopAll();
      return;
    }

    setIsVerseLooping(false);
    isVerseLoopingRef.current = false;
    await playTtsVerseInternal(activeVerseRef.current || 1, 'chapter-sync');
  }, [
    applyPlaybackRate,
    clearLoopTimer,
    ensureMechonAudio,
    isPlaying,
    playTtsVerseInternal,
    stopAll,
  ]);

  const setChapterSource = useCallback(
    (source: ChapterAudioSource) => {
      if (source === chapterSourceRef.current) return;
      stopAll();
      setErrorMessage(null);
      setChapterSourceState(source);
      chapterSourceRef.current = source;
    },
    [stopAll]
  );

  const stepVerse = useCallback(
    async (delta: -1 | 1) => {
      const next = Math.min(
        ISAIAH_54_VERSES.length,
        Math.max(1, activeVerseRef.current + delta)
      );
      setActiveVerse(next);
      onVerseFocusChange?.(next);
      if (kindRef.current === 'chapter-sync' || kindRef.current === 'verse') {
        await playTtsVerseInternal(next, kindRef.current);
      }
    },
    [onVerseFocusChange, playTtsVerseInternal]
  );

  const setSpeed = useCallback(
    (nextSpeed: PlaybackSpeed) => {
      setSpeedState(nextSpeed);
      speedRef.current = nextSpeed;
      applyPlaybackRate(ttsAudioRef.current, nextSpeed);
      applyPlaybackRate(mechonAudioRef.current, nextSpeed);
      try {
        localStorage.setItem(STORAGE_SPEED_KEY, String(nextSpeed));
      } catch {
        // Ignore storage errors
      }
    },
    [applyPlaybackRate]
  );

  const seekMechon = useCallback((seconds: number) => {
    const el = mechonAudioRef.current;
    if (!el || !Number.isFinite(seconds)) return;
    el.currentTime = Math.max(0, Math.min(seconds, el.duration || seconds));
    setMechonCurrentTime(el.currentTime);
  }, []);

  const clearError = useCallback(() => setErrorMessage(null), []);

  // Cleanup blob URLs and audio elements on unmount
  useEffect(() => {
    const cache = blobCacheRef.current;
    return () => {
      clearLoopTimer();
      ttsAudioRef.current?.pause();
      mechonAudioRef.current?.pause();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [clearLoopTimer]);

  return {
    kind,
    chapterSource,
    setChapterSource,
    isPlaying,
    isLoading,
    activeWordId,
    activeVerse,
    isVerseLooping,
    speed,
    setSpeed,
    errorMessage,
    clearError,
    mechonCurrentTime,
    mechonDuration,
    seekMechon,
    playWord,
    playVerse,
    toggleVerseLoop,
    toggleChapterPlayback,
    stepVerse,
    stopAll,
  };
}
