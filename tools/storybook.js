// §19 (the owner, 2026-12-06): every post is one small adventure from a funny children's book. The bears are the
// heroes and talk; humans are cameos, never the one who explains the day; one thread, not four.
// The months already retold in this shape; the next writer adds a month here when it is done.
export const STORYBOOK_MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08', '2027-09', '2027-10', '2027-11'];

const HUMANS = /\b(Maren|Holt|Kunuk|Tagak|Naja|Aqqaluk|Ida|Pipaluk|Jens|Bjarne)\b/g;
const BEARS = /\b(Lisa|Koen|Pim|Mum|Mama|Sam|cubs?|bears?|eagle|fox|raven|seal|welp(en|je|jes)?|beer|beren|ijsbeer|ijsberen|zeearend|arend|vos|vosje|raaf|zeehond(je)?)\b/i;
const GUESTS = { Sam: /\bSam\b/, eagle: /\b(eagle|zeearend|arend)\b/i, fox: /\b(fox|vos|vosje)\b/i, raven: /\b(raven|raaf)\b/i, human: HUMANS };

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

// §22 (the owner, 2026-12-07: "Lisa heeft wel rangen doorlopen"): Lisa climbs every rung from Cadet to Majoor on
// 7 December, then to Generaal at the year's end. Every rank an army knows, lowest first, in English and (§21) in
// Dutch army terms, rung for rung; Lisa's own ladder is LISA_RANKS, climbed on the dates in LADDER.
export const RANKS = ['Cadet', 'Private', 'Corporal', 'Sergeant', 'Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier', 'General', 'Field Marshal'];
export const RANKS_NL = ['Cadet', 'Soldaat', 'Korporaal', 'Sergeant', 'Luitenant', 'Kapitein', 'Majoor', 'Luitenant-kolonel', 'Kolonel', 'Brigadegeneraal', 'Generaal', 'Veldmaarschalk'];
export const LISA_RANKS = ['Cadet', 'Soldaat', 'Korporaal', 'Sergeant', 'Luitenant', 'Kapitein', 'Majoor', 'Luitenant-kolonel', 'Kolonel', 'Generaal'];
export const LADDER = [['2026-09-06', 'Cadet'], ['2026-09-27', 'Soldaat'], ['2026-10-02', 'Korporaal'], ['2026-10-24', 'Sergeant'],
  ['2026-11-05', 'Luitenant'], ['2026-11-24', 'Kapitein'], ['2026-12-07', 'Majoor'], ['2027-02-23', 'Luitenant-kolonel'],
  ['2027-06-09', 'Kolonel'], ['2027-11-30', 'Generaal']];

// The steps of a list of promotions ([date, rank], in date order) that do not go up exactly one rung of Lisa's
// ladder from Cadet: a rank that goes down, stays, or skips one.
export function ladderSteps(promotions) {
  return promotions.flatMap(([date, rank], i) => (LISA_RANKS.indexOf(rank) === i ? [] : [`${date}: ${rank} (expected ${LISA_RANKS[i] ?? 'no more'})`]));
}
// A rank's rung on the ladder, in either language.
export const rung = (r) => (RANKS_NL.includes(r) ? RANKS_NL.indexOf(r) : RANKS.indexOf(r));
const RANK_WORD = new RegExp(`\\b(${[...RANKS, ...RANKS_NL].sort((a, b) => b.length - a.length).join('|')})\\b(?![-\\w])(?!\\s+(Pim|Koen|Sam))`, 'g');

// The ranks below Lisa's own that a post's words give her on a date after the day she earned her rank (history
// before that day, and the day itself, may name the old ones; "Captain Pim" is Pim's game, not Lisa's rank).
export function lowerRanks(date, words) {
  const held = LADDER.filter(([d]) => d <= date).at(-1);
  if (!held || date === held[0]) return [];
  return [...words.matchAll(RANK_WORD)].map((m) => m[1]).filter((r) => rung(r) < rung(held[1]));
}

// The ranks above Lisa's own that a post puts before her name before she earned them ("Majoor Lisa" in November).
// Only the title before her name: a dream ("de staf van de Generaal: besteld") or the army's way of addressing a
// Luitenant-kolonel ("Kolonel") is not a promotion.
const RANK_LISA = new RegExp(`\\b(${[...RANKS, ...RANKS_NL].sort((a, b) => b.length - a.length).join('|')})\\s+Lisa\\b`, 'g');
export function higherRanks(date, words) {
  const held = LADDER.filter(([d]) => d <= date).at(-1);
  return [...words.matchAll(RANK_LISA)].map((m) => m[1]).filter((r) => !held || rung(r) > rung(held[1]));
}

// §23 (the owner, 2026-12-07: "Maak de verhalen dat lisa en koen de helden zijn en het altijd goed komt door hun
// talent en inzet"): the posts where a problem is solved by Lisa's records and Koen's reasoning, with effort, and
// ends well; before R3524 Mama, Sam or luck solved these. Luck never solves a post anywhere in the year.
export const HEROES = ['2026-10-21', '2026-10-25', '2026-10-29', '2026-11-03', '2026-11-14', '2026-11-28', '2026-11-29',
  '2026-12-09', '2026-12-12', '2026-12-20', '2026-12-27', '2027-01-08', '2027-02-15', '2027-02-19', '2027-03-10',
  '2027-03-29', '2027-04-11', '2027-05-07', '2027-05-09', '2027-06-02', '2027-06-05', '2027-07-24', '2027-07-25',
  '2027-07-26', '2027-08-06', '2027-08-18', '2027-08-19', '2027-08-20', '2027-09-27'];
