// §21 (the owner, 2026-12-07: "Maak het Nederlands"): the site is Dutch. The facts strip's place and weather come
// from tools/plan.json in English (the walk's seed and its numbers stay as they are); they are said in Dutch here.

const WEATHER = {
  'light snow': 'lichte sneeuw', clear: 'helder', calm: 'windstil', overcast: 'bewolkt', 'drifting snow': 'stuifsneeuw',
  grey: 'grijs', 'short day': 'korte dag', 'frost smoke on the water': 'zeerook op het water', twilight: 'schemer',
  'ice fog': 'ijsmist', dark: 'donker', aurora: 'noorderlicht', 'blue noon': 'blauwe middag',
  'frost smoke over the leads': 'zeerook boven de wakken', 'low sun': 'lage zon', haze: 'nevel', bright: 'stralend',
  'low drifting snow': 'laag stuivende sneeuw', sunny: 'zonnig', 'thin cloud': 'dunne bewolking', 'light wind': 'zwakke wind',
  'fog in the morning': "'s ochtends mist", 'then sun': 'daarna zon', 'midnight sun': 'middernachtzon', fog: 'mist',
  drizzle: 'motregen', 'melt ponds': 'smeltplassen', 'low cloud': 'lage wolken', 'wet snow': 'natte sneeuw',
  'fog over the floes': 'mist boven de schotsen', 'light rain': 'lichte regen', 'fog banks': 'mistbanken',
  'fog along the coast': 'mist langs de kust', 'frost at night': "'s nachts vorst", 'sleet showers': 'natte sneeuwbuien',
  'cold wind': 'koude wind', storm: 'storm', 'no visibility': 'geen zicht', 'storm from the north': 'storm uit het noorden',
  'storm easing': 'storm neemt af', gale: 'harde wind', 'blowing snow': 'jagende sneeuw', whiteout: 'alles wit',
  'storm from the south-east': 'storm uit het zuidoosten', 'bright sun': 'felle zon',
  'light wind from the north': 'zwakke noordenwind', 'storm from the south': 'storm uit het zuiden', sleet: 'natte sneeuw',
  'gale and fog': 'harde wind en mist', 'rain on the ice': 'regen op het ijs', 'gale from the north-west': 'harde noordwestenwind',
  rain: 'regen', 'calm water between the floes': 'stil water tussen de schotsen', 'low cloud on the hills': 'lage wolken op de heuvels',
  'low sun at midnight': 'lage zon om middernacht', 'first snow on the hills': 'eerste sneeuw op de heuvels',
  'first frost': 'eerste vorst', snow: 'sneeuw', blizzard: 'sneeuwstorm', 'frost smoke over the bay': 'zeerook boven de baai',
};

// "storm, north wind 25 m/s, no visibility" → "storm, noordenwind 25 m/s, geen zicht"
export function weatherNl(w) {
  return w.split(', ').map((part) => {
    if (WEATHER[part]) return WEATHER[part];
    let m = /^north wind (\d+) m\/s$/.exec(part);
    if (m) return `noordenwind ${m[1]} m/s`;
    m = /^(wind )?(\d+) m\/s$/.exec(part);
    if (m) return `${m[1] ? 'wind ' : ''}${m[2]} m/s`;
    throw new Error(`no Dutch for the weather "${part}" (tools/nl.js)`);
  }).join(', ');
}

const PREFIX = { 'fast ice off': 'vast ijs bij', 'sea ice off': 'zee-ijs bij', 'sea ice west of': 'zee-ijs ten westen van',
  'sea ice in': 'zee-ijs in de', 'land, Baffin Island near': 'land, Baffineiland bij' };
const NAME = { 'Melville Bay': 'Melvillebaai' };

// A place in Dutch; "land" stays the first word of a place ashore (the same word in both languages).
export function placeNl(prefix, name, lat, lon) {
  const coords = `${Math.abs(lat).toFixed(1).replace('.', ',')}° N ${Math.abs(lon).toFixed(1).replace('.', ',')}° W`;
  if (prefix === undefined) return name ? `land, Baffineiland, ${coords}` : `zee-ijs, ${coords}`;
  if (!PREFIX[prefix]) throw new Error(`no Dutch for the place "${prefix}" (tools/nl.js)`);
  return `${PREFIX[prefix]} ${NAME[name] || name}, ${coords}`;
}

// The months whose posts are told in Dutch; the next part adds its months here (the test holds each to no English).
export const DUTCH_MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04',
  '2027-05', '2027-06', '2027-07', '2027-08', '2027-09', '2027-10', '2027-11'];

// Words that are English and never Dutch: a post, a caption or the page that holds one still has English in it.
// ("of", "we", "is", "was", "had", "in", "over" and the like are Dutch words too, so they are not on the list.)
const ENGLISH = /\b(the|and|with|said|says|asked|they|she|he|you|your|what|this|that|from|to|it|its|his|her|but|not|are|were|have|has|just|very|all|one|then|when|where|who|why|how|because|our|my|today|story|stories|day|days|family|adopt|polar|bear|bears|ice|snow|seal|eagle)\b/gi;
export function englishWords(text) {
  return [...new Set((String(text).match(ENGLISH) || []).map((w) => w.toLowerCase()))];
}
