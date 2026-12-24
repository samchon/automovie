/**
 * The links, joints and sites of a person that the builders of a whole body and of a hand name.
 *
 * It is the one list of what such a rig declares. The names of the last three rows are put behind
 * `left` or `right`, those of the segments also behind a digit.
 */
export const PERSON_PARTS = {
  middle: ["chest", "neck", "head", "seat", "lowerBack", "upperBack", "headBack", "abdomen", "sternum"],
  sided: ["Eye", "Shoulder", "UpperArm", "Palm", "ThighFront", "Knee", "Sole", "Heel", "ToePads"],
  digits: ["Thumb", "Index", "Middle", "Ring", "Little"],
  segments: ["Metacarpal", "Proximal", "Intermediate", "Distal", "Pad", "Tip"],
} as const;
