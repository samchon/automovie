/**
 * The links, joints and sites of a person that the builders of a whole body and of a hand name.
 *
 * It is the one list of what such a rig declares. The names of the other rows are put behind
 * `left` or `right`, those of the thumb and of the segments also behind the digit. A thumb bends at
 * its metacarpal and has no intermediate segment. The other digits are the reverse.
 */
export const PERSON_PARTS = {
  middle: ["chest", "neck", "head", "seat", "lowerBack", "upperBack", "headBack", "abdomen", "sternum", "forehead", "noseBridge", "chin"],
  sided: ["Eye", "Shoulder", "UpperArm", "Palm", "ThighFront", "Knee", "Sole", "Heel", "ToePads", "LowerArm", "Elbow", "HandBack", "Jaw", "Ribs", "Shin", "Foot", "FootTop"],
  thumb: ["Metacarpal", "Proximal", "Distal", "Pad", "Tip"],
  digits: ["Index", "Middle", "Ring", "Little"],
  segments: ["Proximal", "Intermediate", "Distal", "Pad", "Tip"],
} as const;
