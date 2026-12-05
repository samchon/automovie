import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropWear,
  IAutoMovieMotionPropWearLink,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanBinding } from "../../law/internal/admitHumanBinding";
import {
  prepareHumanLayerWindow,
} from "../../internal/performance-layers/prepareHumanLayerWindow";
import {
  prepareHumanPerformancePose,
} from "../../internal/human-performance-reading/prepareHumanPerformancePose";
import {
  prepareHumanPerformanceBones,
} from "../../internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  readHumanPerformancePerson,
} from "../../internal/human-performance-reading/readHumanPerformancePerson";
import { HumanSegmentClock } from "./HumanSegmentClock";
import type { IPreparedLimbGoal } from "../../internal/prepared-track-sampling/IPreparedLimbGoal";
import { composeHumanPerson } from "../../internal/frame-composition/composeHumanPerson";
import { prepareHumanBoundTarget } from "../../internal/human-performance-aim/prepareHumanBoundTarget";
import { prepareReadHumanGrips } from "../../internal/human-contact-windows/prepareReadHumanGrips";
import { prepareReadPosedLimb } from "../../internal/prepared-track-sampling/prepareReadPosedLimb";

/*
 * The bindings of a performance: each worn prop whose wear carries a link
 * (`IAutoMovieMotionPropWear.link`) holds the wearer's bound limbs where they
 * were when it went on, within the link's slack, until a later grip, wear or
 * mount takes the prop off. A binding is a layer on the wearer over that span,
 * so it comes in and goes out over an overlay's fade, and an action of the
 * wearer that grips or plants with a bound limb inside it is refused the way
 * any layer over a held limb is.
 */
export namespace HumanPerformanceBonds {
  /*
   * Add a binding layer to each wearer for every linked wear placed.
   * Parameter self: The placed performance, its schedule resolved.
   * When a link names both or neither end, has a bad
   * slack, or binds a bone outside the limbs or two bones of one limb.
   */
  export function attach(self: IAutoMovieMotionHumanPerformanceState): void {
    for (const person of self.people)
      for (const segment of [...person.segments, ...person.overlays])
        for (const wear of segment.motion.wears) {
          if (wear.link === undefined) continue;
          const from: number =
            segment.offset + wear.start * segment.motion.end;
          if (from < segment.entryTime || from >= segment.end) continue;
          const wearer: string = wear.wearer ?? person.performer.subject;
          const bound: IAutoMovieMotionHumanSegment.IPerson =
            readHumanPerformancePerson(self, wearer);
          const link: IAutoMovieMotionPropWearLink = admitHumanBinding.wear(
            wear.link,
          );
          const limbs: readonly IBound[] = admit(wearer, wear, link);
          const span: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
            prepareReadHumanGrips(self, wear.prop)().find(
              (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
                g.subject === wearer &&
                g.bone === wear.bone &&
                Math.abs(g.start - from) <= 1e-9,
            );
          // Placed as a scheduled layer, so a bound limb that an action
          // grips or plants with inside the binding is refused.
          bound.layers.push(
            prepareHumanLayerWindow(self, bound, {
              layer: layer(self, wearer, wear, link, limbs, from),
              start: from,
              // A binding no grip takes off holds to the film's end, not
              // fading out before it as a window ending there would.
              end: span?.end ?? Infinity,
              fade: HumanSegmentClock.FADE,
            }),
          );
          composeHumanPerson(bound);
        }
  }
}

/*
 * The limbs a link binds, refusing a malformed link.
 */
function admit(
  wearer: string,
  wear: IAutoMovieMotionPropWear,
  link: IAutoMovieMotionPropWearLink,
): readonly IBound[] {
  function refuse(
    axis: string,
    value: Refused,
    reason: string,
    fix: string,
  ): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      performer: wearer,
      axis: `wears.link.${axis}`,
      value,
      reason,
      fix,
    });
  }
  if (link.slack < 0)
    refuse(
      "slack",
      link.slack,
      "a binding's slack is a length of zero or more",
      "give the chain's or the rope's free length in metres",
    );
  const first: IBound =
    limbOf(wear.bone) ??
    refuse(
      "bone",
      wear.bone,
      `${wear.prop} is worn on ${wear.bone}, which no limb carries`,
      "bind a wrist, a forearm, an ankle or a shin",
    );
  if (link.type === "target") return [first];
  const second: IBound =
    limbOf(link.bone) ??
    refuse(
      "bone",
      link.bone,
      `${link.bone} lies on no limb`,
      "link a bone of another limb, such as the other wrist",
    );
  if (second.limb === first.limb)
    refuse(
      "bone",
      link.bone,
      `${wear.bone} and ${link.bone} lie on one limb`,
      "link a bone of another limb, such as the other wrist",
    );
  return [first, second];
}

