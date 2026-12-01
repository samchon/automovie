import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * The engine trajectory lays clothoids exactly, keeps curvature continuous where a
 * transition asks, and publishes the jumps that remain (#4329, K6 and G12).
 *
 * Scenarios:
 *
 * 1. Failing before G12: a 10 m straight into a 90 degree left turn of radius 8 m
 *    steps from 0 to 1/8 1/m at the join, and the plan publishes that step.
 * 2. With a 4 m transition the same trajectory has no step; one-sided samples 1 mm
 *    apart around every second differ in curvature by no more than the
 *    easement's rate over 2 mm; `|dκ/ds|` stays within `(1/8) / 4`; the legs
 *    keep their lengths and the trajectory its 90 degree heading change.
 * 3. A clothoid from straight to 1/10 1/m over 20 m ends where the Fresnel
 *    integrals put it, `A (S(L/A), C(L/A))` with `A = sqrt(π R L)`, summed by
 *    their power series, facing `L / 2R` radians round.
 * 4. Translating the start translates every placement, and mirroring every turn
 *    mirrors X about the start line.
 * 5. Knots strictly increase from the start to the end; states read in shuffled
 *    order give the same bits.
 * 6. A transition longer than a leg can give is refused with the longest that
 *    fits; a timed trajectory reports the knots where its cubic pieces meet with
 *    different curvature.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Plans trajectories through the public owner and samples their states; a curvature jump left by a transition, a step not published, a clothoid misplaced, a heading or length changed by easing, a broken symmetry or an order-dependent read is caught.
 * @evidence contracts/development/testing.md#independent-expectations The clothoid's end is computed from the Fresnel power series (DLMF 7.6.4 and 7.6.6), independent of the code's quadrature; the step size, the easement rate and the preserved heading follow from the trajectory's numbers by hand.
 * @evidence contracts/development/common.md#meaningful-documentation Names each trajectory, the failing-before case for G12 and the invariants checked after easing.
 */
export function test_engine_motion_trajectory(): void {
  const findings: string[] = [];
  function close(a: number, b: number, eps: number, what: string): void {
    if (!nclose(a, b, eps)) findings.push(`${what}: ${a}, not ${b}`);
  }
  function plan(
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  ): IAutoMovieMotionTrajectory.IPlan {
    const result: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
    if (!result.success) throw new Error(`${result.axis}: ${result.reason}`);
    return result.plan;
  }
  function heading(state: IAutoMovieMotionTrajectory.IState): number {
    const q: IAutoMovieQuaternion = state.placement.rotation;
    return (2 * Math.atan2(q.y, q.w) * 180) / Math.PI;
  }
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 10 },
      { kind: "turn", radius: 8, angle: 90 },
      { kind: "straight", length: 10 },
    ],
    cruise: 3,
    acceleration: 1,
    deceleration: 1,
  };

  // 1. The step G12 names.
  const stepped: IAutoMovieMotionTrajectory.IPlan = plan(trajectory);
  if (stepped.steps.length !== 2)
    findings.push(`${stepped.steps.length} steps, not 2`);
  else {
    close(stepped.steps[0]!.before, 0, 0, "step before");
    close(stepped.steps[0]!.after, 1 / 8, 0, "step after");
    close(stepped.steps[0]!.distance, 10, 0, "step distance");
  }
  const join: number = stepped.when(10);
  close(
    stepped.at(join + 1e-6).curvature - stepped.at(join - 1e-6).curvature,
    1 / 8,
    0,
    "an uneased join steps the curvature",
  );

  // 2. The transition.
  const eased: IAutoMovieMotionTrajectory.IPlan = plan({
    ...trajectory,
    transition: 4,
  });
  if (eased.steps.length !== 0) findings.push("an eased trajectory still steps");
  close(eased.length, stepped.length, 1e-12, "easing keeps the length");
  for (const [k, span] of eased.legSpans.entries())
    close(
      span.span,
      stepped.legSpans[k]!.span,
      1e-12,
      `leg ${k} keeps its length`,
    );
  close(
    heading(eased.at(eased.duration)),
    heading(stepped.at(stepped.duration)),
    1e-9,
    "easing keeps the heading change",
  );
  const bound: number = 1 / 8 / 4;
  for (let k: number = 1; k < 400; k++) {
    const t: number = (eased.duration * k) / 400;
    const left: IAutoMovieMotionTrajectory.IState = eased.at(t - 1e-3 / 3);
    const right: IAutoMovieMotionTrajectory.IState = eased.at(t + 1e-3 / 3);
    const travelled: number = right.distance - left.distance;
    if (
      Math.abs(right.curvature - left.curvature) >
      bound * travelled * 1.001 + 1e-15
    )
      findings.push(`curvature jumps at ${t} s`);
    if (Math.abs(eased.at(t).curvatureRate) > bound * (1 + 1e-12))
      findings.push(`curvature turns too fast at ${t} s`);
  }
  if (eased.easements.length !== 4)
    findings.push(`${eased.easements.length} easements, not 4`);

  // 3. A clothoid against the Fresnel series.
  const R: number = 10;
  const L: number = 20;
  const spiral: IAutoMovieMotionTrajectory.IPlan = plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "clothoid", length: L, curvature: 1 / R }],
    cruise: 2,
    startSpeed: 2,
    endSpeed: 2,
  });
  const A: number = Math.sqrt(Math.PI * R * L);
  function fresnel(t: number): { C: number; S: number } {
    let C: number = 0;
    let S: number = 0;
    let factorial: number = 1;
    for (let n: number = 0; n < 30; n++) {
      // (π/2)^m t^(2m+1) / (m! (2m+1)), alternating in pairs, m = 2n for C and 2n + 1 for S.
      const m: number = 2 * n;
      factorial *= n === 0 ? 1 : (m - 1) * m;
      C +=
        ((-1) ** n * (Math.PI / 2) ** m * t ** (2 * m + 1)) /
        (factorial * (2 * m + 1));
      S +=
        ((-1) ** n * (Math.PI / 2) ** (m + 1) * t ** (2 * m + 3)) /
        (factorial * (m + 1) * (2 * m + 3));
    }
    return { C, S };
  }
  const { C, S }: { C: number; S: number } = fresnel(L / A);
  const end: IAutoMovieMotionTrajectory.IState = spiral.at(spiral.duration);
  close(end.placement.translation.x, A * S, 1e-12, "clothoid end X");
  close(end.placement.translation.z, A * C, 1e-12, "clothoid end Z");
  close(
    heading(end),
    ((L / (2 * R)) * 180) / Math.PI,
    1e-10,
    "clothoid end heading",
  );
  close(end.curvature, 1 / R, 1e-15, "clothoid end curvature");
  close(
    spiral.at(spiral.duration / 2).curvatureRate,
    1 / (R * L),
    1e-15,
    "clothoid rate",
  );

  // 4. Translation and mirror.
  const moved: IAutoMovieMotionTrajectory.IPlan = plan({
    ...trajectory,
    transition: 4,
    start: { x: 5, z: -3, heading: 0 },
  });
  const mirror: IAutoMovieMotionTrajectory.IPlan = plan({
    ...trajectory,
    transition: 4,
    legs: [
      { kind: "straight", length: 10 },
      { kind: "turn", radius: 8, angle: -90 },
      { kind: "straight", length: 10 },
    ],
  });
  for (let k: number = 0; k <= 30; k++) {
    const t: number = (eased.duration * k) / 30;
    const a: IAutoMovieVector3 = eased.at(t).placement.translation;
    const b: IAutoMovieVector3 = moved.at(t).placement.translation;
    const c: IAutoMovieVector3 = mirror.at(t).placement.translation;
    close(b.x - a.x, 5, 1e-12, `translated X at ${t}`);
    close(b.z - a.z, -3, 1e-12, `translated Z at ${t}`);
    close(c.x, -a.x, 1e-12, `mirrored X at ${t}`);
    close(c.z, a.z, 1e-12, `mirrored Z at ${t}`);
    close(
      mirror.at(t).curvature,
      -eased.at(t).curvature,
      0,
      `mirrored curvature at ${t}`,
    );
  }

  // 5. Knots and determinism.
  for (const p of [stepped, eased, spiral]) {
    if (p.knots[0] !== 0 || p.knots[p.knots.length - 1] !== p.duration)
      findings.push("knots do not span the trajectory");
    for (let k: number = 1; k < p.knots.length; k++)
      if (!(p.knots[k]! > p.knots[k - 1]!))
        findings.push("knots do not increase");
  }
  const times: number[] = [7.7, 0.4, 12.9, 3.3, 9.1];
  TestValidator.equals(
    "trajectory states read bit for bit in any order",
    times.map((t: number): IAutoMovieMotionTrajectory.IState => eased.at(t)),
    [...times]
      .reverse()
      .map((t: number): IAutoMovieMotionTrajectory.IState => eased.at(t))
      .reverse(),
  );

  // 6. Refusal and timed steps.
  const refused: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      ...trajectory,
      legs: [
        { kind: "straight", length: 1 },
        { kind: "turn", radius: 8, angle: 90 },
      ],
      transition: 4,
    });
  if (refused.success || refused.axis !== "trajectory.transition")
    findings.push("a transition longer than a leg was planned");
  else
    close(refused.feasible!.maximum!, 2, 0, "the longest transition that fits");
  const timed: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.timed([
      { seconds: 0, x: 0, z: 0 },
      { seconds: 1, x: 0, z: 2 },
      { seconds: 2, x: 2, z: 3 },
      { seconds: 3, x: 5, z: 3 },
    ]);
  if (!timed.success) findings.push("the timed trajectory was refused");
  else {
    if (timed.plan.steps.length === 0)
      findings.push("a timed trajectory hides its knot steps");
    for (const step of timed.plan.steps)
      if (step.before === step.after)
        findings.push(`a step at ${step.seconds} s does not step`);
  }

  TestValidator.equals(
    "trajectories lay and ease as their contract states",
    findings,
    [],
  );
}
