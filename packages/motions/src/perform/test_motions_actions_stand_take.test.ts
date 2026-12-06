import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * A stand holds for its authored seconds, and refuses a hold that is not
 * positive on its `hold` parameter.
 *
 * Scenarios, a performer at the origin facing +Z on an m-average body:
 *
 * 1. A stand of 1.2 s plays one `stand` segment 1.2 s long.
 * 2. A stand of 0 s is refused as a `parameter` on `hold`.
 * 3. One occupied hand keeps its grip while the free arm still settles.
 * 4. Two occupied hands keep both grips while both feet remain planted.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names duration, refusal and the loaded stands.
 * @evidence contracts/development/testing.md#behavioral-verification Plays quiet stand with one and two held props and reads the motion tracks and displayed wrist-relative placements.
 * @evidence contracts/development/testing.md#independent-expectations A rigid grip preserves the prop transform measured in the opening displayed wrist frame within the film's site and attitude tolerances.
 */
export async function test_motions_actions_stand_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take = (
    hold: number,
    props: IAutoMovieMotionHumanProp[] = [],
  ): AutoMovieMotionHumanPerformance =>
    new AutoMovieMotionHumanPerformance({
      seed: "stand-take",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props,
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold },
      }).node,
    });

  const held: readonly IAutoMovieMotionHumanSegment[] = take(1.2).segments("a");
  TestValidator.equals(
    "stand segment",
    held.map((segment: IAutoMovieMotionHumanSegment) => [
      segment.name,
      Math.round((segment.end - segment.entryTime) * 1e6) / 1e6,
    ]),
    [["stand", 1.2]],
  );

  let refused: AutoMovieMotionHumanRefusal | undefined;
  try {
    take(0).segments("a");
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) refused = error;
    else throw error;
  }
  TestValidator.equals(
    "zero hold refused",
    refused === undefined ? undefined : [refused.kind, refused.axis],
    ["parameter", "hold"],
  );

  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const props: IAutoMovieMotionHumanProp[] = sides.map(
    (side): IAutoMovieMotionHumanProp => ({
      ...AutoMovieMotionHumanObject.prop(
        `${side}-ball`,
        AutoMovieArchetypeSphericalBall.create({ kind: "tennis" }),
        {
          type: "floor",
          at: { x: side === "left" ? 0.2 : -0.2, y: 0.9, z: 0.4 },
          yaw: 0,
        },
      ),
      held: { subject: "a", side, site: "grip" },
    }),
  );
  for (const loads of [props.slice(1), props]) {
    const performance: AutoMovieMotionHumanPerformance = take(1.2, loads);
    const segment: IAutoMovieMotionHumanSegment = performance.segments("a")[0]!;
    TestValidator.equals(
      "the quiet posture only drives free arms",
      segment.motion.tracks.flatMap((track) =>
        track.type === "joint" && /^(left|right)UpperArm$/.test(track.bone)
          ? [track.bone]
          : [],
      ),
      loads.length === 1 ? ["leftUpperArm"] : [],
    );
    TestValidator.equals(
      "both feet stay planted while carrying",
      segment.motion.contacts.map(({ part, kind }) => [part, kind]),
      [
        ["leftFoot", "plant"],
        ["rightFoot", "plant"],
      ],
    );
    for (const load of loads) {
      const hand = `${load.held!.side}Hand` as const;
      const wristAt: (t: number) => IAutoMovieResolvedBones = performance
        .preparePerformer("a")
        .prepareBones([hand]);
      const propAt: (t: number) => IAutoMovieRigidTransform = performance.prop(
        load.subject,
      );
      function relative(t: number): IAutoMovieRigidTransform {
        const wrist: IAutoMovieResolvedBone =
          wristAt(t)[AutoMovieEngineBoneIndex[hand]]!;
        return AutoMovieEngineRigidTransform.prepareRelative({
          position: wrist.worldPosition,
          rotation: wrist.worldRotation,
        })(propAt(t));
      }
      const opener: IAutoMovieRigidTransform = relative(0);
      for (const t of [0.19, 0.65, 1.2]) {
        const shown: IAutoMovieRigidTransform = relative(t);
        TestValidator.predicate(
          `${load.subject} keeps its grip at ${t} s`,
          AutoMovieEngineVector3.distance(opener.position, shown.position) <=
            AutoMovieEngineFilmTolerance.SITE &&
            AutoMovieEngineQuaternion.angle(opener.rotation, shown.rotation) <=
              (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
        );
      }
    }
  }
}