/*
 * The limb that carries a bone, with its end and middle bones; none for the
 * trunk and the head.
 */
function limbOf(bone: AutoMovieHumanoidBone): IBound | undefined {
  switch (bone) {
    case "leftShoulder":
    case "leftUpperArm":
    case "leftLowerArm":
    case "leftHand":
      return { limb: "leftArm", end: "leftHand", middle: "leftLowerArm" };
    case "rightShoulder":
    case "rightUpperArm":
    case "rightLowerArm":
    case "rightHand":
      return { limb: "rightArm", end: "rightHand", middle: "rightLowerArm" };
    case "leftUpperLeg":
    case "leftLowerLeg":
    case "leftFoot":
    case "leftToes":
      return { limb: "leftLeg", end: "leftFoot", middle: "leftLowerLeg" };
    case "rightUpperLeg":
    case "rightLowerLeg":
    case "rightFoot":
    case "rightToes":
      return { limb: "rightLeg", end: "rightFoot", middle: "rightLowerLeg" };
    case "hips":
    case "spine":
    case "chest":
    case "upperChest":
    case "neck":
    case "head":
    case "leftEye":
    case "rightEye":
    case "jaw":
    case "leftThumbMetacarpal":
    case "leftThumbProximal":
    case "leftThumbDistal":
    case "leftIndexProximal":
    case "leftIndexIntermediate":
    case "leftIndexDistal":
    case "leftMiddleProximal":
    case "leftMiddleIntermediate":
    case "leftMiddleDistal":
    case "leftRingProximal":
    case "leftRingIntermediate":
    case "leftRingDistal":
    case "leftLittleProximal":
    case "leftLittleIntermediate":
    case "leftLittleDistal":
    case "rightThumbMetacarpal":
    case "rightThumbProximal":
    case "rightThumbDistal":
    case "rightIndexProximal":
    case "rightIndexIntermediate":
    case "rightIndexDistal":
    case "rightMiddleProximal":
    case "rightMiddleIntermediate":
    case "rightMiddleDistal":
    case "rightRingProximal":
    case "rightRingIntermediate":
    case "rightRingDistal":
    case "rightLittleProximal":
    case "rightLittleIntermediate":
    case "rightLittleDistal":
      return undefined;
  }
}

/*
 * A binding as a layer: each bound limb closed on one fixed place in a live
 * frame from when it went on, in the configuration it was bound in. Two limbs
 * of one body are kept in the frame of the bone they hang from, the chest for
 * arms and the hips for any leg, drawn together to the slack; a limb bound to a
 * target is kept at its offset from it, at most the slack long.
 */
function layer(
  self: IAutoMovieMotionHumanPerformanceState,
  wearer: string,
  wear: IAutoMovieMotionPropWear,
  link: IAutoMovieMotionPropWearLink,
  limbs: readonly IBound[],
  start: number,
): IAutoMovieMotionHumanLayer {
  const name: string = `bond:${wear.prop}`;
  return {
    name,
    channels: limbs.map((bound: IBound): Limb => bound.limb),
    prepare: (
      context: IAutoMovieMotionHumanLayer.IContext,
      window: IAutoMovieMotionHumanLayer.IWindow,
    ): IAutoMovieMotionHumanPreparedPart => {
      const bones: IAutoMovieResolvedBones =
        prepareHumanPerformanceBones(self, wearer)(start);
      const pose: IAutoMoviePose = prepareHumanPerformancePose(
        self,
        wearer,
      )(start);
      const goals: readonly IPreparedLimbGoal[] = limbs.map(
        (bound: IBound): IPreparedLimbGoal =>
          prepareReadPosedLimb(context.body, bound.limb)(
            bone(bones[
              AutoMovieEngineBoneIndex[
                context.body.chains[bound.limb]!.parent!
              ]
            ]!),
            pose,
          ),
      );
      const target: IAutoMovieMotionFrameTarget =
        link.type === "target"
          ? prepareHumanBoundTarget(link.target)(
              context.prepareAim(link.target)(start).point,
            )
          : { type: "link", link: carrier(limbs) };
      const frame: IAutoMovieRigidTransform =
        target.type === "link"
          ? bone(bones[AutoMovieEngineBoneIndex[carrier(limbs)]]!)
          : prepareBound(self, wearer, target)(start);
      const local: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
        AutoMovieEngineRigidTransform.prepareCompose(
          AutoMovieEngineRigidTransform.inverse(frame),
        );
      return prepareHumanPart({
        inputs: [
          {
            name,
            target,
          },
        ],
        tracks: prepareDrawn(link.slack)(
          goals.map(
            (goal: IPreparedLimbGoal): IAutoMovieRigidTransform =>
              local({ position: goal.position, rotation: goal.rotation }),
          ),
        ).map(
          (
            place: IAutoMovieRigidTransform,
            index: number,
          ): IAutoMovieMotionHumanPreparedLimb => ({
            type: "limb",
            start: window.start,
            end: window.end,
            limb: limbs[index]!.limb,
            input: name,
            position: prepareHumanCurve({
              type: "vector",
              keys: [{ type: "stop", time: 0, value: place.position }],
            }),
            rotation: prepareHumanCurve({
              type: "rotation",
              keys: [{ type: "stop", time: 0, value: place.rotation }],
            }),
            swivel: prepareHumanCurve({
              type: "scalar",
              keys: [{ type: "stop", time: 0, value: goals[index]!.swivel }],
            }),
            twist: prepareHumanCurve({
              type: "scalar",
              keys: [{ type: "stop", time: 0, value: goals[index]!.twist }],
            }),
          }),
        ),
      });
    },
  };
}

