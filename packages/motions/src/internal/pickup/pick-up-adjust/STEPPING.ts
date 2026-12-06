/**
 * The shares of the reach's time at which an adjustment step's foot leaves
 * the floor and lands: 262.51 ms after the hand sets off and 454.62 ms later,
 * of a 993.46 ms reach with a step (Tomita et al. 2024, Tables 2 and 3,
 * medians).
 */
export const STEPPING: readonly [number, number] = [
  262.51 / 993.46,
  (262.51 + 454.62) / 993.46,
];
