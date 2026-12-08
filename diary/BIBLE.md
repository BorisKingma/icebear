# The diary's bible (for whoever writes the next months)

**In Dutch since §21 (2026-12-07, R3522).** The whole site and every post is Dutch, written as a funny Dutch
children's book, not translated word for word. The narrator is **Tilly Sneeuwgras** (invented; no real person by
that name found on the web), Mum is **Mama**, "Previously:" is **"Eerder: "**, the tally is **"Koen tegen de wind:
2–33"**, Lisa's ranks are **Cadet, Soldaat, Korporaal, Sergeant, Luitenant, Kapitein, Majoor, Luitenant-kolonel, Kolonel,
Generaal** (§22, every rung climbed; tools/storybook.js maps them to the
English rungs), "Lisa's manier" / "Koens manier", "Verslag, Professor?", the eagle is the **donderdagarend** (a zeearend).
Sound words: plof, plons, krak, boem, zoef, joehoe, pets, bonk. Place and weather in the facts strip are said in
Dutch by tools/nl.js from the English plan. A month is added to `DUTCH_MONTHS` in tools/nl.js; the test then fails on
any English word in its posts, captions, notes or timeline. The rest of this bible is older and in English; its
rules hold, its example lines are now Dutch in the diary files.

Fiction, but true to the animal, the ice, the places and the science. Since §15 (2026-12-04) every post is told
by **Tilly Snowgrass**, an invented science communicator for kids: 40 to 90 words (aim 55 to 75), words an
8 to 10-year-old knows, one true fact hidden in the joke, no digits or units, no stated lessons. Maren Holt is
the scientist in the story, in the third person, quoted now and then. Margin notes ("> " lines) keep the tallies
and ranks. `node tools/check-diary.js <yyyy-mm>` checks a month.
One file per month, `diary/<yyyy-mm>.md`, one `## yyyy-mm-dd` heading per day, plain paragraphs under it
(no markdown beyond blank lines between paragraphs). `node tools/build-track.js` merges the text into
`entries/<yyyy-mm>.json` beside the day's fix, distance, temperature and weather (from `tools/plan.json`).

## Lisa and Koen, twins with two methods (§18, R3517)
Lisa and Koen are twins, the same age and size; Pim is the youngest. Both are organised and efficient; neither is
the clown. Lisa is empirical (she tries it, counts, keeps records, trusts what worked last time); Koen reasons from
first principles (how the world works, therefore what to do) and runs careful experiments. The fun is the same
problem solved both ways, often the same answer by different roads, written as "Lisa's way: ..." and "Koen's way: ..."
(14 posts so far: 18, 24 Sep, 6 Oct, 17 Nov, 6, 11 Jan, 26 Feb, 17 Mar, 24 May, 25 Jun, 4 Jul, 14 Aug, 6, 20 Nov).
Pim brings the chaos; a smaller cub or a tumble in a photo is Pim. A test fails on any sentence that names Koen and
calls him small, smaller, a clown, or has him fall over or tumble.

## People (all invented; first names only, except Maren)
- **Dr. Maren Holt**: polar bear ecologist at the (invented) Northwater Institute; winter and spring at the
  institute's small field station in Upernavik, West Greenland; summer and autumn in Pond Inlet. Careful, dry
  humour, notices small things, worries about the ice. Drinks too much coffee.
- **Aqqaluk**: hunter and guide in Upernavik, in his sixties, keeps a dog team. Knows bears better than any
  collar; his knowledge is knowledge (reading snow, wind, ice, seal behaviour), never decoration.
- **Naja**: Aqqaluk's granddaughter, eight, the namer. On 2026-12-07 she names BB-117 **Aputsiaq** ("snowflake")
  and the yearlings Lisa and Koen; on 2026-12-13 Sam ("because he goes zoom"); on 2027-04-13 Pim. On 2027-03-30
  she brings Maren a drawing of the whole family.
- **Tagak**: hunter and guide in Pond Inlet, owns the boat; from July.
- **Ida**: sea-ice analyst in Copenhagen, on the phone, sends the weekly ice charts.
- **Pipaluk**: doctoral student from Nuuk, arrives in early March; works on diet from hair and fat (stable isotopes,
  fatty acids).
- **Jens**: helicopter pilot for the spring capture, arrives around 20 March.
- **Bjarne**: the field station's cook in the spring season.
- Hunters from Clyde River (Kangiqtugaapik) on Baffin Island: unnamed, reported through Aqqaluk.

## The bear
- **BB-117**: adult female of the Baffin Bay subpopulation, about 11 (first caught in 2018 as a subadult; age from a
  vestigial premolar). GPS collar fitted April 2025 (only adult females are collared: a male's neck is wider than
  his head). Fixes every 4 hours, stored and sent through the Argos satellites, so fixes arrive in batches, hours
  late. A timed drop-off releases a collar at the end of its life.
