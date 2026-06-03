/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface StudySection {
  id: string;
  title: string;
  subtitle?: string;
  paragraphs: string[];
  highlightQuote?: string;
  keyTakeaways: string[];
  reflectionPrompt: string;
}

export interface UserNote {
  id: string;
  sectionId: string;
  content: string;
  timestamp: string;
}

export interface InventoryItem {
  id: string;
  person: string;
  harmType: 'physical' | 'mental' | 'emotional' | 'spiritual' | 'various';
  damageDescription: string;
  willingnessLevel: number; // 1 to 5 stars/points
  status: 'pendente' | 'em_progresso' | 'parcial' | 'reparado';
  notes: string;
  dateCreated: string;
}

export interface Bookmark {
  sectionId: string;
  paragraphIndex: number;
}
