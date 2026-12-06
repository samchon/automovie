/** The breaths taken by a second, and the second they are taken by. */
export interface ICycles {
  at: (t: number) => number;
  time: (cycles: number) => number;
}
