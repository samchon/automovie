import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanArmFrameGrid } from "../../arm-trajectory/readHumanArmFrameGrid";
import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../../arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "../../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { preparePickUpStroke } from "../preparePickUpStroke";
import type { IPaced as IPickUpLiftPaced } from "./IPaced";

/**
 * The time law of a lift the arm carries alone, the body still: the wrist
 * rises straight up from the grip on the minimum-jerk share of the lift where
 * the elbow that share bends keeps within its rate and acceleration, and
 * otherwise on the share that bends the elbow itself on a minimum-jerk
 * profile, over at least the time that stroke takes (`preparePickUpStroke`).
 *
 * A wrist drawn in toward the shoulder from a nearly straight arm bends the
 * elbow as the square root of its travel: at the straight arm, the arm's
 * boundary singularity, the elbow's acceleration on the minimum-jerk share
 * grows without bound as the lift starts, and no clock of the hand's own
 * travel admits it. The lift keeps its path and changes only its time law, as
 * a path is retimed within its joints' limits (Bobrow, Dubowsky and Gibson
 * 1985, Int J Robot Res 4(3):3; Pham and Pham 2018, TOPP-RA, IEEE Trans Robot
 * 34:645). The elbow's flexion is read off the wrist's distance from the
 * shoulder by the law of cosines over the upper arm and forearm, and the
 * minimum-jerk share is judged in closed form at the middle of each of the
 * lift's frames (`readHumanArmFrameGrid`). A lift that carries the wrist above
 * the shoulder, where the elbow turns back, keeps the minimum-jerk share.
 * Parameter body: The body.
 * Parameter shoulder: The lifting arm's shoulder, held still over the lift,
 * world metres.
 * Parameter grip: The wrist's place at the grip, world metres.
 * Parameter lift: How far the wrist rises straight up, metres.
 * Parameter rise: The lift's planned time, seconds.
 * Parameter tempo: The action's tempo, which scales the elbow's stroke as it
 * scales the rise.
 * Returns: The lift's time and the wrist's share of it at a share of that
 * time.
 */
export function paced(
  body: IAutoMovieMotionHumanBody,
  shoulder: IAutoMovieVector3,
  grip: IAutoMovieVector3,
  lift: number,
  rise: number,
  tempo: number,
): IPickUpLiftPaced {
  const jerk: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const planned: IPickUpLiftPaced = { rise, progress: jerk.share };
  const below: number = shoulder.y - grip.y;
  if (lift <= 0 || rise <= 0 || lift > below) return planned;
  // The elbow's flexion, the fourth of the arm planner's coordinates
  // (`HUMAN_ARM_COORDINATE_RATES`), degrees.
  const elbow: number = 3;
  const degrees: number = 180 / Math.PI;
  const across: number =
    (grip.x - shoulder.x) ** 2 + (grip.z - shoulder.z) ** 2;
  const product: number = body.measure.upperArm * body.measure.forearm;
  const sum: number =
    body.measure.upperArm ** 2 + body.measure.forearm ** 2;

  // The minimum-jerk share: the wrist `lift s - below` from the shoulder's
  // height, its distance `d` from the shoulder, and the elbow's flexion's
  // cosine `c = (d^2 - sum) / (2 product)` with their time derivatives.
  const grid: number[] = readHumanArmFrameGrid(0, rise);
  let within: boolean = true;
  for (let i: number = 1; within && i < grid.length; ++i) {
    const profile: ReturnType<AutoMovieCoreMotionSampling.IMinimumJerk["profile"]> =
      jerk.profile((grid[i - 1]! + grid[i]!) / 2 / rise);
    const height: number = lift * profile.s - below;
    const speed: number = (lift * profile.ds) / rise;
    const surge: number = (lift * profile.dds) / (rise * rise);
    const distance: number = Math.sqrt(across + height * height);
    const closing: number = (height * speed) / distance;
    const bending: number =
      (speed * speed + height * surge - closing * closing) / distance;
    const c: number = (distance * distance - sum) / (2 * product);
    // A wrist still beyond the straight arm leaves the elbow straight.
    if (c >= 1) continue;
    const dc: number = (distance * closing) / product;
    const ddc: number = (closing * closing + distance * bending) / product;
    const sine: number = Math.sqrt(1 - c * c);
    const rate: number = (Math.abs(dc) / sine) * degrees;
    const acceleration: number =
      Math.abs(ddc / sine + (dc * dc * c) / (sine * sine * sine)) * degrees;
    within =
      rate <= HUMAN_ARM_COORDINATE_RATES[elbow]! &&
      acceleration <= HUMAN_ARM_COORDINATE_ACCELERATIONS[elbow]!;
  }
  if (within) return planned;

  // The share that bends the elbow on a minimum-jerk profile: the wrist's
  // rise above the grip where the elbow is flexed by an angle.
  function flexion(distance: number): number {
    return Math.acos(
      Math.min(1, Math.max(-1, (distance * distance - sum) / (2 * product))),
    );
  }
  function risen(angle: number): number {
    return (
      below -
      Math.sqrt(Math.max(0, sum + 2 * product * Math.cos(angle) - across))
    );
  }
  const from: number = flexion(Math.sqrt(across + below * below));
  const to: number = flexion(Math.sqrt(across + (below - lift) ** 2));
  const start: number = risen(from);
  const end: number = risen(to);
  if (!(end > start)) return planned;
  return {
    rise: Math.max(
      rise,
      tempo * preparePickUpStroke()(elbow, (to - from) * degrees),
    ),
    progress: (ratio: number): number =>
      (risen(from + (to - from) * jerk.share(ratio)) - start) / (end - start),
  };
}
