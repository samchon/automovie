/** Show a vertex's joints with a nonzero weight, in stored order. */
export type VisitSkinInfluences = (
  vertex: number,
  visit: (joint: number, weight: number) => void,
) => void;
