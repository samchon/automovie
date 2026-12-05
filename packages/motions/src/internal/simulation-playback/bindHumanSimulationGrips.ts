import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { personContactSupport } from "../law/personContactSupport";
import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import type { IClock as IBindHumanSimulationGripsClock } from "./bind-human-simulation-grips/IClock";
import type { IGrip as IBindHumanSimulationGripsGrip } from "./bind-human-simulation-grips/IGrip";
import { places as placeHumanSimulationImpulsesPlaces } from "./place-human-simulation-impulses/places";
import { prepareCarrier as placeHumanSimulationImpulsesPrepareCarrier } from "./place-human-simulation-impulses/prepareCarrier";

/**
 * The grips one simulated performer holds on another inside a window, each as
 * the solver's collider relationship: a hand's contact window of kind `grip`
 * whose support is a person the window also simulates.
 *
 * The gripping hand's actuator chain is its upper arm, forearm and the segment
 * that carries the hand: the hand's own, or the forearm when the window welds
 * the hand into it (`weldHumanSimulationProfile`). The receiver is the
 * partner's segment that carries the gripped region or bone, the nearest
 * profile segment up the rig when the bone carries none. Of the hand's own
 * colliders, wherever they ride, and the receiver's, the pair nearest each
 * other in the sampled poses at the grip's first step is the pair bound, the
 * pair the authored grip actually closes.
 * Parameter performance: The performance the window samples.
 * Parameter members: The simulated performers, in the window's order.
 * Parameter clock: The window's first film second, interval count and rate.
 * Returns: The grips, in performer then placement order.
 * When a gripping arm has no actuator segment in the
 * profile.
 */
export function bindHumanSimulationGrips(
  performance: IAutoMovieMotionHumanPerformance.IView,
  members: readonly IHumanSimulationMember[],
  clock: IBindHumanSimulationGripsClock,
): IBindHumanSimulationGripsGrip[] {
  const gripping: readonly IGripping[] = members.map(prepareGripping);
  const grips: IBindHumanSimulationGripsGrip[] = [];
  for (const [gripper, own] of gripping.entries())
    for (const segment of performance.segments(own.member.subject))
      for (const window of segment.motion.contacts) {
        const support: IAutoMovieMotionHumanContactWindow.ISupport =
          window.support;
        if (
          window.kind !== "grip" ||
          support.kind !== "person" ||
          (window.part !== "leftHand" && window.part !== "rightHand")
        )
          continue;
        const { subject, body }: IHumanSimulationMember = own.member;
        const gripped: number = members.findIndex(
          (other: IHumanSimulationMember): boolean =>
            other.subject === support.subject,
        );
        if (gripped === -1 || support.subject === subject) continue;
        const partner: IGripping = gripping[gripped]!;
        const span: readonly [number, number] = steps(segment, window, clock);
        if (span[0] >= span[1]) continue;
        const arm: IArm = window.part === "leftHand" ? LEFT : RIGHT;
        for (const bone of arm.chain)
          if (own.places[AutoMovieEngineBoneIndex[bone]] === undefined)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: "window.subjects",
              value: subject,
              feasible: null,
              reason: `${subject}'s physical profile has no ${bone} segment for its grip on ${support.subject}`,
              fix: "simulate a body whose profile carries the arm's segments",
            });

        // The hand rides its carrier when the window welds it
        // (`weldHumanSimulationProfile`), so the chain ends at the carrier and
        // the bound collider is one of the hand's own, wherever it rides.
        const carried: AutoMovieHumanoidBone = own.carrier(arm.hand);
        const carriedIndex: number = AutoMovieEngineBoneIndex[carried];
        const chain: AutoMovieHumanoidBone[] = [
          ...arm.chain,
          ...(carried === arm.chain[0] || carried === arm.chain[1]
            ? []
            : [carried]),
        ];
        const destination: ReturnType<typeof personContactSupport> =
          personContactSupport(support);
        const held: AutoMovieHumanoidBone =
          destination.type === "region"
            ? partner.member.body.surfaces.regions[destination.region].bone
            : destination.bone;
        const receiver: AutoMovieHumanoidBone = partner.carrier(held);
        const first: readonly [string, string] = nearest(
          colliders(own, carried, span[0], (rider: number): boolean =>
            carried === arm.hand
              ? true
              : rides(body, rider < 0 ? carriedIndex : rider, arm.hand),
          ),
          colliders(partner, receiver, span[0], (): boolean => true),
        );
        grips.push({
          gripper,
          gripped,
          side: arm.side,
          chain,
          source: { bone: carried, shape: first[0] },
          target: { bone: receiver, shape: first[1] },
          start: span[0],
          end: span[1],
        });
      }
  return grips;
}

