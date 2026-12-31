import { describe, expect, it } from 'vitest';
import { cleanAnswer, keepsFacts, toBlocks } from './chunks';
import { createDraft, FIELDS } from './drafts';
import { humanize } from './humanize';
import { isConcrete } from './review';
import { scoreText } from './score';
import { splitSentences } from './text';
import type { DocType, HumanizeOptions } from './types';

const base: HumanizeOptions = { docType: 'paragraph', tone: 'neutral', strength: 'full' };
const run = (text: string, o: Partial<HumanizeOptions> = {}) => humanize(text, { ...base, ...o }).text;

const SAMPLE = `In today's fast-paced world, remote work plays a crucial role in shaping how individuals collaborate. Moreover, it is important to note that numerous companies utilize digital tools in order to facilitate communication. Furthermore, remote work has the ability to improve focus, and it does not require a daily commute, which saves employees several hours every week. Additionally, teams can leverage a wide range of platforms to stay connected. In conclusion, remote work is a testament to how technology can transform the workplace.`;

describe('humanize', () => {
  it.each([
    ['We utilize tools in order to win.', 'We use tools to win.'],
    ['Moreover, costs fell.', 'Costs fell.'],
    ['It is important to note that costs fell.', 'Costs fell.'],
    ['Moreover, it is important to note that costs fell.', 'Costs fell.'],
    ['This is a crucial step.', 'This is an important step.'],
    ['This was an intricate plan.', 'This was a complex plan.'],
    ['Sleep plays a vital role in learning.', 'Sleep is central to learning.'],
    ['Sleep can play a key role in learning.', 'Sleep can be central to learning.'],
    ['The study delves into sleep.', 'The study looks at sleep.'],
    ['It not only saves time but also cuts cost.', 'It saves time and cuts cost.'],
    ['The plan — a simple one — worked.', 'The plan, a simple one, worked.'],
    ['Teams can leverage a wide range of platforms.', 'Teams can use many platforms.'],
  ])('%s', (input, expected) => expect(run(input)).toBe(expected));

  it('contracts only where it is grammatical', () => {
    expect(run('It is late and we do not mind.')).toBe("It's late and we don't mind.");
    expect(run('I know what it is.')).toBe('I know what it is.');
    expect(run('It is as good as it is cheap.')).toBe("It's as good as it is cheap.");
    expect(run('We do notice it.')).toBe('We do notice it.');
    expect(run('I have a class.')).toBe('I have a class.');
    expect(run('I have worked here.')).toBe("I've worked here.");
    expect(run('It is late.', { tone: 'formal' })).toBe('It is late.');
  });

  it('never changes quotes, links, citations or placeholders', () => {
    const kept = ['"We utilize numerous tools"', '“do not utilize”', 'https://a.com/utilize', '(Utilize et al., 2021)', '[utilize this]', 'utilize@mail.com'];
    const out = run(`Here ${kept.join(' and ')} stay.`);
    for (const k of kept) expect(out).toContain(k);
  });

  it('restores nested protected text and keeps numbers', () => {
    const text = 'She said "it works (Lee, 2020) for [name]" in 2019–2021 for 5 people.';
    expect(run(text)).toBe(text);
  });

  it('splits long sentences without leaving fragments', () => {
    const out = run('The team tested the new process for three weeks across four offices, and it found that most staff finished their reports a day earlier.');
    expect(out).toBe('The team tested the new process for three weeks across four offices. It found that most staff finished their reports a day earlier.');
    const conditional = 'If the team tests the new process for three weeks across four offices, and it finds that most staff finish early, the plan will continue.';
    expect(run(conditional)).toBe(conditional);
  });

  it('keeps line breaks, lists and headings', () => {
    const text = 'Title Here\n\n- first item\n- second item\n\nA short line.';
    expect(run(text)).toBe(text);
  });

  it('keeps technical terms in research papers', () => {
    expect(run('We used robust errors.', { docType: 'research', tone: 'formal' })).toBe('We used robust errors.');
  });

  it('is stable when run twice and handles empty input', () => {
    const once = run(SAMPLE);
    expect(run(once)).toBe(once);
    expect(run('')).toBe('');
  });
});

