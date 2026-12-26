import type { IFingers } from "./IFingers";

const STRAIGHT = [0, 0, 0] as const;

/** Folded into the palm. A thick finger presses into it and a thin one stays short of it. */
const FOLDED = [85, 95, 60] as const;

/** The thumb across the palm. */
const TUCKED = [0, 40, 50] as const;

/** Shapes of the hand. All degrees are chosen inside the ranges of the joints. */
export const FINGERS = {
  thumbUp: { Thumb: STRAIGHT, Index: FOLDED, Middle: FOLDED, Ring: FOLDED, Little: FOLDED },

  /** The index is left to the contact with the thumb. */
  ring: { Thumb: [25, 45, 45], Middle: STRAIGHT, Ring: [0, 0, 0, -4], Little: [0, 0, 0, -8] },
  victory: { Thumb: TUCKED, Index: [0, 0, 0, 10], Middle: [0, 0, 0, -10], Ring: FOLDED, Little: FOLDED },
  horns: { Thumb: TUCKED, Index: STRAIGHT, Middle: FOLDED, Ring: FOLDED, Little: STRAIGHT },
  shaka: { Thumb: STRAIGHT, Index: FOLDED, Middle: FOLDED, Ring: FOLDED, Little: [0, 0, 0, -10] },
  claw: { Thumb: [20, 40, 40], Index: [30, 80, 60, 10], Middle: [30, 80, 60], Ring: [30, 80, 60, -5], Little: [30, 80, 60, -10] },
  flat: { Thumb: [0, 10, 0], Index: STRAIGHT, Middle: STRAIGHT, Ring: STRAIGHT, Little: STRAIGHT },
  fist: { Thumb: [25, 45, 45], Index: FOLDED, Middle: FOLDED, Ring: FOLDED, Little: FOLDED },

  /** An open hand at ease. */
  eased: { Thumb: [5, 10, 10], Index: [5, 10, 5, 4], Middle: [10, 12, 5], Ring: [12, 15, 8], Little: [15, 18, 8, -6] },

  /** Counted from the index on. */
  one: { Thumb: TUCKED, Index: STRAIGHT, Middle: FOLDED, Ring: FOLDED, Little: FOLDED },
  two: { Thumb: TUCKED, Index: [0, 0, 0, 6], Middle: [0, 0, 0, -6], Ring: FOLDED, Little: FOLDED },
  three: { Thumb: TUCKED, Index: [0, 0, 0, 6], Middle: STRAIGHT, Ring: [0, 0, 0, -6], Little: FOLDED },
  four: { Thumb: TUCKED, Index: [0, 0, 0, 8], Middle: STRAIGHT, Ring: STRAIGHT, Little: [0, 0, 0, -8] },
  five: { Thumb: STRAIGHT, Index: [0, 0, 0, 8], Middle: STRAIGHT, Ring: STRAIGHT, Little: [0, 0, 0, -8] },

  /** Counted from the thumb on, of which `thumbUp` is the first and `five` the last. */
  gun: { Thumb: STRAIGHT, Index: STRAIGHT, Middle: FOLDED, Ring: FOLDED, Little: FOLDED },
  thumbAndTwo: { Thumb: STRAIGHT, Index: [0, 0, 0, 6], Middle: [0, 0, 0, -6], Ring: FOLDED, Little: FOLDED },
  thumbAndThree: { Thumb: STRAIGHT, Index: [0, 0, 0, 6], Middle: STRAIGHT, Ring: [0, 0, 0, -6], Little: FOLDED },

  /** Round a ball of 0.4 m and of 0.12 m. */
  cupped: { Thumb: [10, 15, 15], Index: [20, 30, 20, 8], Middle: [22, 32, 20], Ring: [22, 32, 20, -5], Little: [20, 30, 20, -10] },
  rounded: { Thumb: [20, 25, 25], Index: [35, 50, 30], Middle: [35, 50, 30], Ring: [35, 50, 30], Little: [35, 50, 30] },

  /** Closed on a bar at the roots of the fingers, of 1 to 2 cm, of 2 to 3 cm and of 3 to 4 cm. */
  gripped: { Thumb: [0, 20, 15, 6], Index: [65, 85, 45], Middle: [65, 85, 45], Ring: [65, 85, 45], Little: [60, 80, 45] },
  grippedThick: { Thumb: [0, 40, 40, 26], Index: [54, 74, 44], Middle: [55, 75, 45], Ring: [54, 74, 44], Little: [51, 65, 40] },
  grippedWide: { Thumb: [10, 40, 40, 19], Index: [45, 60, 35], Middle: [48, 62, 38], Ring: [48, 62, 38], Little: [45, 60, 35] },

  /** The index and the middle finger side by side. */
  paired: { Thumb: TUCKED, Index: STRAIGHT, Middle: STRAIGHT, Ring: [75, 85, 60], Little: [75, 85, 60] },

  /** Two hands that lace their fingers over each other's back. */
  clasped: { Thumb: [20, 15, 10], Index: [60, 45, 20, 8], Middle: [60, 45, 20, 8], Ring: [60, 45, 20, 8], Little: [60, 45, 20, 8] },

  /** The thumb and the index a finger's breadth apart. */
  pinched: { Thumb: [20, 25, 25], Index: [40, 50, 30], Middle: [75, 85, 45], Ring: [80, 90, 50], Little: [80, 90, 50] },

  /** Curved behind an ear, the fingers together. */
  earCup: { Thumb: [10, 10, 10], Index: [20, 20, 10], Middle: [22, 22, 10], Ring: [24, 24, 10], Little: [26, 26, 10] },

  /** The index bent under the chin with the thumb beside it. */
  cradling: { Thumb: [15, 15, 10], Index: [35, 55, 25], Middle: [65, 75, 40], Ring: [70, 80, 45], Little: [70, 80, 45] },

  /** The index and the middle finger curved side by side, to rub with their pads. */
  twoPads: { Thumb: [10, 20, 20], Index: [20, 20, 10], Middle: [20, 20, 10], Ring: [65, 75, 45], Little: [70, 80, 45] },
} as const satisfies Record<string, IFingers>;