export const LISA_TALENT = /\b(telde|tel|geteld|gecontroleerd|lijst|kende|wist het|noteren|schreef|rooster|kaart|proefgaatjes|aantikken|onthouden|bekeek|Lisa's manier|gezien)\b/i;
export const KOEN_TALENT = /\b(rekende|som|dacht|theorie|natuurkunde|uitvinding|proef|snoof|Koens manier)\b/i;
export const EFFORT = /\b(nog een keer|nog eentje|opnieuw|tweede poging|tweede keer|samen|tegelijk|geoefend|oefen\w*|de hele dag|speurtocht|plan)\b/i;
export const LUCK = /\b(en geluk|het geluk|geluk (hebben|gehad|had)|toevallig|per toeval|bij toeval|puur geluk)\b/i;
export const GLOOM = /\b(niemand at|mislukt|verloren|gaf (het )?op|gaven (het )?op|te laat voor)\b/i;

// §20: posts with a joke for every age: slapstick and sound words for the little ones, the twins' two methods for
// older kids, a wink for the grown-ups (paperwork on the ice, "actually", meetings, the eagle as head office).
export const FOR_EVERYBODY = ['2026-12-07', '2026-12-10', '2027-01-12', '2027-01-26', '2027-02-23', '2027-03-28', '2027-04-19',
  '2027-04-20', '2027-06-09', '2027-07-27', '2027-09-14', '2027-10-15', '2027-11-30'];
export const SOUNDS = /\b(bonk|thud|plonk|squish|crunch|whoosh|wheee+|bump|flump|boing|splash|splat|pop|plof|plons|boem|bam|krak|kraak|knars|zoef|joehoe|woesj|roetsj|pats|pets|klets|floep|hatsjoe|knak|boink|flats|snurk)\b/i;
export const WINKS = /\b(head office|actually|paperwork|stamped|in triplicate|filed|meeting|minutes|in writing|statistically|hoofdkantoor|eigenlijk|papierwerk|formulier|gestempeld|in drievoud|vergadering|notulen|op papier|statistisch|dossier|agendapunt)\b/i;

// §24 (the owner, 2026-12-08: "maak het echtere verhalen, zoals asterix en obelix, echte avonturen"): the year as
// albums of a comic, each a quest that ends with a feast on the ice. Inspiration only: our own rivals and side
// characters, and never a name, place or catchphrase of an existing comic. ALBUM_CAST is our own recurring crowd;
// COMIC_NAMES is the checker's list of what must never appear (names, places and catchphrases of well-known comics,
// in Dutch and the original), matched as whole words, case-insensitive.
export const ALBUM_CAST = {
  rivals: /\bPochpo(ot|ten)\b/, // the boastful rival bear clan from up the coast
  foxes: /\bSluipstaartjes\b/, // the sly fox gang
  walrus: /\bSnorrebaas\b/, // the grumpy walrus who rules a beach
  raven: /\bRoddelraaf\b/, // the gossiping raven
  narwhal: /\bDraaitand\b/, // the narwhal who knows the sea routes
};
export const COMIC_NAMES = ['Asterix', 'Astérix', 'Obelix', 'Obélix', 'Idefix', 'Idéfix', 'Panoramix', 'Abraracourcix', 'Heroix',
  'Majestix', 'Assurancetourix', 'Kakofonix', 'Kostunrix', 'Automatix', 'Ordralfabetix', 'Hoefnix', 'Edelmetalix', 'Gallië',
  'Galliërs', 'Galliër', 'Romeinen', 'toverdrank', 'menhir', 'menhirs', 'druïde', 'everzwijn', 'everzwijnen', 'Rare jongens',
  'Kuifje', 'Tintin', 'Bobbie', 'Haddock', 'Professor Zonnebloem', 'Jansen en Janssen', 'Suske', 'Wiske', 'Lambik', 'Jerom', 'Sidonia',
  'Smurf', 'Smurfen', 'Robbedoes', 'Kwabbernoot', 'Marsupilami', 'Guust Flater', 'Lucky Luke', 'Daltons', 'Rataplan',
  'Jommeke', 'Nero en Madam', 'Bommel', 'Tom Poes', 'Donald Duck', 'Dagobert', 'Guus Geluk', 'Kwik, Kwek en Kwak',
  'Calvin', 'Hobbes', 'Garfield', 'Snoopy', 'Charlie Brown', 'Dommel', 'Agent 327', 'Douwe Dabbert', 'Thorgal',
  'Blake en Mortimer', 'Blueberry', 'Iznogoud', 'Ernst, Bobbie en de rest', 'Paulus de boskabouter'];
const COMIC_RE = new RegExp(`(?<![\\p{L}])(${COMIC_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}])`, 'giu');
// The names from existing comics in a text; none means it holds.
export const comicNames = (text) => [...text.matchAll(COMIC_RE)].map((m) => m[1]);
