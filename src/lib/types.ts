export type DocType = 'email' | 'cover' | 'essay' | 'research' | 'paragraph';
export type Tone = 'casual' | 'neutral' | 'formal';
export type Strength = 'light' | 'full';

export interface HumanizeOptions {
  docType: DocType;
  tone: Tone;
  strength: Strength;
}

export const DOC_LABELS: Record<DocType, string> = {
  email: 'Email',
  cover: 'Cover letter',
  essay: 'Essay',
  research: 'Research paper',
  paragraph: 'Paragraph',
};

export const DEFAULT_TONE: Record<DocType, Tone> = {
  email: 'casual',
  cover: 'neutral',
  essay: 'neutral',
  research: 'formal',
  paragraph: 'neutral',
};
