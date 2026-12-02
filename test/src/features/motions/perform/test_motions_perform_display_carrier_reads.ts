import assert from "node:assert/strict";

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysicsCache,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * One authored pose supplies a display batch and all of its worn props.
 *
 * Scenarios:
 *
 * 1. Two different bone attachments share one posture evaluation with the
 *    explicit performer row or with each other in a prop-only demand.
 * 2. Seeking backward and reading the same second again evaluates once per
 *    call and reproduces both transforms, including quaternion signs.
 * 3. A prerecorded root shift affects the displayed person and leaves both
 *    props on their authored bones.
 * 4. A prop following the exact hand shares the current pose over its grip.
 *    After release it stays at the hand's earlier placement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared worn-prop read, seek replay, simulated root projection, and the exact-hand grip and release reads.
 * @evidence contracts/development/testing.md#behavioral-verification Binds public `frame` demands for a person with two worn props, reversed prop-only rows, and a separate recorded performer layer. An authored posture callback records every sample. Public `preparePerformer().prepareBones()` and `prop` supply comparison reads. A separate batch requests the person's pose with a token that follows the displayed right hand.
 * @evidence contracts/development/testing.md#independent-expectations Composes the authored head and chest world bones with their declared offsets, checking positions and signed quaternion components within 1e-9. The 1 m simulated root delta is supplied by the layer fixture. Props still use the authored bones. The batch exposes only the requested head or no person row. Each batch read at film seconds 0.75, 0.25 and 0.75 records exactly that one posture second on this one-second action. The token batch reads 0.5, then 0.875 and the 0.75 release, then 0.5 again. Its active and settled transforms are checked against standalone `prop` reads at 0.5 and 0.75.
 */
