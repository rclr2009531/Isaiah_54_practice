export interface WordParsing {
  /** 詞類（純繁體中文，如：動詞、名詞、代名詞、介系詞、連接詞、副詞、感嘆詞） */
  partOfSpeech: string;
  /** 三字母字根（若為虛詞可省略或留空） */
  root?: string;
  /** 動詞詞幹（如：輕幹、被動幹、加強幹、加強被動幹、使役幹、使役被動幹、反身幹） */
  stem?: string;
  /** 時態或語氣（如：完成式、未完成式、命令式、主動分詞、被動分詞、不定詞絕對形） */
  conjugation?: string;
  /** 人稱、性、數（如：第二人稱陰性單數、陽性複數、陰性單數） */
  personGenderNumber?: string;
  /** 名詞或形容詞狀態（如：絕對態、結構態） */
  state?: string;
  /** 附加詞綴拆解（如：前置連接詞 וְ「並」＋ 人稱字尾 ךְ「妳的」） */
  affixes?: string;
}

export interface WordEntry {
  /** 唯一識別碼，例如 "54-1-1" */
  id: string;
  /** 所屬節號 */
  verse: number;
  /** 該節內詞序（1-indexed） */
  index: number;
  /** BHS 標準含母音點希伯來文（含連字號或分詞呈現） */
  hebrew: string;
  /** 傳給語音合成之實際誦讀文本（例如神名 יְהוָה 依傳統讀作 אֲדֹנָי） */
  spokenHebrew?: string;
  /** 若該詞後接馬所拉連字號 Maqqef（־），標記為 true 以緊密連接下一個詞 */
  hasMaqqef?: boolean;
  /** Mechon Mamre 賽法迪傳統發音羅馬拼音（大寫或重音符號標示重音音節） */
  transliteration: string;
  /** 音節拆解（以中點分隔，粗體或括號提示重音） */
  syllables: string;
  /** 純繁體中文精準字義 */
  gloss: string;
  /** 上下文語境釋義補充 */
  contextNote?: string;
  /** 純繁體中文形態學解析 */
  parsing: WordParsing;
  /** Mechon Mamre 賽法迪／馬所拉發音要點提醒 */
  pronunciationTip: string;
}

export interface VerseData {
  verse: number;
  /** 希伯來文傳統節號（如 א、ב、ג...） */
  hebrewNumeral: string;
  /** 段落歸屬 ID（用於頂欄段落快跳） */
  sectionId: 'sec-1-5' | 'sec-6-10' | 'sec-11-17';
  /** 該節完整 BHS 原文（用於單節語音朗讀） */
  fullHebrew: string;
  /** 供語音引擎朗讀用之標準誦讀文本（將神名替換為 אֲדֹנָי 以符合 Mechon Mamre 傳統） */
  spokenFullHebrew: string;
  /** 該節繁體中文參考譯文（於右側注釋欄底部可折疊對照） */
  chineseTranslation: string;
  /** BHS 馬所拉段落結束記號（如第 10 節與第 17 節的 Setumah ס） */
  masoreticMarker?: 'ס' | 'פ';
  /** 逐字解析陣列 */
  words: WordEntry[];
}

export type ChapterAudioSource = 'verse-sync' | 'mechon-mamre';
export type PlaybackSpeed = 0.6 | 0.75 | 0.9 | 1 | 1.25;
export type ManuscriptFontSize = 'sm' | 'md' | 'lg';
