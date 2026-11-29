import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { humanPostureHeading } from "../../../../../packages/motions/src/posture/internal/humanPostureHeading";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A stated trunk lean tips the body above the hips along its direction by its
 * angle times the influence's weight, shared between the pelvis and the spine
 * as its share says, with the hips kept over the feet unless it shifts them.
 *
 * On a trained m-average performer standing at the origin facing +Z, over a
 * reach's phases from `start` to `end` with the default ramps (0.1 of the
 * window), read at `contact` on the plateau:
 *
 * 1. The `hips` share, 10 degrees forward, adds 10 to the pitch and nothing to
 *    the roll or the spinal joints, and leaves the hips' floor point where it
 *    stood.
 * 2. The `hips` share, 10 degrees at azimuth 90 (the performer's left), rolls
 *    by -10 and leaves the pitch; at azimuth -90 it rolls by +10, the mirror.
 * 3. The `rhythm` share, 20 degrees forward, gives the pelvis 0.64 of it
 *    (12.8 of pitch) and the spine the rest, 0.28 to 0.08 between the lumbar
 *    (5.6) and thoracic (1.6) flexion; 10 degrees back is a pelvic tilt alone
 *    (-10 of pitch, no flexion).
 * 4. The `spine` share, 6 degrees forward, leaves the pitch and flexes the
 *    lumbar and thoracic joints 0.28 to 0.08: 4.667 and 1.333.
 * 5. The influence weighs the lean: the window's opening second returns the
 *    posture unchanged, and the rise's midpoint gives half the pitch.
 * 6. A shift of 0.05 m carries the hips' floor point 0.05 m along the lean.
 * 7. A world target at +X, the performer's left, leans the body to the left
 *    (a roll of -10); with `away` it leans to the right (+10).
 * 8. A lean the spine takes part in reports the defaults
 *    `trunk.share.lumbar`, `trunk.share.thoracic` and `trunk.share.cervical`;
 *    a `hips` lean reports none.
 * 9. Reading the seconds in another order gives the same postures.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each share, the mirror, the weight, the shift, the target and the read order.
 * @evidence contracts/development/testing.md#behavioral-verification Builds lean parts through the owner and reads their primitives' postures.
 * @evidence contracts/development/testing.md#independent-expectations Each expected angle is the stated angle times the weight, split by the cited shares (0.64 pelvis; 0.28 and 0.08 spine) by hand; the azimuth's sine and cosine give the roll and the pitch.
 */
export async function test_motions_authoring_trunk_lean(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const contact: number = phases.at("contact");
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;

  function lean(
    props: Omit<
      IAutoMovieMotionHumanTrunk.ILean<IAutoMovieMotionHumanPhases.Instant>,
      "phases" | "from" | "to"
    >,
  ): (seconds: number) => IAutoMovieMotionHumanPosture {
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        from: "start",
        to: "end",
        ...props,
      });
    const primitive: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
    primitive.prepare?.(before);
    return (seconds: number): IAutoMovieMotionHumanPosture =>
      primitive.write(entry, seconds, before);
  }
  function flexion(
    posture: IAutoMovieMotionHumanPosture,
    bone: "spine" | "chest",
  ): number {
    return (posture.joints[bone]?.[0] ?? 0) - (entry.joints[bone]?.[0] ?? 0);
  }
  function hips(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        body.rest.get("hips")!,
      ),
    );
  }
  const heading = (azimuth: number): IAutoMovieMotionHumanTrunk.Toward => ({
    type: "heading",
    azimuth,
  });

  const forward: IAutoMovieMotionHumanPosture = lean({
    toward: heading(0),
    angle: 10,
    share: "hips",
  })(contact);
  TestValidator.predicate(
    "a forward hips lean pitches by its angle and keeps the hips' floor point",
    nclose(forward.pitch - entry.pitch, 10) &&
      nclose(forward.roll - entry.roll, 0) &&
      nclose(flexion(forward, "spine"), 0) &&
      nclose(flexion(forward, "chest"), 0) &&
      nclose(hips(forward).x, hips(entry).x) &&
      nclose(hips(forward).z, hips(entry).z),
  );

  const left: IAutoMovieMotionHumanPosture = lean({
    toward: heading(90),
    angle: 10,
    share: "hips",
  })(contact);
  const right: IAutoMovieMotionHumanPosture = lean({
    toward: heading(-90),
    angle: 10,
    share: "hips",
  })(contact);
  TestValidator.predicate(
    "a side lean rolls toward its side, and the other side mirrors it",
    nclose(left.roll - entry.roll, -10) &&
      nclose(left.pitch - entry.pitch, 0) &&
      nclose(right.roll - entry.roll, 10) &&
      nclose(right.pitch - entry.pitch, 0),
  );

  const rhythm: IAutoMovieMotionHumanPosture = lean({
    toward: heading(0),
    angle: 20,
  })(contact);
  const back: IAutoMovieMotionHumanPosture = lean({
    toward: heading(180),
    angle: 10,
  })(contact);
  TestValidator.predicate(
    "the rhythm gives the pelvis 0.64 forward and the spine the rest; back is a pelvic tilt",
    nclose(rhythm.pitch - entry.pitch, 12.8) &&
      nclose(flexion(rhythm, "spine"), 5.6) &&
      nclose(flexion(rhythm, "chest"), 1.6) &&
      nclose(back.pitch - entry.pitch, -10) &&
      nclose(flexion(back, "spine"), 0) &&
      nclose(flexion(back, "chest"), 0),
  );

  const spine: IAutoMovieMotionHumanPosture = lean({
    toward: heading(0),
    angle: 6,
    share: "spine",
  })(contact);
  TestValidator.predicate(
    "the spine share flexes the lumbar and thoracic joints 0.28 to 0.08",
    nclose(spine.pitch - entry.pitch, 0) &&
      nclose(flexion(spine, "spine"), (6 * 0.28) / 0.36) &&
      nclose(flexion(spine, "chest"), (6 * 0.08) / 0.36),
  );

  const weighed = lean({ toward: heading(0), angle: 10, share: "hips" });
  const rise: number = 0.1 * phases.duration;
  TestValidator.predicate(
    "the influence weighs the lean: none at the opening, half at the rise's midpoint",
    JSON.stringify(weighed(0)) === JSON.stringify(entry) &&
      nclose(weighed(rise / 2).pitch - entry.pitch, 5),
  );

  const shifted: IAutoMovieMotionHumanPosture = lean({
    toward: heading(0),
    angle: 4,
    share: "hips",
    shift: 0.05,
  })(contact);
  TestValidator.predicate(
    "a shift carries the hips' floor point along the lean",
    nclose(hips(shifted).z - hips(entry).z, 0.05) &&
      nclose(hips(shifted).x - hips(entry).x, 0),
  );

  const target: IAutoMovieMotionHumanTrunk.ITarget = {
    type: "target",
    target: {
      type: "world",
      transform: {
        position: { x: 1, y: 1, z: hips(entry).z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
  const toward: IAutoMovieMotionHumanPosture = lean({
    toward: target,
    angle: 10,
    share: "hips",
  })(contact);
  const away: IAutoMovieMotionHumanPosture = lean({
    toward: { ...target, away: true },
    angle: 10,
    share: "hips",
  })(contact);
  TestValidator.predicate(
    "a target at the performer's left leans to the left, and away to the right",
    nclose(toward.roll - entry.roll, -10, 1e-3) &&
      nclose(away.roll - entry.roll, 10, 1e-3),
  );

  const keys = (
    props: Omit<
      IAutoMovieMotionHumanTrunk.ILean<IAutoMovieMotionHumanPhases.Instant>,
      "phases" | "from" | "to"
    >,
  ): string[] =>
    AutoMovieMotionHumanTrunk.lean(context, {
      phases,
      from: "start",
      to: "end",
      ...props,
    }).defaults.map((use: IAutoMovieMotionHumanDefault.IUse): string => use.key);
  TestValidator.predicate(
    "a lean the spine takes part in reports the spine's shares; a hips lean reports none",
    JSON.stringify(keys({ toward: heading(0), angle: 10 })) ===
      JSON.stringify([
        "trunk.share.lumbar",
        "trunk.share.thoracic",
        "trunk.share.cervical",
      ]) &&
      keys({ toward: heading(0), angle: 10, share: "hips" }).length === 0,
  );

  const seconds: readonly number[] = [0.05, contact, phases.duration - 0.05];
  const ordered = lean({ toward: heading(30), angle: 12 });
  const first: string[] = seconds.map((s: number): string =>
    JSON.stringify(ordered(s)),
  );
  const second: string[] = [...seconds]
    .reverse()
    .map((s: number): string => JSON.stringify(ordered(s)))
    .reverse();
  TestValidator.equals("the postures do not depend on the read order", first, second);
}
