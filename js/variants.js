// =====================================================================
//  The bottles in the collection, in the order you slide through them:
//  Originale, AFG Sauce, Doomsday Loaded, Andoomronno. All use the
//  Originale 3D bottle; each special edition brings its own textures
//  (assets/<edition>/, built by the scripts in print/<edition>/).
//
//   name   : big name under the bottle
//   sub    : small line under the name
//   model  : the .glb 3D file
//   buy    : where "Order" goes
//   info   : the paragraphs on the Info card
//   theme  : the background and colours while this bottle is in the middle
//   label  : (optional) its own front/back label pictures and relief/shine maps
//   cap    : (optional) its own cap and neck seal picture
//   hue    : (optional) turns every amber thing on the bottle round the colour wheel (degrees)
//   glass  : (optional) 'clear': clear glass, no amber glow
//   liquid : (optional) { type: 'sauce' } and how it flows (see makeFluid in js/vendor/andisuronno.js)
//   collab : (optional) swaps the top header for "Andișuronno × partner logo"
// =====================================================================

// A theme = the backdrop behind the bottles + the colours of the page.
//   edge  : top and bottom colour; iPhone Safari paints its bars in it, so keep the backdrop's ends exactly this
//   stops : the backdrop, top (0) to bottom (1)
//   rim   : the two coloured lights behind the bottle (left, right)
//   smoke : soft smoke drifting in the backdrop
//   css   : class put on the page (css/collection.css), '' for none
export const THEMES = {
  originale: {
    edge: '#170602',
    stops: [[0, '#170602'], [.04, '#170602'], [.28, '#4a1503'], [.42, '#6a2606'], [.535, '#94501c'], [.62, '#6a2606'], [.8, '#3c1103'], [.96, '#170602'], [1, '#170602']],
    rim: [0xffa050, 0xff8a35],
    smoke: null,
    css: ''
  },
  // the kebab shop's menu boards: deep green at the top and bottom, lime, and a bright yellow glow in the middle
  afg: {
    edge: '#0c3510',
    stops: [[0, '#0c3510'], [.04, '#0c3510'], [.22, '#2c7419'], [.37, '#76b02a'], [.48, '#cfdb2b'], [.545, '#f0e835'], [.62, '#a8cb2f'], [.8, '#337f1e'], [.96, '#0c3510'], [1, '#0c3510']],
    rim: [0xf4ff70, 0xa6ff5c],
    smoke: null,
    css: 'theme-afg'
  },
  // black at the top and bottom, a toxic green glow through the middle, green smoke
  doom: {
    edge: '#010502',
    stops: [[0, '#010502'], [.04, '#010502'], [.26, '#021206'], [.4, '#053009'], [.5, '#0b6612'], [.56, '#107a16'], [.64, '#07420c'], [.8, '#021606'], [.96, '#010502'], [1, '#010502']],
    rim: [0x46ff63, 0x2fe04c],
    smoke: '60, 230, 80',
    css: 'theme-doom'
  }
};

const ORIGINALE = {
  name: 'Originale',
  sub: 'Amaretto liqueur · Since 2009',
  title: 'Andișuronno Originale',
  model: 'assets/Andisuronno.glb',
  buy: 'index.html#buy',
  theme: THEMES.originale,
  info: [
    'The one that started it all. First produced in 2009 in the small town of Brașonno, with exactly one devoted customer ever since.',
    'Hammered from amber glass, sealed with a square black cap engraved in gold, and signed by Andreas Ioan himself. Toasted notes, vanilla, cocoa, and a taste only Andișu could have.'
  ]
};

const AFG_SAUCE = {
  ...ORIGINALE,
  name: 'AFG Sauce',
  sub: 'Garlic sauce · Limited edition',
  title: 'Andișuronno AFG Sauce',
  theme: THEMES.afg,
  // labels and cap in the kebab shop's colours (print/afg-sauce/build-afg.ps1, build-afg-back.ps1, build-afg-cap.ps1)
  label: { front: 'assets/afg-sauce/label-front.jpg', orm: 'assets/afg-sauce/label-front-orm.jpg',
           back: 'assets/afg-sauce/label-back.jpg', backOrm: 'assets/afg-sauce/label-back-orm.jpg', tint: '#ffffff' },
  cap: 'assets/afg-sauce/regalia.jpg',
  glass: 'clear',
  // a thick sauce: answers slowly and settles without sloshing (stiff, damp: how hard it is pulled level and
  // how much it is held back; kick: how much a shake moves it; calm: how quickly its ripples die down)
  liquid: { type: 'sauce', flow: { stiff: .4, damp: 2.6, kick: .35, calm: 3 } },
  collab: { text: 'AFG Kebab', alt: 'Turkish AFG Kebab', kicker: 'Limited Edition' },
  info: [
    'Turkish AFG Kebab’s garlic sauce, bottled as an Andișuronno: thick, creamy, with fresh herbs and red chilli flakes.',
    'Shake well, it is a sauce. Limited edition, while the kebab shop lasts.'
  ]
};

const DOOMSDAY = {
  ...ORIGINALE,
  name: 'Doomsday Loaded',
  sub: 'Amaretto liqueur · Limited time only',
  title: 'Andișuronno Doomsday Loaded',
  theme: THEMES.doom,
  // its own labels (print/doom-loaded/build.ps1, build-back.ps1), printed without the original's warm tint
  label: { front: 'assets/doom-loaded/label-front.jpg', orm: 'assets/doom-loaded/label-front-orm.jpg',
           back: 'assets/doom-loaded/label-back.jpg', backOrm: 'assets/doom-loaded/label-back-orm.jpg', tint: '#ffffff' },
  // its own cap and neck seal colours (print/doom-loaded/build-cap.ps1): silver instead of gold, green instead of teal
  cap: 'assets/doom-loaded/regalia.jpg',
  // every amber thing on the bottle (the liquid, the warm glows in the glass, the warm reflections) turned
  // round the colour wheel by this many degrees. 88 = Doom green
  hue: 88,
  // collab header at the top: Andișuronno × partner.
  // logo: put the partner's logo here (transparent PNG); until the file exists, the text shows instead
  collab: { logo: 'assets/collab/avengers-doomsday.png', alt: 'Avengers: Doomsday', text: 'Doomsday', kicker: 'Special Edition' },
  info: [
    'A special edition for the end of the world. The same Andișuronno, loaded for doomsday.',
    'Limited time only. When it’s gone, it’s gone, and so is everything else.'
  ]
};

export const VARIANTS = [
  { ...ORIGINALE },
  AFG_SAUCE,
  DOOMSDAY,
  {
    ...DOOMSDAY,
    name: 'Andoomronno',
    sub: 'Amaretto liqueur · Doom edition',
    title: 'Andoomronno',
    // the Doomsday bottle, its labels titled ANDOOMRONNO (build.ps1 -Andoom, build-back.ps1 -Andoom in print/doom-loaded)
    label: { front: 'assets/andoomronno/label-front.jpg', orm: 'assets/andoomronno/label-front-orm.jpg',
             back: 'assets/andoomronno/label-back.jpg', backOrm: 'assets/andoomronno/label-back-orm.jpg', tint: '#ffffff' },
    cap: 'assets/andoomronno/regalia.jpg',
    info: [
      'The world’s favourite Doomsday fan amaretto, under its own name.',
      'Forged in emerald shadow. The recipe stays locked away, known only to DOOM himself.'
    ]
  }
];
