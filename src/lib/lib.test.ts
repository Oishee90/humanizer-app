import { describe, expect, it } from 'vitest';
import { createDraft, FIELDS } from './drafts';
import { humanize } from './humanize';
import { applyDetail, findGeneric, isConcrete } from './review';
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
    ['My manager moved the call to noon.', true],
    ['Sales rose by 12% in one quarter.', true],
    ['We met near Dhaka last spring.', true],
    ['Sleep helps memory (Lee, 2020).', true],
    ['It lowers the error rate [3].', true],
    ['Sleep helps memory. [Add a source.]', false],
  ])('%s → concrete: %s', (s, expected) => expect(isConcrete(s)).toBe(expected));

  it('returns sentences that can be found and replaced', () => {
    const text = 'Hi Sara,\n\nMany companies use digital tools. I use 2 of them. [Say why it matters to you.]\n\nThanks';
    const items = findGeneric(text, 'email');
    expect(items.map((i) => i.sentence)).toEqual(['Many companies use digital tools.', '[Say why it matters to you.]']);
    for (const i of items) expect(text).toContain(i.sentence);
  });

  it('keeps the writer’s words as typed', () => {
    const t = 'A b c. Next one.';
    expect(applyDetail(t, 'A b c.', 'I utilize $& daily', 'replace')).toBe('I utilize $& daily. Next one.');
    expect(applyDetail(t, 'A b c.', 'Yes!', 'after')).toBe('A b c. Yes! Next one.');
    expect(applyDetail(t, 'missing', 'x', 'replace')).toBe(t);
  });

  it('lowers the score when real details go in', () => {
    const plain = run(SAMPLE);
    let text = plain;
    findGeneric(plain, 'paragraph').forEach((g, i) => {
      text = applyDetail(text, g.sentence, `My team of ${i + 3} tried this in May`, 'replace');
    });
    expect(scoreText(text + ' ' + 'I wrote this down the same week, on the bus home, because Rafi asked me to.', 'paragraph').value!)
      .toBeLessThan(scoreText(plain, 'paragraph').value!);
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
