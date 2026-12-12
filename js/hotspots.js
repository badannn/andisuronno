// Every change from the original Disaronno bottle.
// p = where the dot sits on the bottle (bottle units: the label centre is at y 3.11, the front face at z ≈ 0.95)
// n = which way that spot faces (front = [0,0,1], back = [0,0,-1])
// Edit the title / text freely. Keep the quotes and commas.

export const HOTSPOTS = [
  {
    id: 'badan',
    title: 'Product of Badan',
    text: 'The original says “Product of Italy”. This one is a product of Badan, the one who dreamed up, designed and made this bottle just for Andișu.',
    p: [0, 4.83, 0.93], n: [0, 0, 1]
  },
  {
    id: 'romanian',
    title: 'The world’s favourite Romanian liqueur',
    text: 'Disaronno settles for being the world’s favourite Italian liqueur. Romanian taste buds are far more refined: they have tried everything, and they accept only this one.',
    p: [0.55, 4.45, 0.93], n: [0, 0, 1]
  },
  {
    id: 'crest',
    title: 'The crest',
    text: 'Two crossed katanas, because that’s what Andișu wants most, the way anyone would want an Andișuronno. In the middle, his glasses, simply perfect. And the two little clouds? Those are Andișu’s farts.',
    p: [0, 4.08, 0.93], n: [0, 0, 1]
  },
  {
    id: 'name',
    title: '',                // no heading: the card already shows the logo
    label: 'The name',        // read out by screen readers only
    text: 'DISARONNO became ANDIȘURONNO, from the nickname everyone knows him by.',
    p: [-0.45, 3.37, 0.93], n: [0, 0, 1]
  },
  {
    id: 'signature',
    title: 'Signed: Andreas Ioan',
    text: '“Originale” stayed, because there is only one. Under it is the signature of the man himself.',
    p: [0.35, 2.66, 0.93], n: [0, 0, 1]
  },
  {
    id: 'taste',
    title: 'Tasting notes',
    text: 'Toasted notes wrapped in vanilla and cocoa, inspired by Andișu’s legendary taste. Same amaretto soul, better owner.',
    p: [-0.6, 2.26, 0.93], n: [0, 0, 1]
  },
  {
    id: 'since',
    title: 'Since 2009 · Brașonno',
    text: 'The original dates itself to 1525 in Saronno. Ours dates to 2009, the year Andișu was produced. And Brașonno? That’s Saronno moved to Brașov, Romania, where this liqueur comes from. Produced for Ioan · Nebelea · Andreas.',
    p: [0, 1.55, 0.93], n: [0, 0, 1]
  },
  {
    id: 'band',
    title: 'The EXEPUBLISHER seal',
    text: 'The neck band and its gold medallion carry the EXEPUBLISHER mark, the house that made this bottle possible.',
    p: [0, 6.9, 0.64], n: [0, 0, 1]
  },
  {
    id: 'cap',
    title: 'The cap',
    text: 'The same square black cap, but with ANDIȘURONNO engraved in gold on all four sides. Tap the cap on the home screen to open it.',
    p: [0, 8.14, 1.19], n: [0, 0, 1]
  },
  {
    id: 'back',
    title: 'The back label',
    text: 'Spin the bottle around. The back promises a secret formula that “only Andișu himself can create”. And the lot number, L.071209? That’s Andișu’s birthday.',
    p: [0, 3.3, -0.93], n: [0, 0, -1]
  }
];
