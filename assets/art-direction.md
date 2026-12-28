# Approved art direction

`yaml
version: 2
name: Celadon Ink
description: 'Overview

  Korean ink painting (sumukhwa, literati style): quiet, contemplative, restrained.
  Every image looks painted by one hand with the same brush and ink. Images supply
  only the mountain-pass scenery and a separate red sun. Strings, bridges, notes,
  keys, UI and all text are drawn elsewhere and must never appear in generated images.


  Asset requirements

  - assets/images/mountain-pass.png: one coherent mountain-pass landscape on a pure
  plain white background, with no sun and no text. White must remain neutral white
  so it disappears when composited onto the game''s celadon-grey paper. Do not bake
  celadon color, paper fibers, grain, a border or a rectangular paper patch into this
  image. Include distant ridges, a readable pass and restrained foreground details,
  including a small traveler rendered with minimal brush marks and no facial detail.
  Compose for progressive revelation in 32 fixed grid cells, with distant mountains
  early and the traveler last; do not paint grid lines, masks or numbered parts. Brush-shaped
  cell edges are applied in code.

  - assets/images/red-sun.png: square PNG with a fully transparent background, containing
  only one vermilion sun disc. Slightly uneven hand-painted edge, clean alpha, no
  white or colored background fringe, no paper-texture box, no halo and no shadow.
  The sun is composited separately only for a perfect 32-hit result; never include
  it in the mountain landscape.


  Palette

  The surrounding game paper is celadon-grey #dde3dc, with lighter surface #eaeee8;
  these describe the display context, not a background to paint into the landscape
  asset. Paint scenery using ink black #1b1d1f and neutral-to-cool ink washes around
  #4b5450 through #a9b3ab, thinning toward white. No additional colored landscape
  accents. Deep indigo #2a3a78 belongs to the canvas-drawn played string, not generated
  scenery. Vermilion approximately #b3322a is exclusively for the separate sun disc.
  No other colors.


  Medium and marks

  Traditional brush ink with soft wet-on-wet bleeds in mist and water and dry-brush
  broken edges in rocks and bark. Suggest ink on hanji through the character of painted
  marks, not a textured background layer. Matte, no gloss or digital sheen. Calligraphic
  thick-to-thin tapering strokes with varying pressure. Form comes from layered ink
  density, not hard outlines, cross-hatching or fussy detail. Few confident marks.


  Light and depth

  No cast shadows, rim light, bloom, glow or lens flare. The sun is a flat pigment
  disc without illumination effects. Build atmosphere through pale distant ridges,
  medium-wash middle ground and darker foreground rocks, pine or bank. Traditional
  layered depth, no perspective grid or photographic depth of field. Generous unpainted
  white space (yeobaek) provides breathing room and becomes celadon paper in the game.


  Composition and integration

  A calm landscape whose mountain pass remains the focus. Distribute meaningful scenery
  across the reveal grid without making the painting busy. The painting occupies its
  own area beside the strings in wide layouts and above them in narrow layouts; it
  is not a full-screen background behind gameplay and must not rely on overlap with
  strings or notes. Do not paint interface clearances, controls or labels into the
  asset. Avoid hard framing edges; let brushwork and pale washes dissolve naturally
  into white.


  Mood and finish

  Still, meditative, dignified, slightly melancholy and lyrical, like one plucked
  string in an empty valley. Finished artwork with handmade brush looseness preserved,
  not a sketch, polished vector illustration or 3D rendering.


  Avoid

  Text, lettering, calligraphy characters, written seals, watermarks, borders, frames,
  construction lines, detailed faces, instruments, strings, bridges, notes, keys or
  UI. No particles, sparkles, light rays, motion blur or moving-background cues. No
  saturated extra colors, digital-looking gradients, photorealism, 3D, cartoon, anime
  or comic outlines.'
references:
- note: The look
  path: docs/spec.md
`
