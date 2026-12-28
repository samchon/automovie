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
  ring: { Thumb: [25, 45, 45], Middle: STRAIGHT, Ring: [0, 0, 0, 8], Little: [0, 0, 0, 20] },
  victory: { Thumb: TUCKED, Index: [0, 0, 0, 15], Middle: [0, 0, 0, -15], Ring: FOLDED, Little: FOLDED },
  horns: { Thumb: TUCKED, Index: [0, 0, 0, 10], Middle: FOLDED, Ring: FOLDED, Little: [0, 0, 0, 14] },
  shaka: { Thumb: STRAIGHT, Index: FOLDED, Middle: FOLDED, Ring: FOLDED, Little: [0, 0, 0, 20] },
  claw: { Thumb: [20, 40, 40], Index: [30, 80, 60, 15], Middle: [30, 80, 60], Ring: [30, 80, 60, 6], Little: [30, 80, 60, 16] },
  flat: { Thumb: [0, 10, 0], Index: STRAIGHT, Middle: STRAIGHT, Ring: STRAIGHT, Little: STRAIGHT },
  fist: { Thumb: [25, 45, 45], Index: FOLDED, Middle: FOLDED, Ring: FOLDED, Little: FOLDED },

  /** An open hand at ease. */
  eased: { Thumb: [5, 10, 10], Index: [5, 10, 5, 6], Middle: [10, 12, 5], Ring: [12, 15, 8, 3], Little: [15, 18, 8, 9] },

  /** Counted from the index on. */
  one: { Thumb: TUCKED, Index: STRAIGHT, Middle: FOLDED, Ring: FOLDED, Little: FOLDED },
  two: { Thumb: TUCKED, Index: [0, 0, 0, 12], Middle: [0, 0, 0, -12], Ring: FOLDED, Little: FOLDED },
  three: { Thumb: TUCKED, Index: [0, 0, 0, 16], Middle: STRAIGHT, Ring: [0, 0, 0, 12], Little: FOLDED },
  four: { Thumb: TUCKED, Index: [0, 0, 0, 18], Middle: STRAIGHT, Ring: [0, 0, 0, 10], Little: [0, 0, 0, 24] },
  five: { Thumb: STRAIGHT, Index: [0, 0, 0, 18], Middle: STRAIGHT, Ring: [0, 0, 0, 10], Little: [0, 0, 0, 24] },

  /** Counted from the thumb on, of which `thumbUp` is the first and `five` the last. */
  gun: { Thumb: STRAIGHT, Index: STRAIGHT, Middle: FOLDED, Ring: FOLDED, Little: FOLDED },
  thumbAndTwo: { Thumb: STRAIGHT, Index: [0, 0, 0, 12], Middle: [0, 0, 0, -12], Ring: FOLDED, Little: FOLDED },
  thumbAndThree: { Thumb: STRAIGHT, Index: [0, 0, 0, 16], Middle: STRAIGHT, Ring: [0, 0, 0, 12], Little: FOLDED },

  /** Round a ball of 0.4 m and of 0.12 m. */
  cupped: { Thumb: [10, 15, 15], Index: [20, 30, 20, 15], Middle: [22, 32, 20], Ring: [22, 32, 20, 6], Little: [20, 30, 20, 16] },
  rounded: { Thumb: [20, 25, 25], Index: [35, 50, 30], Middle: [35, 50, 30], Ring: [35, 50, 30], Little: [35, 50, 30] },

  /**
   * Closed on a bar at the roots of the fingers, of 1 to 2 cm, of 2 to 3 cm and of 3 to 4 cm. Chosen so that
   * one shape lies on the bar in a small and in a large hand. The last joints bend little for it.
   */
  gripped: { Thumb: [0, 20, 15, 6], Index: [62, 90, 50], Middle: [65, 85, 45], Ring: [65, 85, 45], Little: [66, 80, 30] },
  grippedThick: { Thumb: [0, 30, 30, 26], Index: [45, 79, 29], Middle: [52, 80, 25], Ring: [51, 79, 24], Little: [54, 70, 20] },
  grippedWide: { Thumb: [6, 20, 10, 25], Index: [39, 65, 20], Middle: [45, 72, 18], Ring: [51, 62, 23], Little: [42, 65, 15] },

  /** The index and the middle finger side by side. */
  paired: { Thumb: TUCKED, Index: STRAIGHT, Middle: STRAIGHT, Ring: [75, 85, 60], Little: [75, 85, 60] },

  /** Two hands that lace their fingers over each other's back, so each gap takes a finger of the other hand. */
  clasped: { Thumb: [20, 15, 10], Index: [60, 45, 20, 23], Middle: [60, 45, 20, 8], Ring: [60, 45, 20, 8], Little: [60, 45, 20, 23] },

  /** The thumb and the index a finger's breadth apart. */
  pinched: { Thumb: [20, 25, 25], Index: [40, 50, 30], Middle: [75, 85, 45], Ring: [80, 90, 50], Little: [80, 90, 50] },

  /** Curved behind an ear, the fingers together. */
  earCup: { Thumb: [10, 10, 10], Index: [20, 20, 10], Middle: [22, 22, 10], Ring: [24, 24, 10], Little: [26, 26, 10] },

  /** The index bent under the chin with the thumb beside it. */
  cradling: { Thumb: [15, 15, 10], Index: [35, 55, 25], Middle: [65, 75, 40], Ring: [70, 80, 45], Little: [70, 80, 45] },

  /** The index and the middle finger curved side by side, to rub with their pads. */
  twoPads: { Thumb: [10, 20, 20], Index: [20, 20, 10], Middle: [20, 20, 10], Ring: [65, 75, 45], Little: [70, 80, 45] },
} as const satisfies Record<string, IFingers>;
