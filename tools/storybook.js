// §19 (the owner, 2026-12-06): every post is one small adventure from a funny children's book. The bears are the
// heroes and talk; humans are cameos, never the one who explains the day; one thread, not four.
// The months already retold in this shape; the next writer adds a month here when it is done.
export const STORYBOOK_MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08', '2027-09', '2027-10', '2027-11'];

const HUMANS = /\b(Maren|Holt|Kunuk|Tagak|Naja|Aqqaluk|Ida|Pipaluk|Jens|Bjarne)\b/g;
const BEARS = /\b(Lisa|Koen|Pim|Mum|Sam|cubs?|bears?|eagle|fox|raven|seal)\b/i;
const GUESTS = { Sam: /\bSam\b/, eagle: /\beagle\b/i, fox: /\bfox\b/i, raven: /\braven\b/i, human: HUMANS };

// The problems with one post's story text (without its margin notes and "Previously" line); none means it holds.
export function storyShape(text) {
  const problems = [];
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paras.length < 2 || paras.length > 4) problems.push(`${paras.length} paragraphs (two to four short ones)`);
  // The animals speak: at least one quoted line in a paragraph about the animals.
  if (!paras.some((p) => /"[^"]+"/.test(p) && BEARS.test(p))) problems.push('no animal speaks');
  // A human appears at most once, as a cameo.
  const humans = text.match(HUMANS) || [];
  if (humans.length > 1) problems.push(`humans named ${humans.length} times (${[...new Set(humans)].join(', ')}): a cameo at most`);
  // One thread: at most two guests besides the family.
  const guests = Object.entries(GUESTS).filter(([, re]) => new RegExp(re.source, re.flags.replace('g', '')).test(text)).map(([k]) => k);
  if (guests.length > 2) problems.push(`three threads or more: ${guests.join(', ')}`);
  return problems;
}
