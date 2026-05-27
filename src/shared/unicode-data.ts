export interface UnicodeBlock {
  name: string;
  start: number;
  end: number;
}

export const UNICODE_BLOCKS: UnicodeBlock[] = [
  { name: "Basic Latin (ASCII)", start: 0x0000, end: 0x007f },
  { name: "Latin-1 Supplement", start: 0x0080, end: 0x00ff },
  { name: "Latin Extended-A", start: 0x0100, end: 0x017f },
  { name: "Greek and Coptic", start: 0x0370, end: 0x03ff },
  { name: "Cyrillic", start: 0x0400, end: 0x04ff },
  { name: "Hebrew", start: 0x0590, end: 0x05ff },
  { name: "Arabic", start: 0x0600, end: 0x06ff },
  { name: "Devanagari", start: 0x0900, end: 0x097f },
  { name: "Thai", start: 0x0e00, end: 0x0e7f },
  { name: "Hiragana", start: 0x3040, end: 0x309f },
  { name: "Katakana", start: 0x30a0, end: 0x30ff },
  { name: "CJK Unified Ideographs", start: 0x4e00, end: 0x9fff },
  { name: "Hangul Syllables", start: 0xac00, end: 0xd7af },
  { name: "General Punctuation", start: 0x2000, end: 0x206f },
  { name: "Currency Symbols", start: 0x20a0, end: 0x20cf },
  { name: "Arrows", start: 0x2190, end: 0x21ff },
  { name: "Mathematical Operators", start: 0x2200, end: 0x22ff },
  { name: "Box Drawing", start: 0x2500, end: 0x257f },
  { name: "Block Elements", start: 0x2580, end: 0x259f },
  { name: "Geometric Shapes", start: 0x25a0, end: 0x25ff },
  { name: "Miscellaneous Symbols", start: 0x2600, end: 0x26ff },
  { name: "Dingbats", start: 0x2700, end: 0x27bf },
  { name: "Braille Patterns", start: 0x2800, end: 0x28ff },
  { name: "CJK Radicals Supplement", start: 0x2e80, end: 0x2eff },
  { name: "CJK Symbols and Punctuation", start: 0x3000, end: 0x303f },
  { name: "Enclosed CJK Letters and Months", start: 0x3200, end: 0x32ff },
  { name: "CJK Compatibility", start: 0x3300, end: 0x33ff },
  { name: "Halfwidth and Fullwidth Forms", start: 0xff00, end: 0xffef },
  { name: "Emoticons", start: 0x1f600, end: 0x1f64f },
  { name: "Emoji — Symbols & Pictographs", start: 0x1f300, end: 0x1f5ff },
  { name: "Transport and Map Symbols", start: 0x1f680, end: 0x1f6ff },
  { name: "Supplemental Symbols and Pictographs", start: 0x1f900, end: 0x1f9ff },
];

export function findBlock(codepoint: number): UnicodeBlock | undefined {
  return UNICODE_BLOCKS.find((b) => codepoint >= b.start && codepoint <= b.end);
}
