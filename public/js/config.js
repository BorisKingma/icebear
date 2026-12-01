// WWF's own polar bear adoption page (checked in a real browser on 2026-12-01: "Adopt a Polar Bear | Symbolic
// Adoptions from WWF"). The one place this address lives.
export const WWF_ADOPT_URL = 'https://gifts.worldwildlife.org/gift-center/gifts/species-adoptions/polar-bear';

export const READ_KEY = 'icebear-read';

// Fill in every adopt link on the page.
export function wireAdopt(root = document) {
  for (const a of root.querySelectorAll('a[data-adopt]')) {
    a.href = WWF_ADOPT_URL;
    a.target = '_blank';
    a.rel = 'noopener';
  }
}
