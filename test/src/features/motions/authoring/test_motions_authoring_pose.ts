import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../../../../packages/motions/src/posture/internal/humanPostureHeading";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The pose owner holds key postures and moves between them by the phases'
 * minimum-jerk path through them, adds angles over the posture before it, and places the
 * root rigidly along keys in the entry's frame.
 *
 * On a trained m-average performer standing at the origin facing +Z, over a
 * reach's phases (keys at `start`, `contact` and `end`):
 *
 * 1. Two key postures are held exactly at their instants; at the midpoint
 *    second between them, where the minimum-jerk share is one half, the
 *    root, the yaw and a joint each stand halfway.
 * 2. Three keys moving the root forward pass the middle key without stopping:
 *    the rate there is the same from either side and not zero, and the path
 *    is at rest only at the first and the last key.
 * 3. Keys refuse: one key on `keys`; an instant not after the one before on
 *    `keys[1].at`; a limb goal differing from the first key's on
 *    `keys[1].posture.limbs`.
 * 4. Added angles land on the posture before them; the part is one
 *    `layer`-stage modifier on the angles' channels.
 * 5. The root's keys in the entry frame: an identity key holds the entry's
 *    root and heading; a key 1 m forward and pitched 30 degrees places the
 *    root 1 m ahead with a pitch of 30; the midpoint second is halfway, 0.5 m
 *    and 15 degrees. The part is a primitive on the root and the trunk.
 * 6. An added neck flexion given as a skill range (10 degrees novice, 20
 *    elite, no scatter) adds 10 for a novice and 20 for an elite, reports the
 *    one reading, and replays for the same performer; a plain angle reports
 *    none.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the key interpolation, the refusals, the additive layer and the root's placement.
 * @evidence contracts/development/testing.md#behavioral-verification Builds pose parts through the owner and reads their writers' postures and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The midpoint values are the keys' means by the minimum-jerk profile's symmetry, and the root's placement is the entry frame composed with the key by hand.
 */
