import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineKinematics.prepareScanJointRom` reports each axis fault in axis
 * order with its distance past the limit; `overshoot` sums them.
 *
 * Constraint: flexion [-10, 20], abduction [0, 30], twist immobile.
 *
 * Scenarios:
 *
 * 1. A joint inside, and a joint at rest (null), report nothing.
 * 2. Flexion 50, abduction -5 and twist 7 report (flexion, 50, 30), (abduction,
 *    -5, 5), (twist, 7, 7) in that order, and the overshoot sum is 42.
 * 3. A twist of 0 on the immobile axis is its rest and reports nothing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names clean inside and rest readings, the immobile axis, ordered faults and their summed overshoot.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Kinematics.prepareScanJointRom and prepareJointRomOvershoot with the same fixture interval and distinct given angle records.
 * @evidence contracts/development/testing.md#independent-expectations Flexion 50 lies 30 past 20, abduction -5 lies 5 below zero, and twist 7 lies 7 from immobility. Those literal excesses sum to 42 and appear in axis order.
 */
export function test_engine_rom_scan_joint_rom(): void {
  const constraint: IAutoMovieJointConstraint = {
    flexion: { min: -10, max: 20 },
    abduction: { min: 0, max: 30 },
    twist: null,
  };
  const report = AutoMovieEngineKinematics.prepareScanJointRom(
    "leftUpperArm",
    constraint,
  );
  const overshoot = AutoMovieEngineKinematics.prepareJointRomOvershoot(
    "leftUpperArm",
    constraint,
  );
  function pose(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieJointPose {
    return {
      bone: "leftUpperArm",
      flexion,
      abduction,
      twist,
    };
  }
  function scan(
    joint: IAutoMovieJointPose,
  ): [string, number, number | undefined][] {
    const faults: [string, number, number | undefined][] = [];
    report(joint, (part, actual, excess) => {
      faults.push([part, actual, excess]);
    });
    return faults;
  }
  TestValidator.equals("inside", scan(pose(5, 10, 0)), []);
  TestValidator.equals("rest", scan(pose(null, null, null)), []);
  TestValidator.equals("faults", scan(pose(50, -5, 7)), [
    ["flexion", 50, 30],
    ["abduction", -5, 5],
    ["twist", 7, 7],
  ]);
  TestValidator.equals("sum", overshoot(pose(50, -5, 7)), 42);
}
