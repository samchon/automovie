import { AutoMovieEngineMotionHop } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The vertical spring stance joins the prescribed ballistic rise twice.
 *
 * Scenarios:
 *
 * 1. With stiffness per mass equal to g and apex 1/2 m, the incoming
 *    speed is sqrt(g). Half stance takes 3 pi / (4 sqrt(g)), and the
 *    greatest compression is 1 + sqrt(2) metres.
 * 2. Exact event states and rest-length flight repeat without terrain reads.
 * 3. Order, distance, mass, stiffness, geometry, apex and collapse refuse.
 */
export function test_engine_motion_hop_vertical(): void {
  const g: number = 9.80665;
  let reads: number = 0;
  const props: AutoMovieEngineMotionHop.IProps = {
    mass: 2,
    stiffness: 2 * g,
    leg: 3,
    apex: 0.5,
    distance: 0,
    count: 2,
    origin: { x: 2, y: -90, z: 5 },
    direction: { x: 0, y: 0, z: 1 },
    ground: (x: number, z: number): number => {
      ++reads;
      return z - x;
    },
  };
  const result: ReturnType<typeof AutoMovieEngineMotionHop.prepare> =
    AutoMovieEngineMotionHop.prepare(props);
  if (!result.success) throw new Error(result.fix);
  const plan: AutoMovieEngineMotionHop.IPlan = result.value;
  const halfStance: number = (3 * Math.PI) / (4 * Math.sqrt(g));
  const ascend: number = 1 / Math.sqrt(g);
  const period: number = 2 * (halfStance + ascend);
  const compression: number = 1 + Math.SQRT2;
  const second: AutoMovieEngineMotionHop.IHop = plan.hops[1]!;
  const foot: IAutoMovieVector3 = { x: 2, y: 3, z: 5 };
  TestValidator.predicate(
    "the spring force and distinct local instants follow the vertical solution",
    plan.start === 0 &&
      vclose(second.foot, foot) &&
      nclose(second.compression, compression) &&
      nclose(second.force, 2 * g * compression) &&
      nclose(second.stance.start, period) &&
      nclose(second.stance.end, period + 2 * halfStance) &&
      nclose(second.apex.time, period + 2 * halfStance + ascend) &&
      nclose(plan.end, 2 * period),
  );
  TestValidator.equals(
    "events ordered through the terminal touchdown",
    [
      "touchdown1",
      "takeoff1",
      "apex1",
      "touchdown2",
      "takeoff2",
      "apex2",
      "touchdown3",
    ],
    plan.instants.map((instant): string => instant.label),
  );
  TestValidator.predicate(
    "apex, takeoff and next touchdown have their exact cases and rates",
    nclose(plan.at(second.apex.time).transform.position.y, 6.5) &&
      plan.at(second.apex.time).velocity.y === 0 &&
      nclose(plan.at(second.stance.end).transform.position.y, 6) &&
      nclose(plan.at(second.stance.end).velocity.y, Math.sqrt(g)) &&
      nclose(plan.at(second.stance.start).velocity.y, -Math.sqrt(g)) &&
      nclose(plan.at(plan.end).velocity.y, -Math.sqrt(g)) &&
      nclose(plan.at(plan.end + 1).velocity.y, 0) &&
      nclose(plan.leg(second.apex.time), 3) &&
      nclose(plan.leg(second.stance.end), 3) &&
      nclose(plan.leg(second.stance.start + halfStance), 3 - compression) &&
      nclose(plan.at(halfStance).transform.position.y, 6 - compression) &&
      reads === 1,
  );

  interface ICase {
    patch: Partial<AutoMovieEngineMotionHop.IProps>;
    type: AutoMovieEngineMotionHop.RefusalKind;
  }
  const cases: readonly ICase[] = [
    { patch: { mass: 0 }, type: "mass" },
    { patch: { stiffness: 0 }, type: "stiffness" },
    { patch: { leg: 0 }, type: "leg" },
    { patch: { apex: 0 }, type: "apex" },
    { patch: { count: 1.5 }, type: "count" },
    { patch: { distance: 1 }, type: "distance" },
    { patch: { stiffness: (14 * g) / 9 }, type: "collapse" },
  ];
  for (const planned of cases) {
    const failed: ReturnType<typeof AutoMovieEngineMotionHop.prepare> =
      AutoMovieEngineMotionHop.prepare({ ...props, ...planned.patch });
    TestValidator.predicate(
      planned.type,
      !failed.success && failed.type === planned.type,
    );
  }
  TestValidator.equals("refusals need no terrain sample", 1, reads);
}
