import type { DocType } from './types';

export interface Rule {
  /** Matches the stock phrase; the a/an before it is handled by the engine. */
  find: string;
  /** Replacement text. An empty string deletes the phrase. */
  use: string;
  /** Document types where the word has a legitimate technical meaning. */
  skip?: DocType[];
}

const r = (find: string, use: string, skip?: DocType[]): Rule => ({ find, use, skip });

/** "leverage" and "foster" are only safe to swap where they must be verbs. */
const AFTER_MODAL = '(?<=\\b(?:can|could|may|might|will|would|should|must|to) )';

/** Order matters: longer phrases come before the single words they contain. */
export const RULES: Rule[] = [
  // Openers and filler that can be removed outright
  r('it(?: is|’s|\'s) (?:important|worth|crucial|essential) (?:to note|noting|to mention|mentioning|to remember) that', ''),
  r('it (?:should|must) be noted that', ''),
  r('needless to say,', ''),
  r('(?:in conclusion|to conclude|in summary|to summarize|to sum up),', ''),
  r('(?:moreover|furthermore|additionally|in addition),', ''),
  r('at the end of the day,', ''),
  r('when it comes to', 'with'),
  r('in today[’\']s (?:[\\w-]+(?:,)? ){0,3}(?:world|society|landscape|era|age),?', 'today,'),
  r('in the (?:realm|world) of', 'in'),
  r('(?:consequently|as a result),', 'so'),

  // Letters and email
  r('i hope this (?:email|message|letter) finds you well', 'I hope you are well'),
  r('i am writing to express my (?:[\\w-]+ )?interest in', 'I am interested in'),
  r('please do not hesitate to', 'please'),
  r('i would like to take this opportunity to', 'I would like to'),
  r('at your earliest convenience', 'when you can'),
  r('i am confident that', 'I think'),
  r('proven track record of', 'history of'),

  // Wordy connectors
  r('in order to', 'to'),
  r('due to the fact that', 'because'),
  r('despite the fact that', 'although'),
  r('with (?:regard|respect) to', 'about'),
  r('in the event that', 'if'),
  r('at this point in time', 'now'),
  r('has the ability to', 'can'),
  r('have the ability to', 'can'),
  r('a (?:wide|broad|diverse) (?:range|array|variety) of', 'many'),
  r('a (?:plethora|myriad|multitude) of', 'many'),
  r('a rich tapestry of', 'a mix of'),

  // Set phrases
  r('is a testament to', 'shows'),
  r('are a testament to', 'show'),
  r('(?:serves|stands) as a', 'is a'),
  r('plays an? (?:[\\w-]+ )?role in', 'is central to'),
  r(`${AFTER_MODAL}play an? (?:[\\w-]+ )?role in`, 'be central to'),
  r('play an? (?:[\\w-]+ )?role in', 'are central to'),
  r('delve(?: deeper)? into', 'look at'),
  r('delves(?: deeper)? into', 'looks at'),
  r('delved(?: deeper)? into', 'looked at'),
  r('delving(?: deeper)? into', 'looking at'),
  r('pave(?:s)? the way for', 'open the door to'),

  // Overused vocabulary
  r('utilize', 'use'), r('utilizes', 'uses'), r('utilized', 'used'), r('utilizing', 'using'),
  r('utilization of', 'use of'),
  r(`${AFTER_MODAL}leverage`, 'use'), r('leverages', 'uses'), r('leveraged', 'used'), r('leveraging', 'using'),
  r('facilitate', 'support'), r('facilitates', 'supports'), r('facilitated', 'supported'), r('facilitating', 'supporting'),
  r(`${AFTER_MODAL}foster`, 'build'), r('fosters', 'builds'), r('fostering', 'building'),
  r('underscores', 'shows'), r('underscoring', 'showing'),
  r('showcases', 'shows'), r('showcasing', 'showing'),
  r('garnered', 'gained'),
  r('embark on', 'start'), r('embarking on', 'starting'),
  r('streamline', 'simplify'), r('streamlines', 'simplifies'), r('streamlining', 'simplifying'),
  r('elevate', 'improve'), r('elevates', 'improves'), r('elevating', 'improving'),
  r('numerous', 'many'),
  r('individuals', 'people'),
  r('multifaceted', 'complex'),
  r('intricate', 'complex'),
  r('pivotal', 'key'),
  r('crucial', 'important'),
  r('paramount', 'very important'),
  r('meticulously', 'carefully'), r('meticulous', 'careful'),
  r('seamlessly', 'smoothly'), r('seamless', 'smooth'),
  r('cutting-edge', 'modern'), r('state-of-the-art', 'modern', ['research']),
  r('groundbreaking', 'new'),
  r('ever-(?:evolving|changing)', 'changing'),
  r('robust', 'strong', ['research']),
  r('comprehensive', 'full'),
  r('invaluable', 'very useful'),
  r('transformative', 'major'),
  r('vibrant', 'lively'),
  r('noteworthy', 'notable'),
];

/** Uncontracted form → contraction. Applied for casual and neutral tones only. */
export const CONTRACTIONS: [string, string][] = [
  ['do not', "don't"], ['does not', "doesn't"], ['did not', "didn't"],
  ['is not', "isn't"], ['are not', "aren't"], ['was not', "wasn't"], ['were not', "weren't"],
  ['cannot', "can't"], ['could not', "couldn't"], ['would not', "wouldn't"], ['should not', "shouldn't"],
  ['will not', "won't"], ['have not', "haven't"], ['has not', "hasn't"], ['had not', "hadn't"],
];

/** Subject contractions need a following word: "it is." must never become "it's." */
export const SUBJECT_CONTRACTIONS: [string, string][] = [
  ['I am', "I'm"], ['it is', "it's"], ['that is', "that's"], ['there is', "there's"],
  ['we are', "we're"], ['they are', "they're"], ['you are', "you're"],
  ['I have(?= (?:been|\\w+ed|had|done|made|built|seen|taken|written|led|run|found|gone|never|always|also|already)\\b)', "I've"], ['I would', "I'd"], ['I will', "I'll"], ['we will', "we'll"], ['you will', "you'll"],
];
