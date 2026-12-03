import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorn,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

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
  const base: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
  );
  const rest: IAutoMovieMotionHumanPosture = base.entry.posture;
  const toPose: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const hand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(["rightHand"]);
  const forearm: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(["leftLowerArm"]);
  const wear: IAutoMovieRigidTransform = {
    position: { x: 0.01, y: -0.06, z: 0.02 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 0,
      z: 1,
    })(15),
  };
  const pocket: IAutoMovieRigidTransform = {
    position: { x: 0, y: -0.03, z: 0.05 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 1,
      y: 0,
      z: 0,
    })(-20),
  };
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
  const wornOn = (bone: IAutoMovieResolvedBone): IAutoMovieRigidTransform =>
    compose(
      { position: bone.worldPosition, rotation: bone.worldRotation },
      wear,
    );
  const same = (
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
  ): boolean =>
    vclose(a.position, b.position, 1e-12) &&
    qclose(a.rotation, b.rotation, 1e-12);
  const glove: IAutoMovieMotionHumanProp = {
    subject: "glove",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    worn: { subject: "a", bone: "rightHand", offset: wear },
  };
  // A reader whose displayed frame is anywhere: the pocket is read from it
  // relative to the glove, so only the relative frame matters.
  const shown: IAutoMovieRigidTransform = {
    position: { x: 0.3, y: 1.1, z: -0.2 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(40),
  };
  const shownPocket: IAutoMovieRigidTransform = compose(shown, pocket);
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
                    prepareSite: (id: string): (() => IAutoMovieRigidTransform) => {
                      if (id !== "pocket") throw new Error(`no site ${id}`);
                      return () => shownPocket;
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
  const raisedPose: IAutoMoviePose = toPose(raised);
  const raisedContext: IAutoMovieMotionHumanActionContext<object> = {
    ...context,
    entry: { ...context.entry, posture: raised, pose: raisedPose },
  };
  const restWear: IAutoMovieRigidTransform = wornOn(
    hand.map(toPose(rest))[AutoMovieEngineBoneIndex.rightHand]!,
  );
  const raisedWear: IAutoMovieRigidTransform = wornOn(
    hand.map(raisedPose)[AutoMovieEngineBoneIndex.rightHand]!,
  );
  const pocketTarget: IAutoMovieMotionFrameTargetWorn = {
    type: "worn",
    prop: "glove",
    site: "pocket",
  };
  const t: number = 0.4;
  TestValidator.predicate(
    "the pocket at rest is the hand's frame with both offsets",
    same(
      AutoMovieMotionHumanFrame.prepareAt(context, { target: pocketTarget })(t),
      compose(restWear, pocket),
    ),
  );
  TestValidator.predicate(
    "the pocket follows the raised hand with both offsets",
    same(
      AutoMovieMotionHumanFrame.prepareAt(raisedContext, {
        target: pocketTarget,
      })(t),
      compose(raisedWear, pocket),
    ),
  );

  // 2. The prop's origin.
  TestValidator.predicate(
    "without a site the frame is the hand's with the wear offset",
    same(
      AutoMovieMotionHumanFrame.prepareAt(raisedContext, {
        target: { type: "worn", prop: "glove" },
      })(t),
      raisedWear,
    ),
  );

  // 3. A partner's shield.
  const partner: IAutoMovieMotionHumanPosture = {
    ...rest,
    root: { x: 1, y: rest.root.y, z: 0.5 },
    yaw: -90,
    limbs: {},
  };
  const withPartner: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(
      body,
      {},
      {
        subject: "a",
        posture: rest,
        pose: base.entry.pose,
        partners: [
          {
            subject: "b",
            body,
            plan: { end: 2, events: [], contacts: [], posture: () => partner },
          },
        ],
      },
    );
  const shield: IAutoMovieMotionHumanProp = {
    ...glove,
    subject: "shield",
    worn: { subject: "b", bone: "leftLowerArm", offset: wear },
  };
  TestValidator.predicate(
    "a partner's worn prop is read on the partner's pose",
    same(
      AutoMovieMotionHumanFrame.prepareAt(
        {
          ...withPartner,
          prop: (): IAutoMovieMotionHumanPropReader => ({
            prop: shield,
            frame: () => shown,
          }),
        },
        { target: { type: "worn", prop: "shield" } },
      )(t),
      wornOn(
        forearm.map(toPose(partner))[AutoMovieEngineBoneIndex.leftLowerArm]!,
      ),
    ),
  );

  // 4. Refusals.
  const refused = (kind: string, axis: string, run: () => unknown): boolean => {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, run);
    return refusal?.kind === kind && refusal.axis === axis;
  };
  const { worn: _worn, ...loose } = glove;
  const gloveTarget: IAutoMovieMotionFrameTargetWorn = {
    type: "worn",
    prop: "glove",
  };
  const held: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(
      reading(glove, {
        holderAt: (
          seconds: number,
        ): IAutoMovieMotionHumanPropReader.IHolder | undefined =>
          seconds === t ? { subject: "a", side: "right" } : undefined,
      }),
      { target: gloveTarget },
    );
  const unworn: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(reading(loose), {
      target: gloveTarget,
    });
  const missingSite: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(reading(glove, {}, false), {
      target: pocketTarget,
    });
  TestValidator.predicate(
    "a held or unworn prop and an unplaceable site are refused",
    refused("participant", "target.prop", () => held(t)) &&
      refused("participant", "target.prop", () => unworn(t)) &&
      refused("affordance", "target.site", () => missingSite(t)),
  );
}
