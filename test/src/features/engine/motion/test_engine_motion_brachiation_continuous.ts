import { AutoMovieEngineMotionBrachiation } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** Verify a continuous pendulum transfer at equal-height holds. */
export function test_engine_motion_brachiation_continuous(): void {
  const radius: number = Math.sqrt(3) / 2;
  const holds: readonly IAutoMovieVector3[] = [0, 2 * radius, 4 * radius].map(
    (z: number): IAutoMovieVector3 => ({ x: 4, y: 3, z }),
  );
  const input: AutoMovieEngineMotionBrachiation.IProps = {
    holds,
    arm: 1,
    angle: 60,
    mode: "continuous",
  };
  const prepared = AutoMovieEngineMotionBrachiation.prepare(input);
  if (!prepared.success) throw new Error(prepared.fix);
  const plan: AutoMovieEngineMotionBrachiation.IPlan = prepared.value;
  const transfer: number = plan.holds[0]!.end;
  // Half-period of a 60-degree simple pendulum. K(sin(30 deg)) from DLMF 19.2.
  const halfPeriod: number = (2 * 1.685750354812596) / Math.sqrt(9.80665);
  TestValidator.predicate(
    "the incoming hold begins at the outgoing release with no flight",
    nclose(transfer, halfPeriod, 5e-4) &&
      plan.flights.length === 0 &&
      plan.holds[1]!.start === transfer &&
      plan.instants[1]!.time === transfer &&
      plan.instants[2]!.time === transfer &&
      plan.instants[1]!.label === "release1" &&
      plan.instants[2]!.label === "grasp2",
  );
  const position: IAutoMovieVector3 = { x: 4, y: 2.5, z: radius };
  const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  TestValidator.predicate(
    "the transfer meets both holds at rest and preserves the final hold",
    vclose(plan.at(transfer - 1e-6).transform.position, position) &&
      vclose(plan.at(transfer).transform.position, position) &&
      vclose(plan.at(transfer).velocity, rest) &&
      plan.holds[2]!.end === Infinity &&
      vclose(plan.at(plan.end + 1).transform.position, { ...position, z: 3 * radius }),
  );
  const gap = AutoMovieEngineMotionBrachiation.prepare({
    ...input,
    holds: [holds[0]!, { ...holds[1]!, z: 2 * radius + 0.001 }],
  });
  TestValidator.predicate(
    "mismatched spacing refuses",
    !gap.success && gap.type === "mode",
  );
}
