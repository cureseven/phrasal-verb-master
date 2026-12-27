/** 再生した読み上げの種類。phrase は句動詞・動詞そのもの、example は例文 */
export type SpeechKind = 'phrase' | 'example';

export interface SpeechRankingEntry {
  text: string;
  count: number;
}

export type SpeechRanking = Record<SpeechKind, SpeechRankingEntry[]>;
