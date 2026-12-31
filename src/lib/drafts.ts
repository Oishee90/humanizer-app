import { capitalize } from './text';
import type { DocType } from './types';

export interface Field {
  id: string;
  label: string;
  placeholder: string;
  required?: boolean;
  multiline?: boolean;
}

export type Values = Record<string, string>;

const points = (label: string, placeholder: string): Field => ({
  id: 'points', label, placeholder, required: true, multiline: true,
});

export const FIELDS: Record<DocType, Field[]> = {
  email: [
    { id: 'topic', label: 'Subject', placeholder: 'Moving our Thursday meeting', required: true },
    { id: 'recipient', label: 'To', placeholder: 'Sara' },
    { id: 'sender', label: 'Your name', placeholder: 'Your name' },
    points('What you want to say, one point per line', 'I have a class at 3 pm on Thursday\nFriday morning works for me'),
  ],
  cover: [
    { id: 'topic', label: 'Job title', placeholder: 'Junior web developer', required: true },
    { id: 'recipient', label: 'Company', placeholder: 'Acme Studio', required: true },
    { id: 'sender', label: 'Your name', placeholder: 'Your name' },
    points('Your experience, one point per line', 'I built a booking site for a local clinic\nI have used React and TypeScript for two years'),
  ],
  essay: [
    { id: 'topic', label: 'Topic', placeholder: 'School uniforms', required: true },
    { id: 'stance', label: 'Your main argument', placeholder: 'Uniforms help students focus', required: true },
    points('Supporting points, one per line', 'Students spend less time choosing clothes\nFamilies can plan the cost once a year'),
  ],
  research: [
    { id: 'topic', label: 'Paper title', placeholder: 'Sleep and exam results in first-year students', required: true },
    { id: 'stance', label: 'Research question', placeholder: 'Does sleep length predict exam scores?', required: true },
    { id: 'method', label: 'Method', placeholder: 'We surveyed 120 students over one term' },
    points('Findings or notes, one per line', 'Students who slept over seven hours scored higher\nThe effect was smaller in lab courses'),
  ],
  paragraph: [
    { id: 'topic', label: 'Topic', placeholder: 'Why I walk to work', required: true },
    points('Points to include, one per line', 'The walk takes twenty minutes\nI arrive awake and in a better mood'),
  ],
};

const sentence = (s: string): string => {
  const t = capitalize(s.trim());
  return !t || /[.!?]$/.test(t) ? t : `${t}.`;
};
const clause = (s: string): string => s.trim().replace(/[.!?]+$/, '');

/**
 * Arranges the writer's own points into the right shape for each document.
 * Facts the writer did not give are left as [bracketed prompts], never made up.
 */
export function createDraft(docType: DocType, values: Values): string {
  const get = (id: string, fallback: string): string => values[id]?.trim() || fallback;
  const topic = clause(get('topic', '[topic]'));
  const sender = get('sender', '[Your name]');
  const items = get('points', '[add a point]').split('\n')
    .map((l) => sentence(l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))).filter(Boolean);

  switch (docType) {
    case 'email':
      return [
        `Subject: ${capitalize(topic)}`,
        values.recipient?.trim() ? `Hi ${values.recipient.trim()},` : 'Hi,',
        items.join(' '),
        'Let me know what you think.',
        `Thanks,\n${sender}`,
      ].join('\n\n');

    case 'cover': {
      const company = get('recipient', '[Company]');
      const half = Math.ceil(items.length / 2);
      return [
        `Dear ${company} hiring team,`,
        `I'm applying for the ${topic} role at ${company}. [Add one sentence on why this company interests you.]`,
        items.slice(0, half).join(' '),
        ...(items.length > half ? [items.slice(half).join(' ')] : []),
        `I'd be glad to talk through any of this work and how it fits what ${company} needs. Thank you for reading.`,
        `Sincerely,\n${sender}`,
      ].join('\n\n');
    }

    case 'essay':
      return [
        capitalize(topic),
        `${sentence(get('stance', '[your main argument]'))} This essay sets out why, and what the other side gets wrong.`,
        ...items.map((p) => `${p} [Give an example or a source that shows this.]`),
        `Some readers will disagree. [State the strongest objection, then answer it.]`,
        `None of these points settles the question alone. Taken together, they support the argument this essay began with. [End with what should happen next.]`,
      ].join('\n\n');

    case 'research': {
      const question = capitalize(clause(get('stance', '[research question]')));
      const method = values.method?.trim()
        ? sentence(values.method)
        : '[Describe your sample, tools and steps.]';
      return [
        capitalize(topic),
        'Abstract',
        `This paper asks one question: ${question.charAt(0).toLowerCase()}${question.slice(1)}? ${method} ${items[0]}`,
        '1. Introduction',
        `[Explain the background and why the question matters.] The question guiding this study is simple to state. ${question}?`,
        '2. Related work',
        '[Summarize two or three sources you have read, with citations.]',
        '3. Method',
        method,
        '4. Findings',
        items.join(' '),
        '5. Discussion',
        '[Say what the findings mean and how they compare with the related work.] The study has limits. [Name them.]',
        '6. Conclusion',
        `${items[0]} [State what future work should test.]`,
        'References',
        '[List every source you cited.]',
      ].join('\n\n');
    }

    case 'paragraph':
      return items.join(' ');
  }
}