export async function test_motions_authoring_pose(): Promise<void> {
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
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  const start: number = phases.at("start");
  const contact: number = phases.at("contact");
  const middle: number = (start + contact) / 2;

  const low: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: AutoMovieEngineVector3.add(entry.root, { x: 0, y: -0.4, z: 0.2 }),
    yaw: entry.yaw + 40,
    joints: { ...entry.joints, spine: [30, 0, 0] },
  };
  const keyed: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanPose.keys(
    context,
    {
      phases,
      keys: [
        { at: "start", posture: entry },
        { at: "contact", posture: low },
      ],
    },
  );
  const write = (seconds: number): IAutoMovieMotionHumanPosture =>
    keyed.primitives[0]!.write(entry, seconds, before);
  const spine = (posture: IAutoMovieMotionHumanPosture): number =>
    posture.joints.spine?.[0] ?? 0;
  TestValidator.predicate(
    "keys are held at their instants and stand halfway at the midpoint",
    vclose(write(start).root, entry.root, 1e-12) &&
      vclose(write(contact).root, low.root, 1e-12) &&
      nclose(write(contact).yaw, low.yaw, 1e-12) &&
      vclose(
        write(middle).root,
        AutoMovieEngineVector3.lerp(entry.root, low.root, 0.5),
        1e-9,
      ) &&
      nclose(write(middle).yaw, entry.yaw + 20, 1e-9) &&
      nclose(spine(write(middle)), (spine(entry) + 30) / 2, 1e-9),
  );

  // Three keys moving the root on: the body passes the middle key without
  // stopping, its rate the same from either side and not zero.
  const end: number = phases.at("end");
  const through: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanPose.keys(
    context,
    {
      phases,
      keys: [
        { at: "start", posture: entry },
        {
          at: "contact",
          posture: {
            ...entry,
            root: AutoMovieEngineVector3.add(entry.root, { x: 0, y: 0, z: 0.5 }),
          },
        },
        {
          at: "end",
          posture: {
            ...entry,
            root: AutoMovieEngineVector3.add(entry.root, { x: 0, y: 0, z: 1.5 }),
          },
        },
      ],
    },
  );
  const z = (seconds: number): number =>
    through.primitives[0]!.write(entry, seconds, before).root.z;
  const h: number = 1e-5;
  const leftRate: number = (z(contact) - z(contact - h)) / h;
  const rightRate: number = (z(contact + h) - z(contact)) / h;
  TestValidator.predicate(
    "an interior key is passed at a continuous, non-zero rate; the ends are at rest",
    leftRate > 0.1 &&
      nclose(leftRate, rightRate, 1e-3) &&
      nclose((z(start + h) - z(start)) / h, 0, 1e-3) &&
      nclose((z(end) - z(end - h)) / h, 0, 1e-3),
  );

  function refusedOn(axis: string, build: () => unknown): boolean {
    const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      build,
    );
    return error?.kind === "parameter" && error.axis === axis;
  }
  TestValidator.predicate(
    "keys refuse one key, a falling instant and a moving limb goal",
    refusedOn("keys", () =>
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        keys: [{ at: "start", posture: entry }],
      }),
    ) &&
      refusedOn("keys[1].at", () =>
        AutoMovieMotionHumanPose.keys(context, {
          phases,
          keys: [
            { at: "contact", posture: entry },
            { at: "start", posture: low },
          ],
        }),
      ) &&
      refusedOn("keys[1].posture.limbs", () =>
        AutoMovieMotionHumanPose.keys(context, {
          phases,
          keys: [
            { at: "start", posture: entry },
            { at: "contact", posture: { ...low, limbs: {} } },
          ],
        }),
      ),
  );

  const added: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanPose.add(
    context,
    { phases, from: "start", to: "end", angles: { neck: [12, 0, 0] } },
  );
  const modifier: IAutoMovieMotionHumanModifier = added.modifiers[0]!;
  const layered: IAutoMovieMotionHumanPosture = modifier.write({
    posture: entry,
    seconds: contact,
    before,
  });
  TestValidator.predicate(
    "added angles land on the posture before them in one layer-stage modifier",
    nclose(
      (layered.joints.neck?.[0] ?? 0) - (entry.joints.neck?.[0] ?? 0),
      12,
      1e-12,
    ) &&
      modifier.stage === "layer" &&
      JSON.stringify(modifier.channels) === JSON.stringify(["head"]),
  );

  const pitched = humanPostureHeading({ yaw: 0, pitch: 30, roll: 0 });
  const placed: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanPose.root(
    context,
    {
      phases,
      keys: [
        {
          at: "start",
          root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        {
          at: "contact",
          root: { position: { x: 0, y: 0, z: 1 }, rotation: pitched },
        },
      ],
    },
  );
  const rooted = (seconds: number): IAutoMovieMotionHumanPosture =>
    placed.primitives[0]!.write(entry, seconds, before);
  // The entry frame: the entry's root and heading; its forward axis carries
  // the key's metre, and a pitch about its left axis adds to the entry's.
  const forward = AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading(entry),
    { x: 0, y: 0, z: 1 },
  );
  TestValidator.predicate(
    "the root's keys place it in the entry frame and move halfway at the midpoint",
    entry.roll === 0 &&
      vclose(rooted(start).root, entry.root, 1e-12) &&
      nclose(rooted(start).pitch, entry.pitch, 1e-9) &&
      vclose(
        rooted(contact).root,
        AutoMovieEngineVector3.add(entry.root, forward),
        1e-9,
      ) &&
      nclose(rooted(contact).pitch, entry.pitch + 30, 1e-6) &&
      vclose(
        rooted(middle).root,
        AutoMovieEngineVector3.add(
          entry.root,
          AutoMovieEngineVector3.scale(forward, 0.5),
        ),
        1e-9,
      ) &&
      nclose(rooted(middle).pitch, entry.pitch + 15, 1e-6) &&
      JSON.stringify(placed.primitives[0]!.channels) ===
        JSON.stringify(["root", "trunk"]),
  );

  const NOD: IAutoMovieMotionHumanVariation.IRange = {
    key: "test.nod",
    novice: 10,
    elite: 20,
    unit: "degrees",
    source: { type: "cited", citation: "a test range" },
  };
  const ranged = (level: "novice" | "elite") => {
    const part: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanPose.add(
      { ...context, skill: HumanSkill.resolve({ type: "level", level }, "unit") },
      { phases, from: "start", to: "end", angles: { neck: [NOD, 0, 0] } },
    );
    const written: IAutoMovieMotionHumanPosture = part.modifiers[0]!.write({
      posture: entry,
      seconds: contact,
      before: () => entry,
    });
    return {
      added: written.joints.neck![0] - (entry.joints.neck?.[0] ?? 0),
      variations: part.variations ?? [],
    };
  };
  const novice = ranged("novice");
  TestValidator.predicate(
    "a ranged angle is read at the performer's skill and reported; a plain one reports none",
    nclose(novice.added, 10, 1e-9) &&
      nclose(ranged("elite").added, 20, 1e-9) &&
      novice.variations.length === 1 &&
      novice.variations[0]!.key === "test.nod" &&
      JSON.stringify(ranged("novice")) === JSON.stringify(novice) &&
      added.variations === undefined,
  );
}
