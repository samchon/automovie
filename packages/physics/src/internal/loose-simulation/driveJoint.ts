import type { IJointDrive } from "./IJointDrive";

/**
 * The pull of a drive on one coordinate at the end of a step, with its slope.
 *
 * It is a condition with a bounded pull: the coordinate has the played value, as far as the strength
 * reaches. Where the drive yields, a spring and a damping about the motion take the place of that
 * condition. The pull is read at the end of the step, so a stiff drive stays stable.
 *
 * A positive pull acts against the growth of the coordinate, as that of a spring does.
 *
 * The rounds of a step carry on which side the strength is used up. A stiff drive that was cut off by
 * its value alone would jump from one bound to the other, because its straight part is far narrower
 * than what one round moves.
 *
 * @param value The coordinate at the end of the step, as far as it is known.
 * @param speed Its change per second.
 * @param slope Growth of the speed for each unit of the value, which is one over the step.
 * @param gives By how much the coordinate gives way for each unit of a pull.
 * @param side The side of the round before, or of the end of the step before. 0 at the very first.
 * @param solved Whether `value` comes from a round of this step, so that it can change the side.
 */
export function driveJoint(
  drive: IJointDrive,
  value: number,
  speed: number,
  slope: number,
  gives: number,
  side: DriveSide,
  solved: boolean,
): IDriven {
  const { wanted, rate, raising, lowering, yields } = drive;
  const off: number = value - wanted;
  const [pull, stiff]: readonly [number, number] = yields
    ? [
        yields.stiffness * off + yields.damping * (speed - rate),
        yields.stiffness + yields.damping * slope,
      ]
    : [off / gives, 1 / gives];
  const next: DriveSide = !solved ? side : pull > lowering ? 1 : pull < -raising ? -1 : 0;
  // It goes from one bound to the other by way of the straight part.
  const held: DriveSide = next * side < 0 ? 0 : next;
  if (held === 0) return { pull, slope: stiff, side: 0 };
  return { pull: held > 0 ? lowering : -raising, slope: 0, side: held };
}

/** Where the strength is used up: 1 toward smaller values, -1 toward greater ones, 0 on neither side. */
type DriveSide = -1 | 0 | 1;

/** What a drive does to its coordinate. */
interface IDriven {
  /** Newton metres or newtons against its growth. */
  readonly pull: number;

  /** Growth of the pull for each unit of the coordinate. */
  readonly slope: number;

  /** On which side the strength is used up, so that the coordinate falls behind. */
  readonly side: DriveSide;
}
