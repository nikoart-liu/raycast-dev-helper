export enum ToolCategory {
  ENCODING = 'Encoding & Decoding',
  FORMAT = 'Format & Convert',
  GENERATE = 'Generators',
  TIME = 'Date & Time',
  CRYPTO = 'Cryptography',
  WEB = 'Web Tools',
}

export type ToolActionType = 'detail' | 'form';

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  keywords: string[];
  actionType: ToolActionType;
}