/**
 * The first step of a contact window inside the window's grid and the step
 * after its last; the two meet when it holds at none.
 */
function steps(
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionHumanContactWindow,
  clock: IBindHumanSimulationGripsClock,
): readonly [number, number] {
  const start: number = Math.max(
    segment.entryTime,
    segment.offset + window.start * segment.motion.end,
  );
  const end: number = Math.min(
    segment.end,
    segment.offset + window.end * segment.motion.end,
  );
  const first: number = Math.max(
    1,
    Math.ceil((start - clock.start) * clock.rate),
  );
  const after: number = Math.min(
    clock.count + 1,
    Math.ceil((end - clock.start) * clock.rate),
  );
  return [first, after];
}

/**
 * A performer with their profile's segments by bone.
 */
function prepareGripping(member: IHumanSimulationMember): IGripping {
  return {
    member,
    places: placeHumanSimulationImpulsesPlaces(member.profile),
    carrier: placeHumanSimulationImpulsesPrepareCarrier(
      member.body,
      member.profile,
    ),
  };
}

/**
 * Whether a bone is another one or lies below it.
 */
function rides(
  body: IAutoMovieMotionHumanBody,
  index: number,
  root: AutoMovieHumanoidBone,
): boolean {
  const { bone, parent }: IAutoMovieBone = body.bones[index]!;
  return (
    bone === root ||
    (parent !== null && rides(body, AutoMovieEngineBoneIndex[parent], root))
  );
}

/**
 * The colliders of a performer's segment at a step that `keep` admits by the
 * bone each came from.
 */
function colliders(
  { member, places }: IGripping,
  bone: AutoMovieHumanoidBone,
  step: number,
  keep: (rider: number) => boolean,
): IColliders {
  const { profile, riders, targets }: IHumanSimulationMember = member;
  const place: number = places[AutoMovieEngineBoneIndex[bone]]!;
  const own: readonly number[] = riders[place]!;
  return {
    pose: targets[step]![bone]!,
    shapes: profile.segments[place]!.shapes.filter(
      (
        _shape: IAutoMoviePhysicalProfile["segments"][number]["shapes"][number],
        i: number,
      ): boolean => keep(own[i]!),
    ),
  };
}

/**
 * The nearest pair of colliders of two segments in their sampled poses.
 */
function nearest(a: IColliders, b: IColliders): readonly [string, string] {
  let best: readonly [string, string] = ["", ""];
  let least: number = Infinity;
  for (const shapeA of a.shapes)
    for (const shapeB of b.shapes) {
      const distance: number = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
        shapeA,
        shapeB,
      )(a.pose, b.pose);
      if (distance < least) {
        least = distance;
        best = [shapeA.id, shapeB.id];
      }
    }
  return best;
}

/**
 * A simulated performer, as a grip reads it.
 */
interface IGripping {
  /** The performer. */
  member: IHumanSimulationMember;

  /** By the bone's index, the place of its segment in the profile. */
  places: readonly (number | undefined)[];

  /** The profile segment that carries a rig bone. */
  carrier: ReturnType<typeof placeHumanSimulationImpulsesPrepareCarrier>;
}

/**
 * A segment's colliders in its pose.
 */
interface IColliders {
  /** The segment's world frame. */
  pose: IAutoMovieRigidTransform;

  /** The colliders. */
  shapes: IAutoMoviePhysicalSegment["shapes"];
}

/**
 * A gripping arm's bones.
 */
interface IArm {
  /** The side. */
  side: AutoMovieHumanSide;

  /** The upper arm and the forearm. */
  chain: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone];

  /** The hand. */
  hand: AutoMovieHumanoidBone;
}

const LEFT: IArm = {
  side: "left",
  chain: ["leftUpperArm", "leftLowerArm"],
  hand: "leftHand",
};

const RIGHT: IArm = {
  side: "right",
  chain: ["rightUpperArm", "rightLowerArm"],
  hand: "rightHand",
};