export async function test_motions_perform_display_carrier_reads(): Promise<void> {
  const subject: string = "actor";
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const authoredReads: number[] = [];
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const attachments = [
    {
      subject: "cap",
      bone: "head",
      offset: {
        position: { x: 0, y: 0.12, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: -1 },
      },
    },
    {
      subject: "badge",
      bone: "chest",
      offset: {
        position: { x: 0.05, y: 0, z: 0.16 },
        rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
      },
    },
  ] as const;
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "display-carrier-reads",
    performers: [
      {
        subject,
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [
      ...attachments.map(
        ({ subject: name, bone, offset }): IAutoMovieMotionHumanProp => ({
          subject: name,
          frame: identity,
          points: {},
          worn: { subject, bone, offset },
        }),
      ),
      { subject: "token", frame: identity, points: {} },
    ],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "stand",
      params: {},
      template(context): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "turn", length: 1, fixed: true }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: {
            ...AutoMovieMotionHumanBase.entered(context, { phases }),
            contacts: [
              {
                kind: "grip",
                part: "rightHand",
                start: 0.25,
                end: 0.75,
                support: {
                  kind: "prop",
                  subject: "token",
                  followDisplayedHand: true,
                },
              },
            ],
            tracks: [
              {
                type: "posture",
                name: "turn",
                slot: 0,
                start: 0,
                end: phases.end,
                over: false,
                channels: ["root"],
                driven: ["root"],
                read(t): IAutoMovieMotionHumanPosture {
                  authoredReads.push(t);
                  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
                  return {
                    ...entry,
                    root: { ...entry.root, x: t },
                    yaw: entry.yaw + 70 * t,
                  };
                },
              },
            ],
          },
          parts: [],
        });
      },
    }).node,
  };
  const authored: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance(input);
  const baked: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance(input, [
      {
        record: {
          window: { start: 0, end: 1, subjects: [subject] },
          mode: { kind: "simulated" },
          simulation: {
            input: {
              duration: 1,
              rate: 120,
              gravity: { x: 0, y: -9.81, z: 0 },
              floor: 0,
              floorBounds: {
                min: { x: -10, z: -10 },
                max: { x: 10, z: 10 },
                thickness: 1,
              },
              bodies: [],
              impulses: [],
              checkpointEvery: 120,
              yieldEvery: 120,
              maximumSteps: 120,
              maximumSegments: 1,
            },
            cache: new AutoMovieEnginePhysicsCache("carrier-reads", 120, 1),
            recomputedSteps: 0,
            tracking: [],
            trackingAt: () => [],
          },
        },
        owned: () => () => "dynamic",
        end: 1,
        last: true,
        performers: [
          {
            subject,
            profile: body.profile,
            frame: () => ({}),
            read(pose): IAutoMoviePose {
              const root: NonNullable<IAutoMoviePose["root"]> = pose.root!;
              return {
                ...pose,
                root: {
                  ...root,
                  translation: { ...root.translation, x: root.translation.x + 1 },
                },
              };
            },
          },
        ],
      },
    ]);
  const props: IAutoMovieMotionHumanPerformance.IDisplayedPropDemand[] =
    attachments.map(({ subject }) => ({ subject, frame: true }));
  const people: IAutoMovieMotionHumanPerformance.IDisplayedDemand[] = [
    { subject, pose: true, bones: ["head"] },
  ];
  const joint = authored.frame({ people, props });
  const held = authored.frame({
    people,
    props: [{ subject: "token", frame: true }],
  });
  const alone = authored.frame({ props: [...props].reverse() });
  const layered = baked.frame({ people, props });
  assert.ok(joint.success && held.success && alone.success && layered.success);
  const authoredBones = authored
    .preparePerformer(subject)
    .prepareBones(["head", "chest"]);
  const single = props.map(({ subject }) => authored.prop(subject));
  for (const t of [0.75, 0.25, 0.75]) {
    const bones: IAutoMovieResolvedBones = authoredBones(t);
    const expected = attachments.map(({ bone, offset }): IAutoMovieRigidTransform => {
      const { worldPosition, worldRotation } = bones[AutoMovieEngineBoneIndex[bone]]!;
      return {
        position: AutoMovieEngineVector3.add(
          worldPosition,
          AutoMovieEngineQuaternion.rotateVector(worldRotation, offset.position),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(worldRotation, offset.rotation),
        ),
      };
    });
    const standalone = single.map((read) => read(t));
    const combined = sampleOnce(joint.value, t);
    const propOnly = sampleOnce(alone.value, t);
    const simulated = sampleOnce(layered.value, t);
    assert.deepEqual(propOnly.people, []);
    assert.deepEqual(
      combined.people[0]!.bones!.flatMap((bone) => bone?.bone ?? []),
      ["head"],
    );
    assert.ok(
      nclose(
        simulated.people[0]!.pose!.root!.translation.x -
          combined.people[0]!.pose!.root!.translation.x,
        1,
        1e-9,
      ),
    );
    expected.forEach((frame, i) => {
      for (const actual of [
        combined.props[i]!.frame!,
        propOnly.props[attachments.length - i - 1]!.frame!,
        simulated.props[i]!.frame!,
        standalone[i]!,
      ]) {
        assertTransform(actual, frame);
      }
    });
  }

  const token = authored.prop("token");
  const inHand: IAutoMovieRigidTransform = token(0.5);
  const released: IAutoMovieRigidTransform = token(0.75);
  assert.ok(!vclose(inHand.position, released.position, 1e-3));
  const before: number = authoredReads.length;
  const carried = held.value(0.5);
  const settled = held.value(0.875);
  const replay = held.value(0.5);
  assert.deepEqual(authoredReads.slice(before), [0.5, 0.875, 0.75, 0.5]);
  for (const [actual, expected] of [
    [carried.props[0]!.frame!, inHand],
    [settled.props[0]!.frame!, released],
    [replay.props[0]!.frame!, inHand],
  ] as const)
    assertTransform(actual, expected);

  function sampleOnce(
    read: IAutoMovieMotionHumanPerformance.IDisplayReader,
    t: number,
  ): IAutoMovieMotionHumanPerformance.IDisplayBatch {
    const before: number = authoredReads.length;
    const sample: IAutoMovieMotionHumanPerformance.IDisplayBatch = read(t);
    assert.deepEqual(authoredReads.slice(before), [t]);
    return sample;
  }
}

/** Compare world position and signed quaternion components. */
function assertTransform(
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
): void {
  assert.ok(vclose(actual.position, expected.position, 1e-9));
  for (const axis of ["x", "y", "z", "w"] as const)
    assert.ok(nclose(actual.rotation[axis], expected.rotation[axis], 1e-9));
}
