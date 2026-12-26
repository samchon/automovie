import type { IMpfbDesign } from "./IMpfbDesign";

/**
 * Layout of the CC0 HM08 body base mesh and macro target folders.
 *
 * Base ancestry and universal targets come first, then height, then non-infant
 * proportions. Each ancestry channel retains its default weight.
 */
export const HM08_BODY_DESIGN: IMpfbDesign = {
  group: "body",
  faces: 13378,
  vertices: 13380,
  axes: ["gender", "age", "muscle", "weight", "proportions", "height"],
  fixed: { asian: 0.33, african: 0.33, caucasian: 0.33 },
  folders: [
    { path: "", files: 96 },
    { path: "height", files: 144 },
    { path: "proportions", files: 108 },
  ],
};
