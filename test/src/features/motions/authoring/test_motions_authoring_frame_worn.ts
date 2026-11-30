import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";

/** The glove's frame in the right hand's posed frame, metres. */
const WEAR: IAutoMovieRigidTransform = {
  position: { x: 0.01, y: -0.06, z: 0.02 },
  rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, 15),
};

/** The pocket's frame in the glove's frame, metres. */
const POCKET: IAutoMovieRigidTransform = {
  position: { x: 0, y: -0.03, z: 0.05 },
  rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, -20),
};

/**
 * The frame owner reads a point of a worn prop on the wearing bone, through
 * the prop's wear offset and the site's frame on the prop, and refuses a prop
 * nobody wears or a site the prop cannot place.
 *
 * Scenarios:
 *
 * 1. A glove worn on the right hand, read at its pocket, is the hand's posed
 *    frame composed with the wear offset and the pocket's frame on the glove,
 *    at rest and with the arm raised: the frame follows the hand.
 * 2. Without a site the frame is the hand's composed with the wear offset.
 * 3. A shield worn on a partner's left forearm is read on the partner's pose.
 * 4. A glove a hand holds at the second, or one nobody wears, is refused on
 *    `target.prop` as `participant`; a site its reader cannot place is refused
 *    on `target.site` as `affordance`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the site, the origin, the partner's prop and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on contexts whose prop readers state a worn glove or shield.
 * @evidence contracts/development/testing.md#independent-expectations Each expected frame is the wearing bone's posed frame composed with the stated offsets by rigid-transform algebra.
 */
export async function test_motions_authoring_frame_worn(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const bones = (
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
    poseBones(body, resolveHumanPosture(body, posture));
  const compose = (
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(
      a.position,
      AutoMovieEngineQuaternion.rotateVector(a.rotation, b.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(a.rotation, b.rotation),
  });
  const placed = (
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieRigidTransform => {
    const b: IAutoMovieResolvedBone = bones(posture).get(bone)!;
    return { position: b.worldPosition, rotation: b.worldRotation };
  };
  const same = (
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
  ): boolean =>
    vclose(a.position, b.position, 1e-12) &&
    Math.abs(
      a.rotation.x * b.rotation.x +
        a.rotation.y * b.rotation.y +
        a.rotation.z * b.rotation.z +
        a.rotation.w * b.rotation.w,
    ) >
      1 - 1e-12;
  const glove: IAutoMovieMotionHumanProp = {
    subject: "glove",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() },
    points: {},
    worn: { subject: "a", bone: "rightHand", offset: WEAR },
  };
  const base: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { subject: "a", posture: rest },
  );
  // A reader whose displayed frame is anywhere: the pocket is read from it
  // relative to the glove, so only the relative frame matters.
  const shown: IAutoMovieRigidTransform = {
    position: { x: 0.3, y: 1.1, z: -0.2 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 40),
  };
  function reading(
    prop: IAutoMovieMotionHumanProp,
    extra: Pick<IAutoMovieMotionHumanPropReader, "holderAt"> = {},
    sites: boolean = true,
  ): IAutoMovieMotionHumanActionContext<object> {
    return {
      ...base,
      prop: (name: string): IAutoMovieMotionHumanPropReader =>
        name === prop.subject
          ? {
              prop,
              frame: () => shown,
              ...(sites
                ? {
                    site: (id: string): IAutoMovieRigidTransform => {
                      if (id !== "pocket") throw new Error(`no site ${id}`);
                      return compose(shown, POCKET);
                    },
                  }
                : {}),
              ...extra,
            }
          : base.prop(name),
    };
  }
  const context: IAutoMovieMotionHumanActionContext<object> = reading(glove);

  // 1. The pocket follows the hand.
  const raised: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: {
      ...rest.joints,
      rightUpperArm: [70, 20, 0],
      rightLowerArm: [60, 0, 0],
    },
  };
  TestValidator.predicate(
    "the pocket is the hand's frame with the wear offset and the pocket's",
    [rest, raised].every((posture: IAutoMovieMotionHumanPosture): boolean =>
      same(
        AutoMovieMotionHumanFrame.at(context, {
          target: { type: "worn", prop: "glove", site: "pocket" },
          seconds: 0.4,
          before: () => posture,
        }),
        compose(compose(placed(posture, "rightHand"), WEAR), POCKET),
      ),
    ),
  );

  // 2. The prop's origin.
  TestValidator.predicate(
    "without a site the frame is the hand's with the wear offset",
    same(
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "worn", prop: "glove" },
        seconds: 0.4,
        before: () => raised,
      }),
      compose(placed(raised, "rightHand"), WEAR),
    ),
  );

  // 3. A partner's shield.
  const partner: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 1, y: 0, z: 0.5 },
    -90,
  );
  const withPartner: IAutoMovieMotionHumanActionContext<object> = {
    ...motionActionContext(
      body,
      {},
      {
        subject: "a",
        posture: rest,
        partners: [
          {
            subject: "b",
            body,
            plan: syntheticHumanPlan({ duration: 2, posture: partner }),
          },
        ],
      },
    ),
  };
  const shield: IAutoMovieMotionHumanProp = {
    ...glove,
    subject: "shield",
    worn: { subject: "b", bone: "leftLowerArm", offset: WEAR },
  };
  TestValidator.predicate(
    "a partner's worn prop is read on the partner's pose",
    same(
      AutoMovieMotionHumanFrame.at(
        {
          ...withPartner,
          prop: (): IAutoMovieMotionHumanPropReader => ({
            prop: shield,
            frame: () => shown,
          }),
        },
        { target: { type: "worn", prop: "shield" }, seconds: 0.4 },
      ),
      compose(placed(partner, "leftLowerArm"), WEAR),
    ),
  );

  // 4. Refusals.
  const refused = (kind: string, axis: string, run: () => unknown): boolean => {
    try {
      run();
      return false;
    } catch (error: unknown) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === kind &&
        error.axis === axis
      );
    }
  };
  const { worn: _worn, ...loose } = glove;
  TestValidator.predicate(
    "a held or unworn prop and an unplaceable site are refused",
    refused("participant", "target.prop", () =>
      AutoMovieMotionHumanFrame.at(
        reading(glove, {
          holderAt: (): IAutoMovieMotionHumanPropReader.IHolder => ({
            subject: "a",
            side: "right",
          }),
        }),
        { target: { type: "worn", prop: "glove" }, seconds: 0.4 },
      ),
    ) &&
      refused("participant", "target.prop", () =>
        AutoMovieMotionHumanFrame.at(reading(loose), {
          target: { type: "worn", prop: "glove" },
          seconds: 0.4,
        }),
      ) &&
      refused("affordance", "target.site", () =>
        AutoMovieMotionHumanFrame.at(reading(glove, {}, false), {
          target: { type: "worn", prop: "glove", site: "pocket" },
          seconds: 0.4,
        }),
      ),
  );
}