/*
 * The bone bound limbs hang from: the chest carries both arms, and a binding
 * with a leg hangs from the hips.
 */
function carrier(limbs: readonly IBound[]): AutoMovieHumanoidBone {
  return limbs.every(
    (bound: IBound): boolean =>
      bound.limb === "leftArm" || bound.limb === "rightArm",
  )
    ? "chest"
    : "hips";
}

/*
 * The bound ends in their frame, no further apart than the slack: two drawn
 * together about their middle, one drawn to its frame's origin.
 */
function prepareDrawn(
  slack: number,
): (
  places: readonly IAutoMovieRigidTransform[],
) => readonly IAutoMovieRigidTransform[] {
  return (
    places: readonly IAutoMovieRigidTransform[],
  ): readonly IAutoMovieRigidTransform[] => {
    const middle: IAutoMovieVector3 =
      places.length === 1
        ? AutoMovieEngineVector3.create()
        : AutoMovieEngineVector3.prepareLerp(
            places[0]!.position,
            places[1]!.position,
          )(0.5);
    const apart: number =
      places.length === 1
        ? AutoMovieEngineVector3.length(places[0]!.position)
        : AutoMovieEngineVector3.distance(
            places[0]!.position,
            places[1]!.position,
          );
    return apart <= slack
      ? places
      : places.map(
          (place: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
            position: AutoMovieEngineVector3.prepareLerp(
              middle,
              place.position,
            )(slack / apart),
            rotation: place.rotation,
          }),
        );
  };
}

/*
 * A bound target's frame as the binding goes on, read as the wearer's played
 * action reads its inputs (`AutoMovieMotionHumanFrame.at` on the segment
 * playing then, or the last one begun before), so the limb's offset from the
 * site is taken in the site's own frame and the limb does not step when the
 * site is turned.
 */
function prepareBound(
  self: IAutoMovieMotionHumanPerformanceState,
  wearer: string,
  target: IAutoMovieMotionFrameTarget,
): (t: number) => IAutoMovieRigidTransform {
  if (target.type === "world")
    return (): IAutoMovieRigidTransform => target.transform;
  const segments: readonly IAutoMovieMotionHumanSegment[] =
    readHumanPerformancePerson(self, wearer).segments;
  return (t: number): IAutoMovieRigidTransform => {
    const segment: IAutoMovieMotionHumanSegment | undefined =
      segments.find(
        (s: IAutoMovieMotionHumanSegment): boolean =>
          s.entryTime <= t && t < s.end,
      ) ??
      [...segments].reverse().find(
        (s: IAutoMovieMotionHumanSegment): boolean => s.offset <= t,
      );
    const context: IAutoMovieMotionHumanSegment["context"] =
      segment === undefined ? segments[0]!.context : segment.context;
    return AutoMovieMotionHumanFrame.prepareAt(context, { target })(
      t - context.offset,
    );
  };
}

/*
 * A posed bone's frame.
 */
function bone(posed: IAutoMovieResolvedBone): IAutoMovieRigidTransform {
  return { position: posed.worldPosition, rotation: posed.worldRotation };
}

/*
 * A value a refused link names.
 */
type Refused = string | number;

/*
 * A limb channel of the posture.
 */
type Limb = keyof IAutoMovieMotionHumanPosture["limbs"];

/*
 * A limb a binding holds: its channel and the bones that end and bend it.
 */
interface IBound {
  /*
   * The limb's channel.
   */
  limb: Limb;

  /*
   * The bone at its end: the hand or the foot, whose origin is the wrist or the
   * ankle.
   */
  end: AutoMovieHumanoidBone;

  /*
   * The bone at its middle joint: the forearm or the shin, whose origin is the
   * elbow or the knee.
   */
  middle: AutoMovieHumanoidBone;
}
