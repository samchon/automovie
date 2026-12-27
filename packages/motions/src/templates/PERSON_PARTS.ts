/**
 * The links, joints and sites of a person that the builders of a whole body and of a hand name.
 *
 * It is the one list of what such a rig declares. The names of the other rows are put behind
 * `left` or `right`, those of the thumb and of the segments also behind the digit. A thumb bends at
 * its metacarpal and has no intermediate segment. The other digits are the reverse.
 */
export const PERSON_PARTS = {
  middle: [
    "spine",
    "chest",
    "neck",
    "head",
    "seat",
    "lowerBack",
    "upperBack",
    "headBack",
    "abdomen",
    "sternum",
    "forehead",
    "noseBridge",
    "mouth",
    "chin",
    "nape",
  ],
  sided: [
    "Eye",
    "Cheek",
    "Temple",
    "Ear",
    "Neck",
    "Chest",
    "Shoulder",
    "UpperArm",
    "UpperArmOuter",
    "LowerArm",
    "Forearm",
    "Elbow",
    "Wrist",
    "Palm",
    "HandBack",
    "Jaw",
    "Ribs",
    "UpperLeg",
    "LowerLeg",
    "ThighFront",
    "Knee",
    "Shin",
    "Foot",
    "FootTop",
    "Sole",
    "Heel",
    "ToePads",
    "Toes",
  ],
  thumb: ["Metacarpal", "Proximal", "Distal", "Pad", "Tip"],
  digits: ["Index", "Middle", "Ring", "Little"],
  segments: ["Proximal", "Intermediate", "Distal", "Pad", "Tip"],
} as const;
