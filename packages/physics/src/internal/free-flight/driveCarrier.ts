import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightDrive } from "./IFlightDrive";
import type { IFlightWay } from "./IFlightWay";
import { SPARE } from "./SPARE";
import { driveBall } from "./driveBall";
import type { readCarrierPull } from "./readCarrierPull";

/**
 * Subtract the acceleration of the carrier at both ends of the interval. Its rate is constant,
 * so it adds no curvature to the pull. The outside laws still read the movement in world axes.
 */
export function driveCarrier(
  carrier: NonNullable<ReturnType<typeof readCarrierPull>>,
  start: number,
  inertia: number,
  outside: IFlightCase["outside"],
  way: IFlightWay,
  from: number,
  to: number,
): IFlightDrive | null {
  const drive = driveBall(carrier, inertia, outside, way, from, to);
  const { jerk } = carrier;
  if (!drive || !jerk) return drive;
  const rate: number = upperProduct(1 + SPARE, upperHypot3(...jerk));
  const { terms, rest } = drive.pulling;
  const pull = (side: 0 | 1, second: number) =>
    drive.pulls[side].map((one, axis) => one - (second - start) * jerk[axis]!);
  return {
    ...drive,
    pulls: [pull(0, from), pull(1, to)],
    pulling: {
      terms: [upperSum(terms[0]!, upperProduct(rate, upperSum(to, -start))), upperSum(terms[1]!, rate), terms[2]!],
      rest,
    },
  };
}
