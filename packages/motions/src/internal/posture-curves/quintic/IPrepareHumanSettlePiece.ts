/** The root's curve from a second on, read from the second since it. */
export interface IPrepareHumanSettlePiece {
  time: number;
  along: (t: number) => number[];
}
