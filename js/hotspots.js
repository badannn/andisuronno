// Every change from the original Disaronno bottle.
// p  = where the dot sits on the bottle (bottle units: the label centre is at y 3.11, the front face at z ≈ 0.95)
// n  = which way that spot faces (front = [0,0,1], back = [0,0,-1])
// hi = what glows white when the dot is open, and what the camera frames:
//        part: 'front' / 'back' label, 'band' (neck band) or 'cap'
//        r:    boxes on the label artwork, in pixels of the 1536×2048 label image [left, top, right, bottom]
//              (open assets/textures/label-front.jpg in Paint: the bottom bar shows the pixel under your mouse)
//        c, w, h: for band/cap, the centre and the width/height to fit on screen (bottle units)
// Edit the title / text freely. Keep the quotes and commas.

export const HOTSPOTS = [
  {
    id: 'badan',
    title: 'Product of Badan',
    text: 'The original says “Product of Italy”. This one is a product of Badan, the one who dreamed up, designed and made this bottle just for Andișu.',
    p: [0, 4.83, 0.93], n: [0, 0, 1],
    hi: { part: 'front', r: [[230, 25, 1310, 100]] }
  },
  {
    id: 'romanian',
    title: 'The world’s favourite Romanian liqueur',
    text: 'Disaronno settles for being the world’s favourite Italian liqueur. Romanian taste buds are far more refined: they have tried everything, and they accept only this one.',
    p: [0.55, 4.45, 0.93], n: [0, 0, 1],
    hi: { part: 'front', r: [[130, 380, 340, 680], [340, 180, 660, 330], [880, 180, 1200, 330], [1200, 380, 1410, 680]] }
  },
  {
    id: 'crest',
    title: 'The crest',
    text: 'Two crossed katanas, because that’s what Andișu wants most, the way anyone would want an Andișuronno. In the middle, his glasses, simply perfect. And the two little clouds? Those are Andișu’s farts.',
    p: [0, 4.08, 0.93], n: [0, 0, 1],
    hi: { part: 'front', r: [[470, 320, 1070, 680]] }
  },
  {
    id: 'name',
    title: '',                // no heading: the card already shows the logo
    label: 'The name',        // read out by screen readers only
    text: 'DISARONNO became ANDIȘURONNO, from the nickname everyone knows him by.',
    p: [-0.45, 3.37, 0.93], n: [0, 0, 1],
    hi: { part: 'front', r: [[100, 720, 1450, 1010]] }
  },
  {
    id: 'signature',
    title: 'Signed: Andreas Ioan',
    text: '“Originale” stayed, because there is only one. Under it is the signature of the man himself.',
    p: [0.35, 2.66, 0.93], n: [0, 0, 1],
    hi: { part: 'front', r: [[330, 1060, 1210, 1150], [400, 1170, 1150, 1400]] }
  },
  {
    id: 'taste',
    title: 'Tasting notes',
    text: 'Toasted notes wrapped in vanilla and cocoa, inspired by Andișu’s legendary taste. Same amaretto soul, better owner.',
    p: [-0.6, 2.26, 0.93], n: [0, 0, 1],
    hi: { part: 'front', r: [[170, 1440, 1370, 1590]] }
  },
  {
    id: 'since',
    title: 'Since 2009 · Brașonno',
    text: 'The original dates itself to 1525 in Saronno. Ours dates to 2009, the year Andișu was produced. And Brașonno? That’s Saronno moved to Brașov, Romania, where this liqueur comes from. Produced for Ioan · Nebelea · Andreas.',
    p: [0, 1.55, 0.93], n: [0, 0, 1],
    hi: { part: 'front', r: [[170, 1730, 1370, 2045]] }
  },
  {
    id: 'band',
    title: 'The EXEPUBLISHER seal',
    text: 'The neck band and its gold medallion carry the EXEPUBLISHER mark, the house that made this bottle possible.',
    p: [0, 6.9, 0.64], n: [0, 0, 1],
    hi: { part: 'band', c: [0, 6.9, 0.63], w: 1.7, h: 0.75 }
  },
  {
    id: 'cap',
    title: 'The cap',
    text: 'The same square black cap, but with ANDIȘURONNO engraved in gold on all four sides. Drag sideways to spin it all the way round.',
    p: [0, 8.14, 1.19], n: [0, 0, 1],
    hi: { part: 'cap', c: [0, 8.14, 1.18], w: 2.6, h: 1.1 }
  },
  {
    id: 'back',
    title: 'The back label',
    text: 'Spin the bottle around. The back promises a secret formula that “only Andișu himself can create”. And the lot number, L.071209? That’s Andișu’s birthday. The QR code next to the barcode brings you right back to this page.',
    p: [0, 3.3, -0.93], n: [0, 0, -1],
    hi: { part: 'back', r: [[160, 1020, 1380, 1140], [1050, 1860, 1420, 1960], [180, 1708, 446, 1974]] }
  }
];
