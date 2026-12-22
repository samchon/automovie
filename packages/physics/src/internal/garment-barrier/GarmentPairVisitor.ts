/**
 * Receive one candidate pair: a point and a triangle's corners, or both edges'
 * end points, the distance in metres the pair may not reach, and the squared cross
 * product below which nearly parallel edges fade.
 */
export type GarmentPairVisitor = (
  edges: boolean,
  a: number,
  b: number,
  c: number,
  d: number,
  offset: number,
  parallel: number,
) => void;
