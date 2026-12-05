/**
 * The turns of a free placement's heading tried, degrees from the prop's
 * heading as it is held: the whole way round in the grasp search's steps of
 * 15 (`HumanGrasp.TURNS`), since a prop laid with no authored heading rests
 * alike at any.
 */
export const PUT_DOWN_HEADINGS: readonly number[] = Array.from(
  { length: 24 },
  (_: unknown, i: number): number => -165 + 15 * i,
);
