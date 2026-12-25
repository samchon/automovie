import type { IMpfbDesign } from "./IMpfbDesign";

/**
 * The HM08 body and macro targets of MPFB2 d9648f3.
 *
 * Source: https://github.com/makehumancommunity/mpfb2/tree/d9648f3257a0b9712281d466245f30d656250154/src/mpfb/data
 * Base ancestry and universal targets come first, then height, then non-infant
 * proportions. Each ancestry channel retains its default weight.
 *
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2): the body and its
 * macro targets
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
