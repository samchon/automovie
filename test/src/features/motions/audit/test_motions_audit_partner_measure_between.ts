import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { AutoMovieMotionHumanAuditPartner } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditPartner";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * `AutoMovieMotionHumanAuditPartner.measure` with a limit bounds the depth
 * between its grid's instants, so a body that passes through another between
 * two instants is read; the grid alone read only its instants, and the farewell
 * check's verdict flipped with where its 24 Hz grid fell (campaign #4329).
 *
 * Scenarios, two average men in the quiet stance for 1 s read on a 4 Hz grid
 * (instants 0, 0.25, 0.5, 0.75 and 1 s), one standing still at the origin:
 *
 * 1. The other stands 2 m to one side until 0.25 s, sweeps straight across to 2 m
 *    on the other side by 0.5 s and stands there. At every grid instant the two
 *    stand 2 m apart, wider than two stances, so the grid alone reads nothing.
 * 2. With a 10 mm limit the same sweep is read where it passes: at 0.375 s the two
 *    stand in one place, as deep in each other as a quarter of the chest's
 *    depth at least (a probe on one trunk's surface lies half the chest's depth
 *    inside the other's coinciding trunk), read inside the interval.
 * 3. The same sweep 2 m to the side of the still body never brings their bounding
 *    spheres together, and the limit reads nothing either.
 * 4. The other stands 2 m to one side, steps straight in to stand in the still
 *    body's place at 0.375 s and straight back out by 0.5 s: at 0.25 and 0.5 s
 *    it stands in the same place, so the interval's chord shows it at rest. Its
 *    two half steps each travel 2 m, more than the chord by more than the
 *    limit, so the interval's travel is refined and the excursion read inside
 *    it, as deep as a quarter of the chest's depth at least.
 */
export async function test_motions_audit_partner_measure_between(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const still: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, stand.posture(body, { x: 0, y: 0, z: 0 }, 0)),
  );
  // The sweep: -2 m until 0.25 s, straight to +2 m by 0.5 s, then +2 m.
  function across(t: number): number {
    return t <= 0.25 ? -2 : t >= 0.5 ? 2 : -2 + 16 * (t - 0.25);
  }
  // The excursion: -2 m, straight to the origin at 0.375 s and back to -2 m
  // by 0.5 s.
  function inAndOut(t: number): number {
    return t <= 0.25 || t >= 0.5 ? -2 : -2 + 16 * Math.min(t - 0.25, 0.5 - t);
  }
  function motion(
    aside: number,
    path: (t: number) => number = across,
  ): IAutoMovieMotionHumanAuditMotion {
    return {
      duration: 1,
      segments: () => [],
      bones: (subject: string, t: number) =>
        subject === "a"
          ? still
          : new Map(
              [...still].map(
                ([name, bone]: [
                  AutoMovieHumanoidBone,
                  IAutoMovieResolvedBone,
                ]): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [
                  name,
                  {
                    ...bone,
                    worldPosition: AutoMovieEngineVector3.add(
                      bone.worldPosition,
                      { x: path(t), y: 0, z: aside },
                    ),
                  },
                ],
              ),
            ),
    };
  }
  const a: IAutoMovieMotionHumanAuditPartner.IPerson = { subject: "a", body };
  const b: IAutoMovieMotionHumanAuditPartner.IPerson = { subject: "b", body };

  // 1. The grid alone.
  TestValidator.predicate(
    "the grid alone reads nothing of a pass between its instants",
    AutoMovieMotionHumanAuditPartner.measure(motion(0), a, b, 4).worst.value ===
      0,
  );

  // 2. The limit reads the pass.
  const passed: IAutoMovieMotionHumanAuditPartner.IResult =
    AutoMovieMotionHumanAuditPartner.measure(motion(0), a, b, 4, 0.01);
  TestValidator.predicate(
    "a limit reads the pass between the instants",
    passed.worst.value > body.measure.chestDepth / 4 &&
      passed.worst.seconds > 0.25 &&
      passed.worst.seconds < 0.5 &&
      passed.pairs[0]!.depth === passed.worst.value,
  );

  // 3. A sweep that never meets.
  TestValidator.predicate(
    "a sweep that never meets reads nothing",
    AutoMovieMotionHumanAuditPartner.measure(motion(2), a, b, 4, 0.01).worst
      .value === 0,
  );

  // 4. An excursion within one grid step.
  const excursion: IAutoMovieMotionHumanAuditPartner.IResult =
    AutoMovieMotionHumanAuditPartner.measure(
      motion(0, inAndOut),
      a,
      b,
      4,
      0.01,
    );
  TestValidator.predicate(
    "a limit reads an excursion that leaves and returns within one step",
    excursion.worst.value > body.measure.chestDepth / 4 &&
      excursion.worst.seconds > 0.25 &&
      excursion.worst.seconds < 0.5,
  );
}