describe('scoreText', () => {
  it('drops on a stock-phrase sample after rewriting', () => {
    const before = scoreText(SAMPLE, 'paragraph').value!;
    const after = scoreText(run(SAMPLE), 'paragraph').value!;
    expect(before).toBeGreaterThan(50);
    expect(after).toBeLessThan(before);
    // Rewording alone leaves generic content, so the score must stay high.
    expect(after).toBeGreaterThan(50);
  });

  it('does not praise a smooth AI rewrite that detectors flag', () => {
    const text = "Artificial intelligence is really changing the world - it's affecting how we work, communicate, and live our lives. We're already seeing it in things like personalized suggestions on social media and advanced systems for diagnosing medical issues. AI has some big advantages, like making us more productive, efficient, and better at solving tough problems quickly. But as it gets more advanced, there are also worries about what it might mean for jobs, keeping our data private, and whether it'll be used for the wrong things. So it's important that people, companies, and governments get a handle on what AI can and can't do.";
    expect(scoreText(text, 'essay').value!).toBeGreaterThan(45);
  });

  it('does not judge short text', () => expect(scoreText('Too short.', 'email').value).toBeNull());

  it('does not simply return a low number for everything', () => {
    const flat = Array(8).fill('The system provides a holistic and dynamic user experience.').join(' ');
    expect(scoreText(flat, 'paragraph').value).toBeGreaterThan(70);
  });
});

describe('review', () => {
  it.each([
    ['Many companies use digital tools.', false],
    ['Today, remote work matters to everyone.', false],
    ['It changes how we live our lives.', false],
    ['My manager moved the call to noon.', true],
    ['Sales rose by 12% in one quarter.', true],
    ['We met near Dhaka last spring.', true],
    ['Sleep helps memory (Lee, 2020).', true],
    ['It lowers the error rate [3].', true],
    ['Sleep helps memory. [Add a source.]', false],
  ])('%s → concrete: %s', (s, expected) => expect(isConcrete(s)).toBe(expected));
});

describe('AI rewrite helpers', () => {
  it('leaves greetings, headings and lists alone and keeps the layout', () => {
    const text = 'Hi Sara,\n\nI wanted to ask if we can move the call to Friday.\n\n- a list item with quite a few words in it\n\nThanks,\nLee';
    const blocks = toBlocks(text);
    expect(blocks.map((b) => b.text).join('\n')).toBe(text);
    expect(blocks.filter((b) => b.rewrite).map((b) => b.text)).toEqual(['I wanted to ask if we can move the call to Friday.']);
  });

  it('removes chat wrapping from answers', () => {
    expect(cleanAnswer("Here's the rewritten paragraph:\n\nCosts fell.")).toBe('Costs fell.');
    expect(cleanAnswer('"Costs fell."')).toBe('Costs fell.');
    expect(cleanAnswer('Here is why costs fell: rent.')).toBe('Here is why costs fell: rent.');
  });

  it('rejects rewrites that lose facts or run away', () => {
    const src = 'Sales rose 12% in 2020 (Lee, 2021), and staff said "it helped" a lot.';
    expect(keepsFacts(src, 'Staff said "it helped" a lot, and sales went up 12% in 2020 (Lee, 2021).')).toBe(true);
    expect(keepsFacts(src, 'Staff said "it helped" a lot, and sales went up in 2020 (Lee, 2021).')).toBe(false);
    expect(keepsFacts(src, 'Sales rose.')).toBe(false);
  });
});

describe('drafts and sentences', () => {
  it.each(Object.keys(FIELDS) as DocType[])('%s draft uses the given points', (type) => {
    const out = createDraft(type, { topic: 'Sleep', recipient: 'Acme', stance: 'Sleep matters', points: '- slept well\n2. woke early' });
    expect(out).toContain('Slept well.');
    expect(out).toContain('Woke early.');
    expect(out).not.toMatch(/undefined|\.\./);
  });

  it('keeps abbreviations and initials whole', () => {
    expect(splitSentences('Dr. Lee met J. Smith at 5 p.m. today. They spoke.')).toEqual(['Dr. Lee met J. Smith at 5 p.m. today.', 'They spoke.']);
  });
});
