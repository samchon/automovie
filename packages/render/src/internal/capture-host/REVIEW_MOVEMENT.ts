/**
 * What a review picture may miss when its caller states nothing: a movement of
 * one fiftieth of the picture's height, or two seconds of a still shot.
 */
export const REVIEW_MOVEMENT: { share: number; largestGap: [number, number] } = {
  share: 1 / 50,
  largestGap: [2, 1],
};
