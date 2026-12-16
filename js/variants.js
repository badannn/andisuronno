// =====================================================================
//  The bottles in the collection, in the order you slide through them.
//  To add a special edition: give it its own 3D model in assets/ and
//  change one of the entries below. The AFG edition takes the 2nd place
//  (still an Originale copy); DOOMSDAY LOADED is the 3rd (its own look,
//  but still the Originale bottle until its 3D model is ready).
//
//   name   : big name under the bottle
//   sub    : small line under the name
//   model  : the .glb 3D file
//   buy    : where "Order" goes
//   info   : the paragraphs on the Info card
//   theme  : the background and colours while this bottle is in the middle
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

export const VARIANTS = [
  { ...ORIGINALE },
  { ...ORIGINALE },   // placeholder: AFG edition goes here
  {
    ...ORIGINALE,     // still the Originale bottle until the DOOMSDAY LOADED 3D model exists
    name: 'Doomsday Loaded',
    sub: 'Special edition · Limited time only',
    title: 'Andișuronno Doomsday Loaded',
    theme: THEMES.doom,
    info: [
      'A special edition for the end of the world. The same Andișuronno, loaded for doomsday.',
      'Limited time only. When it’s gone, it’s gone, and so is everything else.'
    ]
  }
];
