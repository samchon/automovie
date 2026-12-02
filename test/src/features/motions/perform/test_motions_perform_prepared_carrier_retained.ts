import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { drivenCarrierFixture } from "../../internal/fixtures/drivenCarrierFixture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A hand that closes during a shared path keeps the prop after the path ends.
 *
 * Scenarios:
 *
 * 1. On the shared interval the independent prop course controls its frame.
 * 2. At the exact stop the continuing grip takes the last driven frame. As
 *    the performer moves away, the prop keeps that hand-relative transform.
 * 3. Reading the carried frames backward and replaying the last one preserves
 *    the same result.
 * 4. With an exact displayed hand, each carried sample reads the requested
 *    posture once, including the first read after the drive stops.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the handoff instant, the moving holder and playback order.
 * @evidence contracts/development/testing.md#behavioral-verification Public performance reads exercise the authored shared path and count posture samples on a prepared fixed drive.
 * @evidence contracts/development/testing.md#independent-expectations The authored path, displayed wrist and analytic root displacement predict the frames. The sample clock predicts one posture read for exact-hand playback.
 */
export async function test_motions_perform_prepared_carrier_retained(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
  const yaw: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

  function stage(
    chain: AutoMovieMotionHumanChain,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "retained-carrier",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [prop],
      composition: chain.node,
    });
  }

  function frame(share: number): IAutoMovieRigidTransform {
    return {
      position: {
        x: 0.025 * share,
        y: prop.frame.position.y,
        z: prop.frame.position.z + 0.035 * share,
      },
      rotation: yaw(10 * share),
    };
  }

  const stop: number = 1.5;
  const end: IAutoMovieRigidTransform = frame(1);
  const held: AutoMovieMotionHumanPerformance = stage(
    AutoMovieMotionHumanChain.subject("actor")
      .play({
        name: "share-path",
        params: {},
        template(
          context: IAutoMovieMotionHumanActionContext,
        ): IAutoMovieMotionHumanPrepared {
          const phases: IAutoMovieMotionHumanPhases =
            AutoMovieMotionHumanPhases.sequence(context, {
              phases: [
                { name: "approach", length: 0.5, fixed: true },
                { name: "transfer", length: 1, fixed: true },
              ],
            });
          const base: IAutoMovieMotionHumanPreparedPart =
            AutoMovieMotionHumanBase.entered(context, { phases });
          const share: IAutoMovieMotionHumanPreparedPart =
            AutoMovieMotionHumanCustody.share(
              AutoMovieMotionHumanAuthoring.over(context, [base]),
              {
                phases,
                prop: prop.subject,
                frame: {
                  type: "world",
                  transform: {
                    position: { x: 0, y: 0, z: 0 },
                    rotation: AutoMovieEngineQuaternion.identity(),
                  },
                },
                holders: [{ side: "right", site: "right", start: "transfer" }],
                path: [
                  { time: "transfer", pose: frame(0) },
                  { time: "end", pose: end },
                ],
              },
            );
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base,
            parts: [share],
          });
        },
      })
      .play({
        name: "move-holder",
        params: {},
        template(
          context: IAutoMovieMotionHumanActionContext,
        ): IAutoMovieMotionHumanPrepared {
          const { translation, rotation } = context.entry.pose.root!;
          const { x, y, z } = translation;
          // An independent base track moves the holder after the handoff.
          return preparedMotion.of([
            {
              type: "root",
              start: 0,
              end: 1,
              position: {
                times: [0, 1],
                width: 3,
                degree: 1,
                coefficients: [x, 0.2, y, 0, z, 0],
              },
              rotation: {
                times: [0, 1],
                width: 4,
                degree: 0,
                coefficients: [0, 0, 0],
                origins: [rotation.x, rotation.y, rotation.z, rotation.w],
              },
            },
          ]);
        },
      }),
  );
  const propAt: (t: number) => IAutoMovieRigidTransform = held.prop(prop.subject);
  const bones: (t: number) => IAutoMovieResolvedBones = held.bones("actor");
  function wrist(t: number): IAutoMovieRigidTransform {
    const hand = bones(t)[AutoMovieEngineBoneIndex.rightHand]!;
    return { position: hand.worldPosition, rotation: hand.worldRotation };
  }
  const first: IAutoMovieRigidTransform = propAt(2.25);
  expectFrame("the drive keeps its midpoint", propAt(1), frame(0.5));
  expectFrame(
    "the independent path owns the instant before the stop",
    propAt(stop - 1e-9),
    end,
  );
  const contact: IAutoMovieVector3 = AutoMovieMotionHumanGrip.prepareAt(
    motionActionContext(body, {}, { props: [prop] }),
    {
      side: "right",
      target: { type: "site", entity: prop.subject, site: "right" },
    },
  )(0).goal.contact!;
  // This sample lies within one frame-rate differentiation step of the cut.
  const contactTime: number = stop - 1e-3;
  const palm: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
    wrist(contactTime),
  )(contact);
  const site: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
    propAt(contactTime),
  )(prop.affordances!.find(({ id }) => id === "right")!.frame.translation);
  const contactGap: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(palm, site),
  );
  const contactLimit: number = AutoMovieEngineFilmTolerance.SITE;
  TestValidator.predicate(
    `before the stop the hand still reads the driven prop (gap ${contactGap} m, limit ${contactLimit} m)`,
    contactGap <= contactLimit,
  );
  expectFrame("the retained hand takes the driven endpoint", propAt(stop), end);
  const relative: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(wrist(stop))(end);
  TestValidator.predicate(
    "the retained carrier moves with the independently moving holder",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(first.position, end.position),
    ) > 0.05,
  );
  for (const t of [2.25, 2, 1.75, stop + 1e-9]) {
    const actual: IAutoMovieRigidTransform = propAt(t);
    const expected: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(wrist(t))(relative);
    const gap: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(actual.position, expected.position),
    );
    TestValidator.predicate(
      `held frame at ${t} s keeps the driven endpoint's hand-relative seat (gap ${gap} m, axis limit 0.002 m)`,
      vclose(actual.position, expected.position, 0.002) &&
        qclose(actual.rotation, expected.rotation, 1e-5),
    );
  }
  expectFrame(
    "reading backward leaves the carried frame stable",
    propAt(2.25),
    first,
  );

  const reads: number[] = [];
  const driveEnd: number = 0.5;
  const speed: number = 0.2;
  const driveTarget: IAutoMovieRigidTransform = frame(0);
  const counted: AutoMovieMotionHumanPerformance = stage(
    AutoMovieMotionHumanChain.subject("actor").play({
      name: "drive-then-carry",
      params: {},
      template(context): IAutoMovieMotionHumanPrepared {
        const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
        return {
          ...preparedMotion.of([
            {
              type: "posture",
              name: "move-holder",
              slot: 0,
              start: 0,
              end: 1,
              over: false,
              channels: ["root"],
              driven: ["root"],
              read(t): IAutoMovieMotionHumanPosture {
                reads.push(t);
                return {
                  ...posture,
                  root: { ...posture.root, x: posture.root.x + speed * t },
                };
              },
            },
            {
              type: "prop",
              prop: prop.subject,
              start: 0,
              end: driveEnd,
              position: {
                times: [0, driveEnd],
                width: 3,
                degree: 0,
                coefficients: [driveTarget.position.x, driveTarget.position.y, driveTarget.position.z],
              },
              rotation: {
                times: [0, driveEnd],
                width: 4,
                degree: 0,
                coefficients: [0, 0, 0],
                origins: [0, 0, 0, 1],
              },
            },
          ]),
          holds: [{ side: "right", prop: prop.subject, start: 0.25 }],
          contacts: [
            {
              kind: "grip",
              part: "rightHand",
              start: 0.25,
              end: 1,
              support: {
                kind: "prop",
                subject: prop.subject,
                carries: false,
                followDisplayedHand: true,
              },
            },
          ],
        };
      },
    }),
  );
  const countedAt: (t: number) => IAutoMovieRigidTransform =
    counted.prop(prop.subject);
  expectFrame("the drive owns the stop frame", countedAt(driveEnd), driveTarget);
  for (const t of [0.875, 0.625, 0.875]) {
    const before: number = reads.length;
    const placed: IAutoMovieRigidTransform = countedAt(t);
    TestValidator.equals(`posture reads at ${t} s`, reads.slice(before), [t]);
    expectFrame(`retained frame at ${t} s`, placed, {
      position: {
        ...driveTarget.position,
        x: driveTarget.position.x + speed * (t - driveEnd),
      },
      rotation: driveTarget.rotation,
    });
  }
}

/** Compare a prepared rigid frame to an independently specified pose. */
function expectFrame(
  label: string,
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
): void {
  TestValidator.predicate(
    label,
    vclose(actual.position, expected.position, 1e-9) &&
      qclose(actual.rotation, expected.rotation, 1e-9),
  );
}
