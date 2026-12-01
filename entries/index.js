// Every written month, in order. A new month file is added here too.
import m202612 from './2026-12.json' with { type: 'json' };
import m202701 from './2027-01.json' with { type: 'json' };
import m202702 from './2027-02.json' with { type: 'json' };
import m202703 from './2027-03.json' with { type: 'json' };

export const ENTRIES = [...m202612, ...m202701, ...m202702, ...m202703];
