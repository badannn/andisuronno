// =====================================================================
//  The bottles in the collection, in the order you slide through them.
//  To add a special edition: give it its own 3D model in assets/ and
//  change one of the entries below (the AFG and DOOMSDAY LOADED editions
//  will take the 2nd and 3rd places; for now those are Originale copies).
//
//   name   : big name under the bottle
//   sub    : small line under the name
//   model  : the .glb 3D file
//   buy    : where "Order" goes
//   info   : the paragraphs on the Info card
// =====================================================================
const ORIGINALE = {
  name: 'Originale',
  sub: 'Amaretto liqueur · Since 2009',
  title: 'Andișuronno Originale',
  model: 'assets/Andisuronno.glb',
  buy: 'index.html#buy',
  info: [
    'The one that started it all. First produced in 2009 in the small town of Brașonno, with exactly one devoted customer ever since.',
    'Hammered from amber glass, sealed with a square black cap engraved in gold, and signed by Andreas Ioan himself. Toasted notes, vanilla, cocoa, and a taste only Andișu could have.'
  ]
};

export const VARIANTS = [
  { ...ORIGINALE },
  { ...ORIGINALE },   // placeholder: AFG edition goes here
  { ...ORIGINALE }    // placeholder: DOOMSDAY LOADED edition goes here
];
