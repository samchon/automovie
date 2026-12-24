import type { ILooseJoint } from "./ILooseJoint";

/** What the bound of a coordinate pulls it back with. */
interface IPull {
  readonly pull: number;
  readonly stiffness: number;

  /** Metres past the bound at the lever of the joint. */
  readonly depth: number;
}

/**
 * Push the coordinates of a joint back inside their bounds.
 *
 * The swing of a ball is bounded by a quarter of an ellipse between each two of its bounds,
 * so both of its coordinates are pushed together towards the middle.
 *
 * @param give Metres by which a touch gives way for each newton.
 */
export function boundJoint({ motion, freedoms, lever }: ILooseJoint, values: readonly number[], give: number): readonly IPull[] {
  const pulls: readonly IPull[] = freedoms.map(({ turns, least, most }, k) => {
    const past: number = values[k] > most ? values[k] - most : values[k] < least ? values[k] - least : 0;
    const gives: number = turns ? give / (lever * lever) : give;
    return { pull: past / gives, stiffness: past === 0 ? 0 : 1 / gives, depth: Math.abs(past) * (turns ? lever : 1) };
  });
  if (motion.type !== "ball") return pulls;
  const swing: readonly number[] = values.slice(0, 2);
  const [x, y]: readonly number[] = swing.map((value, k) => (value === 0 ? 0 : value / (value < 0 ? freedoms[k].least : freedoms[k].most)));
  const reached: number = Math.sqrt(x * x + y * y);
  const share: number = reached > 1 ? 1 - 1 / reached : 0;
  const gives: number = give / (lever * lever);
  return [
    ...swing.map((value): IPull => ({ pull: (share * value) / gives, stiffness: share > 0 ? 1 / gives : 0, depth: share * Math.abs(value) * lever })),
    pulls[2],
  ];
}