- Denned inland of Clyde River in autumn 2025; **two cubs born around New Year 2026**; left the den in March 2026;
  summer 2026 on land on Baffin Island; walked out on the new fast ice off Clyde River in late November 2026.
- The **two yearlings** are not collared; known only by sightings. They still nurse sometimes. On 7 Dec 2026 Naja
  names them **Lisa** (a female) and **Koen** (a male), twins of the same age and size since §18: the owner's choice of names
  (2026-12-02), the one exception to invented names. Since §17 (2026-12-06) **Koen is the professor**, never smaller, never clumsy (§18). His wind games are experiments (stand tall and you become a sail; the wind is slower
  near the ground; feathers follow the gully; a control day with no wind); his theories are true and the fun is in
  the landing (right about thin ice, then he stands up to bow: crack). The post's one fact often comes from him in
  kid words. Lisa asks "Report, Professor?", Pim brings him things to study (and eats them), Sam rushes off before
  he finishes, the eagle is unimpressed, Mum is quietly proud. Curious, never smug. Retold so far (R3515): his posts
  on 6, 7, 9, 13, 18, 25, 28 to 30 Sep, 1, 4, 19 Oct, 5, 16, 26 Nov, 15, 22 Dec, 4, 13, 15 Jan, 7, 23 Feb, 3, 17 Mar,
  12 Apr, 3, 19, 22 May, 4, 13, 25 Jun, 4, 11 Jul, 10, 14, 27 Aug, 3, 21 Oct, 2, 6, 20 Nov. The tally "Koen vs. wind" runs from 0–0 on 7 Dec to 2–33 on 30 Nov). Lisa leads and explores and
  rises in rank one rung at a time (§22, the owner, 2026-12-07: "Lisa heeft wel rangen doorlopen"; this replaces
  §20's jump): Cadet 6 Sep, Soldaat 27 Sep (Sam is just too late), Korporaal 2 Oct (Koen measures the salute),
  Sergeant 24 Oct (Pim's kelp medal), Luitenant Thu 5 Nov (the eagle inspects as "het hoofdkantoor"), Kapitein 24 Nov
  (Mama says yes in her sleep), **Majoor on 7 Dec** (the biggest ceremony: everyone there, Sam on time for once; the
  eagle inspects again on Thursday 10 Dec), Luitenant-kolonel 23 Feb, Kolonel 9 Jun, Generaal 30 Nov (the year's end).
  Each promotion post has her evidence list ("Bewijs: ...") and the paperwork grows: one form, two, a pile, in
  triplicate, a dossier as thick as Pim, the thickest dossier ever. Never a joke about skipping ranks.
  Between ranks she wins medals, not promotions (Ribbon of the Lead 28 Mar, the Golden Seal 19 Apr); no post after
  a promotion gives her a lower rank, none before it puts the higher rank before her name ("Kolonel" as the address
  of a Luitenant-kolonel is right), and each promotion is one rung up `LISA_RANKS` (`lowerRanks`, `higherRanks`,
  `ladderSteps` in tools/storybook.js, held by test/data.test.js). Posts with a
  joke for every age (a sound word, the twins, a grown-up wink) are listed in `FOR_EVERYBODY`. The rank rides on the day's life event (`"rank"` in tools/events.json); the page shows it as
  a badge beside her name in the timeline.
- **The family's adventure** (the owner, 2026-12-02, project file §11 and §12): the family are the heroes; something
  happens every day, play every few days, cliffhangers and payoffs, plain words a 10-year-old can follow. Every entry
  opens with one line `Previously: <one sentence>` (kept apart from the text by build-track, shown above it). The
  seven chapters are in `tools/chapters.json`; since §16 (2026-12-06) their names are upbeat (Camping on the Coast
  from 2 Sep, Sleepover on the Ice 1 Dec, The Big Walk to Greenland 19 Feb, The Seal Buffet 15 Mar, Splash Season
  7 May, Summer Camp on the Beach 27 Jul, Hello Again, Ice! 17 Nov). §16 also asks: "Mum" in titles and text (her
  name Aputsiaq only where Naja names her or a child asks), each animal a character readers know from home (Lisa the
  little boss, Koen the professor since §17, Pim the dreamer, Sam the go-getter, tired funny Mum, the judging
  eagle), a joke for kids with a wink for grown-ups, storms and hunger told cosy or brave. The whole year, September
  2026 to November 2027, is retold in this voice, captions too (R3514 to March, R3516 April to November; 5 Jun,
  19 Sep and 14 Oct 2027 were already). Every title is used once in the year (a test holds it). The polar-night
  photos of 30 Nov, 1, 2, 21 and 31 Dec were redone cosy and starry (R3514); 14 Dec (lamp-lit desk) and 24 Dec
  (Christmas stars in the windows) were judged warm enough and kept (R3516). Lessons are never stated: no "lesson", no
  moral, no margin note that spells one out; the story shows it (check-diary and the tests fail on the words).
- **Sam**: a young lone male, about three and a half, yellow ear tag in his left ear (tagged as a cub in 2024).
  Always first, always in a hurry, and he succeeds, but each time he could have done more by waiting or working with
  others. Turns up every week or two; on 2027-09-13 he waits forty minutes for the first time; on 2027-11-21 he hunts
  beside the family and both get a seal.
- **Pim**: an adopted cub of the year (born about January 2027 on the Greenland coast). His tracks alone on 5 Apr
  (where his mother is, nobody knows; never told), with the family on 12 Apr, named 13 Apr. Lisa looks after him
  ("Lisa has been given a recruit"). He thinks he is grown and explores everything; his hikes (late May, June,
  17 Aug) always end in a warm return. After 12 Apr every sighting is of all four.
- **The Thursday eagle**: a white-tailed eagle far north for its kind, in the distance on Thursdays (sometimes
  "late", a Friday); comes close once, on 16 Sep, when Pim stalks it. Never interferes.
- Side characters with small arcs: the fox who follows for scraps, the raven thief, the seal who always escapes.
- **Margin notes**: a one-line paragraph starting with `> ` (at most 70 characters) is Maren's pencil note on the
  paragraph above it; build-track keeps it apart from the text (`notes`), and the page writes it in a second colour.
  About one entry in four. A photo's notes (`notes` with x, y in tools/photos.json) are drawn over it by the page.

## The year (part 1 is written: Dec 2026 to Mar 2027)
- Dec: along the fast-ice edge off Clyde River, then out on the pack; polar night (the sun left Upernavik in mid-
  November; at noon a blue twilight). Clyde River hunters see the tracks of a female and two yearlings (Dec 3).
  Christmas with Aqqaluk's family; New Year's fireworks over the harbour.
- Jan: the pack in west-central Baffin Bay; still-hunting at breathing holes; storms; the sun's rim returns over
  the sea at Upernavik around 30 January (seen on the 31st after a gale).
- Feb: Ida's charts: the bay frozen across; on 19 Feb she turns east, the crossing towards Greenland; survey flight
  on 23 Feb sees her with both yearlings.
- Mar: the Greenland side, towards the Upernavik coast; ringed seal pups in snow lairs from mid-March (the best
  eating of the year); Pipaluk arrives; the helicopter capture on 24 March (collar replaced, measurements, hair,
  fat biopsy, premolar not needed again; the yearlings measured and ear-tagged); 28 March by dog sledge with
  Aqqaluk to her tracks and a dug-out lair; 30 March Naja names her.
- Apr to Jul (part 2, written in the time-stamped field-notes voice of the project file §9; the writers' brief is
  bus/requests/R3499/writers-brief.md): fast ice west of Upernavik, north to Kullorsuaq; seal pups; 12 Apr all three
  seen from the sledge at a lair; 19 Apr the bigger yearling digs at a lair alone (first seen hunting alone); 29 Apr
  into Melville Bay. 7 May a large male's tracks behind them; 9 to 10 May she runs about 100 km; 21 May (Jens's
  helicopter) the smaller yearling limps, left foreleg; Pipaluk and Bjarne leave 30 May. 9 Jun survey plane: both
  yearlings on a floe, the limp healed; she drifts and walks west with the ice; 21 Jun National Day; Maren flies
  out 29 Jun, Pond Inlet from 1 Jul (a rented room; **Tagak**, hunter and guide, owns the boat). 8 Jul three bears on
  one floe; 25 Jul the swim, fixes missing 12 hours, ashore near Buchan Gulf; 27 Jul all three seen ashore from
  Tagak's boat; the fast on land begins. Capture numbers (24 Mar): 192 cm, about 190 kg, fat score 3; yearlings
  about 85 kg each (twins). Naja's drawing of Aputsiaq hangs in the Pond Inlet room.
- Photos: tools/photos.json lists each picture's caption and prompt; the images are made with autodev's designer
  and converted with tools/convert-photos.py into public/photos/<date>-<n>.webp, then tools/key-photos.js renames
  each to <date>-<n>-<key>.webp (a hash of the file). Only the day's entry names the file, which keeps a later
  day's photo hidden; the Worker does not gate photos by date, because the deploy checks that every new file in
  public/ answers 200. Dec to Mar have none yet.
- Tools for the next writer: `node tools/skeleton.js <yyyy-mm>` prints the month's facts; `node tools/check-diary.js
  <yyyy-mm>` checks the words and the format. Land days: a waypoint with `"land": true` keeps her ashore, and the
  place reads "land, ...".
- Aug to Nov (part 3, written; brief: bus/requests/R3500/writers-brief.md): ashore from Buchan Gulf past Scott Inlet
  to near Clyde River; Maren in Pond Inlet to 13 Oct, Clyde River to 21 Nov, Upernavik from 23 Nov. 12 Aug all three
  on a day bed; 14 Sep (boat trip with Tagak) Koen thin and lagging, Lisa waits for him; 2 Oct tracks of three; 3 to
  14 Oct no sighting at all (the worry, the odds counted); 15 Oct (helicopter from Clyde River) all three, Koen thin
  but walking, Lisa in front; after that two sets of tracks are three bears (Koen walks in his mother's prints);
  17 Nov out on the new ice after 115 days ashore; 19 Nov her first seal since July, both yearlings at the kill;
  30 Nov day 365, 26 km from the first fix, Clyde River hunters report tracks of three. Both survive the year (the
  owner, 2026-12-02). She does not den (young with her); Lisa and Koen should leave her in spring 2028.

## Facts to keep right
- Ringed seals keep breathing holes open with their fore-claws all winter; pups born in snow lairs on the fast ice
  from mid-March into April. Bearded seals are larger, in the pack ice, and sing in spring.
- Polar bears still-hunt at breathing holes, smell lairs through the snow and break in from above.
- Baffin Bay polar bears are shared by Nunavut (Canada) and Greenland and co-managed; the last joint survey
  (2011–2013) estimated about 2,800 bears. Body condition has declined as the ice-free season has grown longer.
  Globally the species is listed as Vulnerable (IUCN).
- Upernavik: about a thousand people on a small island at 72.8° N; polar night from mid-November to the end of
  January; the sun's return is celebrated.
- Capture: darted from a helicopter (tiletamine–zolazepam), down for about an hour; length, girth, mass from girth,
  fat score 1 to 5, hair, blood, fat biopsy; the team leaves when she lifts her head and watches from a distance.

## §19 A funny children's book (the owner, 2026-12-06)
- Each post is one adventure: a problem or wish, a plan (Lisa's way, Koen's way), something funny, a happy end with a
  twist. The bears talk in short lines; Tilly tells it; humans are cameos (named once at most), never the explainer.
- Read-aloud rhythm: short sentences, repetition ("Lisa counted. Koen calculated. Pim jumped."), sound words.
- Two to four paragraphs, 40 to 90 words; a mini-arc over two or three days now and then, picked up by "Previously".
- Retold so far: September 2026 to January 2027 (tools/storybook.js, STORYBOOK_MONTHS). Retell a month, add it there,
  run `node tools/merge-paras.js <month>` and `node tools/check-diary.js <month>`, then `node tools/build-track.js`.
- Titles pinned by tests stay (2 December: "Who bit Mum's ear in the night?").

## Lisa and Koen are the heroes (§23, 2026-12-07)
- When something goes wrong (Pim wanders off, a seal escapes, Sam rushes in, a big male, the current), Lisa's records
  (she counts, remembers, leads) and Koen's reasoning (he thinks it out, calculates, invents) solve it, with effort:
  a second try, practice, together. Mama follows her twins, Sam and Pim are the cast; never luck, never a grown-up.
- The seal arc: 28 Nov Lisa notes why the seal dives, 29 Nov Koen invents "nose in the fur" against sneezing,
  9 Dec the twins pick the hole, 20 Dec rota plus physics wins the sit-still contest. Pim's hikes end with the twins
  finding him (29 Oct by the tide line, 18 to 20 Aug 2027 at the kelp beach).
- 2027 (R3525): 8 Jan the twins teach Pim to lie still (sound carries in water); 15 Feb they face the fox down
  together; 11 Apr and 7 to 9 May the twins read the big male's scent and tracks and lead the escape over hard ice,
  stepping in Mama's prints; 5 Jun Lisa's count and Koen's nose prove he has gone home; 2 Jun they time the seals'
  naps for Mama; 25 to 26 Jul they swim their own route to the beach on Lisa's map, round the cliff, and land on 27 Jul;
  6 to 7 Aug they smell Sam coming and lead the family over the hill; 27 Sep they map where the ice comes first.
- Mama still catches the seals (yearlings do not hunt alone in winter); the twins choose, count and plan.
- tools/storybook.js `HEROES` lists the posts that show it; test/data.test.js holds them to both twins, Lisa's talent,
  Koen's talent, effort and a good ending, and bans luck as a solver all year (`LUCK`).

## Albums: real adventures (§24, 2026-12-08)
The owner: "maak het echtere verhalen, zoals asterix en obelix, echte avonturen." Inspiration only: no name, place, catchphrase or look of any existing comic (the checker's list is `COMIC_NAMES` in tools/storybook.js; the data test runs it over every post, the pages and the albums; only this file quotes the owner).
- **The year is forty albums** (tools/albums.json), each 7 to 14 days, each with its own title. Every day knows its album, its page in it and the album's length; the front page's newest card shows "Dag 3 van 13 van dit avontuur" as a row of beads.
- **An album's shape**: the stakes (often brought by Roddelraaf), a goal, a journey on the map, an obstacle per page or two, Lisa's records plus Koen's reasoning as the plan, a twist, the climax, and on its last page a **feast on the ice** (a seal under the stars; scraps for the Sluipstaartjes, a bite even for the rivals). Each page ends on a small cliffhanger or a laugh; from the second page an "Eerder:" line says in one sentence where the album stands. A page may run to about 150 words.
- **Our own recurring cast** (`ALBUM_CAST`): **de Pochpoten**, a boastful rival bear clan from up the coast (Moeder Pochpoot and two huge sons; "Wij lopen hier omdat wij dat willen"); **de Sluipstaartjes**, a gang of three sly Arctic foxes after scraps; **Snorrebaas**, a grumpy walrus who rules a narrow beach and snores on a fixed rhythm; **Roddelraaf**, the gossiping raven who knows everything and says it twice; **Draaitand**, a narwhal who knows the sea routes (from the summer albums). Comic, never evil, beaten by wit and effort, never harmed.
- **Crew gags**: Sam charges in first (and does get out again), Pim finds the clue by accident and wanders off, Mama naps and approves in her sleep, the Thursday eagle sees everything from above ("het hoofdkantoor").
- **Told so far**: album 8, *Lisa en Koen en het eerste ijs* (18 to 29 November 2026): Roddelraaf brings the news that the Pochpoten will claim the first ice and every seal hole; Sam proves the ice by the village too thin; Lisa's records and Koen's sum (sheltered water and a stream freeze first) point to a quiet fjord behind the cape; the family sneaks past Snorrebaas; Lisa becomes Kapitein; the Pochpoten are there first, but Koen reads the ice colours (black is thin, white is thick) and Lisa leads the white road out; the twins pick the small hole with fresh frost; the sneeze is solved with noses in fur; feast under the northern lights. Album 9, *Het geheim van de zeehondengaten* (30 November to 12 December 2026): Roddelraaf says the Pochpoten know the secret of the seal holes ("wie het geheim kent, eet de hele winter"); out on the new ice most holes are frozen shut; the Pochpoten's huge tracks (3 Dec, Thursday eagle) lead to them stamping at a hole, and Koen's nose says it is empty; in the storm Koen reasons that one seal keeps many holes; Lisa counts eleven, then becomes Majoor (7 Dec); the Sluipstaartjes lead Pim's watch to hole seven, where Koen reads fresh claw scratches (seals keep their holes open with the claws of their fore-flippers); first seal there (9 Dec), then the Pochpoten sit on three holes in a "vergadering" while the eagle inspects; Koen sees that their stamping (sound carries far under water) drives the seals to Lisa's quiet holes behind the ridge; Sam charges a Pochpoten hole, the rest of the seals flee to hole ten, and on the second try the family has its feast under the stars, a bite for the rivals too. Albums 10 to 17 (R3528): *De grote stilzitwedstrijd* (13 to 25 Dec): Roddelraaf brings the Pochpoten's challenge (whoever sits stillest wins the Stille Baai for the winter); the family trains on the way (ice road, aurora, huddling against Mama, the fox spies, the sneeze, the wiggles); Lisa's roster and Koen's nose-in-fur win the contest on 20 Dec; the Pochpoten want a rematch on the longest night, Koen smells the storm, the family lies down and the rivals give up; the eagle flies low over Lisa on Christmas Eve, and the feast is on Christmas Day. *Feest onder het noorderlicht* (26 Dec to 6 Jan): the Pochpoten's aurora feast on the Glinsterrug is "alleen voor grote beren"; the three-against-Mama training, Sam runs the wrong way, Koen turns them round by the Pole Star, the twins turn one, the rivals want a seal as entry, the storm blows them off the ridge, Lisa's record (lairs lie in deep drifts by ridges) plus Koen's lee-side reasoning find the seal for the feast. *Volg die neus!* (7 to 18 Jan): the Zeehondenstad; the foxes whisper "volg de rook"; Koen reads sea smoke as open water; snow hides it, the wind's ribs lead back; the Pochpoten fall through the dark new ice (unhurt, dripping) and the family feasts at the white edge. *Wachten op de zon* (19 to 31 Jan): whoever sees the sun first is "de baas van de lente"; the Pochpoten hold the Hoge IJsberg; Pim finds it; Sam learns that waiting works; the storm blows the rivals down and builds a snow stair; from the top the twins see the sun first (higher up you see further over the edge). *De broodjesservice van de raaf* (1 to 11 Feb): Roddelraaf sells the secret of the food for blubber, the Pochpoten pay, the twins work it out (thumping heard from the west, a storm opens a lead) and feast at its quiet end; Roddelraaf gets a free bite, once. *Het vosje dat te dapper werd* (12 to 18 Feb): the smallest Sluipstaartje loses its fear, follows the Pochpoten, gets lost in the fog; the twins bring it back by smell and counted steps; it now keeps a safe distance. *De grote oversteek naar Groenland* (19 to 28 Feb): a race with the Pochpoten for the spring lairs; Luitenant-kolonel under the survey plane; Sam swims the lead, the rivals hold a meeting at its edge, the family goes round dry. *Formatie! Weg van het grote mannetje* (1 to 10 Mar): Roddelraaf warns of a big male; the formation with Pim in the middle; the eagle circling and the fox looking back are the clues; the twins keep the family downwind all night. Albums 18 to 20 (R3529): *Het zeehondenbuffet* (11 to 20 Mar): the seal-lair buffet behind the Kreukelmuur; the Pochpoten circle in fog and stamp every drift; Lisa's map of where nobody stamped plus Koen's deep-drift reasoning; flat light, the twins lead everyone to three warm drifts, feast. *De helikopter en de halsband* (21 to 31 Mar): Roddelraaf's helicopter scare empties the Blauwe Rug; the check; the bite on the collar is the smallest Sluipstaartje's (Pim cleared); feast at hole four. *Wat zit er op de wind?* (1 to 11 Apr): clues (shells, socks, tusks) name Snorrebaas; Sam and the Pochpoten run into him; the twins smell the big male beneath and lead everyone south; feast on the way. Albums 21 and 22 (R3530): *Lisa's eerste zeehond* (12 to 21 Apr): Roddelraaf brings the Pochpoten's boast that no yearling catches its own seal, the Sneeuwholenvlakte as the prize; Lisa counts Mama's way (upwind, three sniffs, both forepaws), Koen reasons why (scent blows downwind, stamping warns the seals); the Pochpoten sons stamp their lairs empty; the meal of 12 Apr is the 11 Apr feast's leftovers, so Mama's April seals are 2, 7, 11, 16, 21 and 27 Apr; Lisa's own on 19 Apr; the tag game outruns the rivals; feast with the singing bearded seal, Sam galloping in. *Het ijs lacht een scheur* (22 Apr to 3 May): Sam takes Lisa's pup; Roddelraaf warns the spring crack will cut off the Melvillebaai; Lisa's route along the fast ice, Koen's reason it holds; the Pochpoten take the loose ice and must swim; Snorrebaas sleeps on the ice bridge, Sam bounces off him, the twins cross between two snores (second try); the Sluipstaartjes show the quiet drifts; Koen smells the lair downwind, feast in the bay. Albums 23 to 25 (R3531): *Heel grote voetstappen* (4 to 15 May): Roddelraaf warns of a giant male; the family practises belly slides, Lisa keeps lookout on the Mamaberg (Thursday eagle 6 May); the giant's tracks over theirs (7 May), the twins slip away on hard ice upwind; the Pochpoten flee loudly and draw him off while Sam sits still on a ridge; the long march west in Mama's steps; Roddelraaf: the giant has gone north after a female without cubs; a week without seals, the gulls standing at a crack show the twins where seals breathe; seal on 14 May, feast at the gulls' crack on 15 May. *De kaart van het vosje* (16 to 27 May): Roddelraaf's rumour of the Sluipstaartjes' secret map to the Noordvlakte before the ice breaks; Lisa draws her own map; Koen sprains a paw (21 May) and the march slows; Koen's nose smells seals in the north; the Pochpoten stuck on the ridge; Pim meets Draaitand behind his iceberg; Draaitand: grey ice is rotten, white holds; Sam swims the rotten ice, the family goes round dry, feast on the Noordvlakte; the foxes' map "heet Mama". *Vlotten in zicht!* (28 May to 8 June): Roddelraaf says the bay breaks into floes, Lisa's rule one: nobody on a floe; Pim drifts off on one (31 May), the twins work out where it will touch the edge and Draaitand nudges it home; Snorrebaas and the Pochpoten drift past on floes; Lisa counts the floes (three, then nine) and Koen reads the wind, the family walks out of the breaking bay to whole ice (5 June); the swim through the big meltpool, Koen pushes the Pochpoten's floe ashore; feast in the rain (8 June) at the hole Lisa noted. Albums 26 to 29 (R3532): *Kolonel Lisa houdt de schots* (9 to 20 June): Lisa, Kolonel on 9 June, means to hold the best floe of the bay; Sam leaps onto the wrong floe; Roddelraaf brings word that the Pochpoten will take it; the wind drives the floe west with the rivals alongside; in fog Lisa's nose finds the holes and the Pochpoten bump into ice blocks; Draaitand: the west side drifts first to the seals; Mama's stealthy swim misses the seal, Lisa notes hole seven; the Pochpoten come floe by floe and stop at the gaps Koen read; the floe splits (17/18 June) and the twins choose the west half by Lisa's holes and Draaitand's drift, the rivals cheer for "the biggest"; plate-ice practice; Pim keeps quiet at hole seven and the feast is on the Kolonelschots (20 June). *De langste dag* (21 June to 2 July): Roddelraaf says the Grote Schots in the middle of the bay melts last and Snorrebaas calls it his; the current south ("rolband"), Pim's trip to the next floe brings Draaitand's tip (follow the gulls); Sam bolts his seal and swims the wrong way (24 June, Thursday eagle); the Pochpoten let the north wind carry them south; walking up the escalator; Koen: small floes go with the wind, thick ones with the current; on the Grote Schots Snorrebaas wants them off, Lisa measures room for four bears and a walrus, Koen reasons they eat different food, Snorrebaas keeps the wet side; the eagle circles where a seal comes up (1 July); Pim's ambush becomes the plan, feast on the Grote Schots (2 July). *Daar gaat het ijs!* (3 to 14 July): the Grote Schots cracks, Snorrebaas drifts off on his half; melt ponds grow, so the family must leave in time; Roddelraaf: the Pochpoten know a secret beach; the free ferry west; the gulls, the north-west wind and Draaitand (10 July) all point to the great fjord; the wind turns back for a day; Lisa (last year's beach) and Koen (where the wind takes the last ice) agree; the seal winks and escapes, Lisa's hole and Koen's wind get the second one, feast on the last floe (14 July, "zijn neef"). *De grote zwemtocht* (15 to 27 July): floe to floe to the fjord beach while the Pochpoten boast and drift off on a detour; Sam swims it all at once (16 July); Draaitand: swim slant along the cliffs with the current; Lisa's swimming timetable for Pim, plan B Mama's back; the eagle a day late (23 July); the slant swim on Lisa's map and Koen's sum (24 to 26 July); all four ashore on 27 July, Snorrebaas gets the wet side of the beach, and the feast is a landing feast without snacks (on land the bears fast; the album test lets a summer album close its feast ashore, from late July to the freeze-up). Albums 30 to 32 (R3533; on land, so every feast is a celebration without much food, never a hunt): *Zomerkamp op het strand* (28 July to 8 Aug): Roddelraaf says the Pochpoten seek the Koele Dal, the valley with snow until autumn; Lisa's list (snow, shade, wind, water, and after Pim's lemming two exits), walk slowly to save fat; Sam runs up the wrong hill; from the hill Koen reasons snow lasts on the shady north side; the Pochpoten pick the sunny valley and complain of the heat; the Thursday eagle lands on the snow; the twins smell Sam and slip over the hill into the valley; the Pochpoten claim it too, lie on the sunny edge where the dark gravel warms and sink into slush; camp feast without snacks, Pim's kelp garland on Lisa (8 Aug). *Pim de ontdekkingsreiziger* (9 to 21 Aug): the Sluipstaartjes tell Pim of the treasure of the Verenstrand; Pim trains (stance, provisions); Roddelraaf: the Pochpoten want the treasure for a crown; Koen thin (13 Aug), the storm; after it the gulls all fly east and Pim follows them (17 Aug); the twins track him (Lisa's tracks, Koen's gulls-east sum) while the Pochpoten run the wrong way; the foxes admit they made it up; Lisa's list (kelp) plus Koen's reasoning (most kelp and gulls after a storm) find him at the big rock (20 Aug) with a gull feather, "the treasure"; welcome-home feast of a few crowberries, Pim gives the Pochpoten a feather for their crown (21 Aug). *Een naam voor elke wind* (22 Aug to 2 Sep): Roddelraaf: the Pochpoten say the ice comes first at their cape; Koen names the winds, the north wind smells of ice; Sam's belly-flop; Lisa's record: last year the first ice came in a quiet fjord; Draaitand, leaving the fjord before the ice, says it starts at the head where the river comes in, Koen: fresh water freezes sooner; the Pole Star points the way; the long walk (1 Sep) to the head of the fjord; rest feast on the story's first birthday (2 Sep, Thursday eagle). Later albums keep this: the family knows the ice comes first at the head of the fjord, the Pochpoten wait at their cape. Albums 33 to 35 (R3534, on land): *Sam leert wachten* (3 to 14 Sep): Roddelraaf says there is already ice at the Pochpoten's cape (Lisa's record and Koen's warm-sea reasoning say no); Sam arrives (6 Sep) to race there and the twins train him to wait (the storm, the slide queue on Lisa's roster); the Sluipstaartjes repeat the rumour for the Pochpoten; Sam runs off west (11 Sep), the family follows his tracks the long day (12 Sep) to Snorrebaas asleep across the only path; Lisa counted three snores before he turns, Koen four counts of free path, and Sam waits for the whole line and crosses last (13 Sep); the cape has open water, the rumour was a trick; wait-feast of three crowberries, Sam stays the evening (14 Sep). *De lucht geeft een voorstelling* (15 to 26 Sep): Roddelraaf says the sky gives a show and the Pochpoten claim the front row on the Hoge Rug; Koen thin, so no climbing; Lisa's record (aurora seen from everywhere) and Koen's reasoning (it is far higher than any ridge, the front row is wherever there is no cloud); the family rests low in the lee hollow Koen picks for the storm (19 Sep), the Pochpoten sit in cloud and come down dripping; Koen climbs again (21 Sep); the show from the low hollow (22 Sep); aurora feast with the Pochpoten invited down and Pim's granite pebble for Koen (26 Sep). *De kaart van de tweeling* (27 Sep to 8 Oct): Roddelraaf says the Pochpoten have a secret map of where the sea throws food ashore; Lisa remembers every bay, Koen reasons what floats goes to the end of the bay the wind blows into; the Pochpoten's map has one bay; the Sluipstaartjes follow the tracks for the map; the north storm, the waiting, the night march (5 Oct) to the last bay; a seal washed ashore where Koen said (6 Oct, an honest find, not a hunt); the quiet days out of sight (7 Oct); beach feast with a plate for each Pochpoot (8 Oct). Albums 36 to 40 (R3535): *Een, twee, drie... vier!* (9 to 20 Oct, on land): Sam rushes to be first, so Pim wants to be first too, at the ice at the head of the fjord; Lisa's bedtime count ("Mama een, ik twee, Professor drie", Pim shouts "vier"); Pim gone south alone (11 Oct), Lisa knows his stop-at-every-stone tracks; the Sluipstaartjes trample the trail and Koen reasons downhill to the fjord; moonlit snow; Snorrebaas was stood on as "a nice stone"; the Thursday eagle circles over Pim at the Pochpoten's cape, where he stands at the end of their proud row as their recruit (14 Oct); Koen: still cold air carries sound, so Lisa counts aloud across the cape and Pim answers "vier" and runs back under Mama's chin as the helicopter comes over (15 Oct); the Pochpoten say he may visit; Koen strong enough; the family walks to the fjord together, first grease ice, Pim the first to fall through it, feast of four (20 Oct). *De professor stoeit* (21 Oct to 1 Nov, on land): Roddelraaf brings the Pochpoten's wrestling contest for the best place at the head of the fjord; Koen thin, the champion is the biggest Pochpoot; Lisa trains with a year of wrestling data, Koen with physics (low does not fall); the Sluipstaartjes spy and take bets; Sam enters, sinks in slush and sits (25 Oct); Koen sends Pim flying five times; Snorrebaas referees; Koen loses round one, Lisa sees the champion always push left first, Koen steps aside (he ploughs into a snowbank) and stays low (31 Oct); Koen shares the prize, the fjord is big enough, feast in a heap (1 Nov). *Er komt ijs!* (2 to 10 Nov, on land): Roddelraaf says the ice comes first at the village cape and the first on the ice eats first; Lisa's frost-night calendar, Koen: cold and calm grows ice fastest; the family leaves the crowd for the still, fresh fjord water; Draaitand swims out before the fjord closes (6 Nov); Pim hears the first fjord ice sing; the north storm breaks the cape's ice but the sheltered fjord's holds (9 Nov); the fjord grey from shore to shore, belly-slide feast for everybody (10 Nov). *Hallo ijs, daar zijn we weer!* (11 to 19 Nov): Mama thin, the new ice grey; Lisa taps it each morning (krak); Sam walks wide and low on thin ice and gets a small seal; Roddelraaf's false word that it holds; a Pochpoot falls through the grey (unhurt, a cold bath) and Lisa points him to the white (15 Nov); krak turns to tok (16 Nov); out on the ice (17 Nov); Lisa finds the hole by its frost, Koen picks the downwind side; Mama's first seal since July, feast on the ice (19 Nov). *Een jaar eindigt met een Generaal* (20 to 30 Nov): Lisa's general's exam, part two: lead the family back to the hole where the year began; Sam waits (21 Nov); Koen: last year's ice melted, the landmarks are gone; Snorrebaas drifts on the pack (everything drifts); Lisa's map that does not melt is a mountain with two ears, Koen's Pole Star says how far north; the Pochpoten sit on a ridge that drifted; the hole found (29 Nov); anniversary feast, Generaal Lisa, the Pochpoten invited (30 Nov). The other albums still carry the posts of §15 to §23 under their album titles and are retold one by one.
