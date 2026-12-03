import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Dedicated v1beta client for Gemini 3.8 TTS (required for speechMetadata & speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory LRU cache for synthesized Hebrew WAV clips (max ~450 entries covers entire chapter + verses)
const MAX_TTS_CACHE = 450;
const ttsCache = new Map<string, Buffer>();

function getCachedTts(key: string): Buffer | undefined {
  const hit = ttsCache.get(key);
  if (!hit) return undefined;
  ttsCache.delete(key);
  ttsCache.set(key, hit);
  return hit;
}

function setCachedTts(key: string, buf: Buffer): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_TTS_CACHE) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, buf);
}

// Cached Mechon Mamre official Isaiah 54 MP3 buffer
let mechonMamreMp3Buffer: Buffer | null = null;
let mechonMamreFetchPromise: Promise<Buffer> | null = null;

async function fetchMechonMamreMp3(): Promise<Buffer> {
  if (mechonMamreMp3Buffer) return mechonMamreMp3Buffer;
  if (mechonMamreFetchPromise) return mechonMamreFetchPromise;

  const urls = [
    'https://mechon-mamre.org/mp3/t1054.mp3',
    'https://www.mechon-mamre.org/mp3/t1054.mp3',
  ];

  mechonMamreFetchPromise = (async () => {
    let lastError: unknown = null;
    for (const url of urls) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        const upstream = await fetch(url, {
          signal: controller.signal,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (compatible; Isaiah54HebrewReader/1.0)',
            Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.5',
          },
        });
        clearTimeout(timeout);
        if (!upstream.ok) {
          throw new Error(`Upstream HTTP ${upstream.status}`);
        }
        const arrayBuf = await upstream.arrayBuffer();
        const buf = Buffer.from(arrayBuf);
        if (buf.length < 10000) {
          throw new Error('Upstream returned unexpectedly small MP3 payload');
        }
        mechonMamreMp3Buffer = buf;
        return buf;
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError ?? new Error('Unable to reach Mechon Mamre audio source');
  })();

  try {
    return await mechonMamreFetchPromise;
  } finally {
    mechonMamreFetchPromise = null;
  }
}

async function generateHebrewSpeechWav(
  hebrewText: string,
  scope: 'word' | 'verse'
): Promise<Buffer> {
  if (!process.env.GEMINI_API_KEY) {
    throw Object.assign(
      new Error('伺服器尚未設定 GEMINI_API_KEY，無法生成聖經希伯來文語音。'),
      { statusCode: 500 }
    );
  }

  // Strip Sof Pasuq (׃) so TTS reads clean Masoretic Hebrew without punctuation artifacts
  const cleanedHebrew = hebrewText.replace(/׃/g, '').trim();

  const styleInstruction =
    scope === 'word'
      ? 'Slow, clear, deliberate scholarly Biblical Hebrew pronunciation in traditional Sephardic Oriental recitation (Mechon Mamre / Abraham Shmueloff style), spoken voice without cantillation melody. Articulate every Masoretic vowel point faithfully: distinguish Qamats Qatan as short /o/, pronounce vocal sheva lightly, articulate pharyngeal Ayin and Het clearly, and geminate dagesh forte consonants. Read only the exact Hebrew word provided.'
      : 'Solemn, clear, deliberate Biblical Hebrew scripture recitation in traditional Sephardic Oriental pronunciation (Mechon Mamre / Abraham Shmueloff style), spoken voice without cantillation melody. Articulate every Masoretic vowel point faithfully: distinguish Qamats Qatan as short /o/, pronounce vocal sheva, articulate pharyngeal Ayin and Het clearly, geminate dagesh forte consonants, and observe natural Masoretic clause pacing.';

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanedHebrew,
                speechMetadata: {
                  style: styleInstruction,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('語音模型未回傳有效的音訊資料。');
      }
      return Buffer.from(base64Audio, 'base64');
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isAuthOrClientError =
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('INVALID_ARGUMENT') ||
        msg.includes('NOT_FOUND');
      if (isAuthOrClientError || attempt === 2) {
        break;
      }
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }

  throw lastError;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Synthesize single word or full verse in Mechon Mamre Sephardic Biblical Hebrew
  app.post('/api/tts/speak', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        cacheKey?: unknown;
        hebrewText?: unknown;
        scope?: unknown;
      };

      const hebrewText =
        typeof body.hebrewText === 'string' ? body.hebrewText.trim() : '';
      const scope = body.scope === 'verse' ? 'verse' : 'word';
      const cacheKey =
        typeof body.cacheKey === 'string' && body.cacheKey.trim().length > 0
          ? `${scope}:${body.cacheKey.trim()}`
          : `${scope}:${hebrewText}`;

      if (!hebrewText || hebrewText.length > 600) {
        res.status(400).json({ error: '請提供有效的希伯來文經文或單字。' });
        return;
      }

      const cached = getCachedTts(cacheKey);
      if (cached) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Content-Length', cached.length.toString());
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(cached);
        return;
      }

      const wavBuffer = await generateHebrewSpeechWav(hebrewText, scope);
      setCachedTts(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', wavBuffer.length.toString());
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : '語音生成失敗';
      console.error('[TTS Error]', rawMsg);

      let status = 502;
      let userMessage = '語音服務暫時無法回應，請稍後再試。';

      if (
        rawMsg.includes('API_KEY_INVALID') ||
        rawMsg.includes('PERMISSION_DENIED') ||
        rawMsg.includes('GEMINI_API_KEY')
      ) {
        status = 403;
        userMessage =
          '請確認已在 Settings > Secrets 面板中正確設定有效的 Gemini API 金鑰。';
      } else if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
        status = 429;
        userMessage = '語音生成次數已達目前配額上限，請稍候再試。';
      }

      res.status(status).json({ error: userMessage });
    }
  });

  // Official Mechon Mamre Isaiah 54 MP3 proxy with HTTP Range support
  app.get('/api/audio/mechon-mamre', async (req: Request, res: Response) => {
    try {
      const mp3Buffer = await fetchMechonMamreMp3();
      const total = mp3Buffer.length;
      const rangeHeader = req.headers.range;

      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');

      if (rangeHeader) {
        const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
        if (match) {
          const start = Number(match[1]);
          const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
          if (start >= total || start > end) {
            res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
            return;
          }
          const chunk = mp3Buffer.subarray(start, end + 1);
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
          res.setHeader('Content-Length', chunk.length.toString());
          res.send(chunk);
          return;
        }
      }

      res.setHeader('Content-Length', total.toString());
      res.send(mp3Buffer);
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      console.error('[Mechon Mamre Proxy Error]', rawMsg);
      res.status(502).json({
        error:
          '目前無法連線至 Mechon Mamre 原版錄音伺服器，建議切換為「逐節同步朗讀」模式繼續練習。',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Isaiah 54 Biblical Hebrew server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
