import type { VerseData, WordEntry } from '../types/hebrew';
import { ISAIAH_54_PART_1 } from './isaiah54Part1';
import { ISAIAH_54_PART_2 } from './isaiah54Part2';
import { ISAIAH_54_PART_3 } from './isaiah54Part3';

export const ISAIAH_54_VERSES: VerseData[] = [
  ...ISAIAH_54_PART_1,
  ...ISAIAH_54_PART_2,
  ...ISAIAH_54_PART_3,
];

export const ISAIAH_54_WORD_MAP: Map<string, WordEntry> = new Map(
  ISAIAH_54_VERSES.flatMap((v) => v.words.map((w) => [w.id, w]))
);

export const ISAIAH_54_TOTAL_WORDS = ISAIAH_54_WORD_MAP.size;

export interface SectionInfo {
  id: 'sec-1-5' | 'sec-6-10' | 'sec-11-17';
  shortLabel: string;
  title: string;
  range: string;
  firstVerse: number;
}

export const ISAIAH_54_SECTIONS: SectionInfo[] = [
  {
    id: 'sec-1-5',
    shortLabel: '1–5 節',
    title: '不育者的歡呼與帳幕擴張',
    range: '第 1 至 5 節',
    firstVerse: 1,
  },
  {
    id: 'sec-6-10',
    shortLabel: '6–10 節',
    title: '挪亞之約與永恆不移的慈愛',
    range: '第 6 至 10 節',
    firstVerse: 6,
  },
  {
    id: 'sec-11-17',
    shortLabel: '11–17 節',
    title: '寶石之城與僕人的公義產業',
    range: '第 11 至 17 節',
    firstVerse: 11,
  },
];

export interface PronunciationRule {
  title: string;
  summary: string;
  exampleWordId: string;
  exampleNote: string;
}

export const MECHON_MAMRE_RULES: PronunciationRule[] = [
  {
    title: '大小卡麥茨之分（大卡麥茨 /ā/ vs. 小卡麥茨 /o/）',
    summary:
      '凡位於「無重音閉音節」或複合小卡麥茨之前的卡麥茨符號（ָ），依 Mechon Mamre 與馬所拉傳統皆讀作短促圓唇的 /o/，不可讀作 /a/。',
    exampleWordId: '54-2-3',
    exampleNote: 'אָהֳלֵךְ 讀作 ʾo-ho-LĒKH；此外第 1 節 רָנִּי（ron-NĪ）、第 5 節 כָל־（khol-）皆屬此例。',
  },
  {
    title: '深喉音 ע（Ayin）與 ח（Het）的清晰區分',
    summary:
      '不同於現代口語常將 ע 靜音化，Mechon Mamre（Abraham Shmueloff 誦讀傳統）將 ע 清楚發為濁咽喉擦音，將 ח 發為清咽喉擦音，與軟顎擦音 כ（kh）明確區別。',
    exampleWordId: '54-1-2',
    exampleNote: 'עֲקָרָה（ʿă-qā-RĀH）與第 6 節 רוּחַ（RŪ-aḥ，含偷渡帕塔）均須維持喉部共振。',
  },
  {
    title: '雙重強點（Dagesh Forte）輔音延長',
    summary:
      '輔音中央出現雙重強點（常見於加強幹、定冠詞後或同化字根）時，誦讀須略作雙輔音停頓與延長，展現字根形態的節奏感。',
    exampleWordId: '54-11-11',
    exampleNote: 'בַּסַּפִּירִים（bas-sap-pī-RĪM）連續呈現 סּ 與 פּ 兩處雙重強點。',
  },
  {
    title: '發音雪瓦與無聲雪瓦的音節劃分',
    summary:
      '詞首、長母音後或連續雙雪瓦之第二個雪瓦屬「發音雪瓦」，讀輕短的 /ə/；短母音後的閉音節雪瓦則屬「無聲雪瓦」，乾淨收束音節不拖泥帶水。',
    exampleWordId: '54-4-16',
    exampleNote: 'אַלְמְנוּתַיִךְ（ʾal-mə-nū-TA-yikh）中 לְ 無聲閉合、מְ 輕聲起音。',
  },
  {
    title: '四字神名（יְהוָה）之傳統誦讀',
    summary:
      '依猶太馬所拉「寫法與讀法」（Qere Perpetuum）及 Mechon Mamre 錄音慣例，凡遇神聖四字名 יְהוָה 一律恭敬誦讀為 אֲדֹנָי（ʾĂ-dō-NĀY，「主」）。',
    exampleWordId: '54-1-17',
    exampleNote: '本章共出現七次四字神名，點擊時皆依傳統讀作 ʾĂ-dō-NĀY。',
  },
];
