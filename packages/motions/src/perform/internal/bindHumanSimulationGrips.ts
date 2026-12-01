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
import { personContactSupport } from "../../law/internal/personContactSupport";
import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import { placeHumanSimulationImpulses } from "./placeHumanSimulationImpulses";

/*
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
  clock: bindHumanSimulationGrips.IClock,
): bindHumanSimulationGrips.IGrip[] {
  const gripping: readonly IGripping[] = members.map(prepareGripping);
  const grips: bindHumanSimulationGrips.IGrip[] = [];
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
        if (span[0] > span[1]) continue;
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
        const hand: readonly boolean[] = subtree(body, arm.hand);
        const destination: ReturnType<typeof personContactSupport> =
          personContactSupport(support);
        const held: AutoMovieHumanoidBone =
          destination.type === "region"
            ? partner.member.body.surfaces.regions[destination.region].bone
            : destination.bone;
        const receiver: AutoMovieHumanoidBone = partner.carrier(held);
        const first: readonly [string, string] = nearest(
          prepareColliders(own, carried, (rider: number): boolean =>
            carried === arm.hand
              ? true
              : hand[rider < 0 ? carriedIndex : rider] === true,
          )(span[0]),
          prepareColliders(partner, receiver, (): boolean => true)(span[0]),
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

/*
 * Companion types of bindHumanSimulationGrips.
 */
export namespace bindHumanSimulationGrips {
  /*
   * A window's grid: its first film second, interval count and intervals per
   * second.
   */
  export interface IClock {
    /*
     * First film second, step zero.
     */
    start: number;

    /*
     * Intervals in the window.
     */
    count: number;

    /*
     * Intervals per second.
     */
    rate: number;
  }

  /*
   * A collider on a segment, by bone and shape id.
   */
  export interface ICollider {
    /*
     * The segment's bone.
     */
    bone: string;

    /*
     * The shape's id within the segment.
     */
    shape: string;
  }

  /*
   * One grip of one simulated performer on another.
   */
  export interface IGrip {
    /*
     * The gripping performer's place among the simulated performers.
     */
    gripper: number;

    /*
     * The gripped performer's place among them.
     */
    gripped: number;

    /*
     * The gripping hand.
     */
    side: AutoMovieHumanSide;

    /*
     * The actuator chain, proximal to distal, ending at the segment carrying
     * the hand.
     */
    chain: AutoMovieHumanoidBone[];

    /*
     * The hand's collider, on the segment that carries it.
     */
    source: ICollider;

    /*
     * The partner's collider.
     */
    target: ICollider;

    /*
     * First step the grip holds.
     */
    start: number;

    /*
     * Last step the grip holds.
     */
    end: number;
  }
}

/*
 * The first and last steps of a contact window inside the window's grid; the
 * first exceeds the last when it holds at none.
 */
function steps(
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionHumanContactWindow,
  clock: bindHumanSimulationGrips.IClock,
): readonly [number, number] {
  const start: number = Math.max(
    segment.entryTime,
    segment.start + window.from * segment.motion.duration,
  );
  const end: number = Math.min(
    segment.end,
    segment.start + window.to * segment.motion.duration,
  );
  const first: number = Math.max(
    1,
    Math.ceil((start - clock.start) * clock.rate),
  );
  const last: number = Math.min(
    clock.count,
    Math.floor((end - clock.start) * clock.rate),
  );
  return [first, last];
}

/*
 * A performer with their profile's segments by bone.
 */
function prepareGripping(member: IHumanSimulationMember): IGripping {
  const places: (number | undefined)[] = [];
  member.profile.segments.forEach(
    ({ bone }: IAutoMoviePhysicalSegment, i: number): void => {
      places[AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone]] = i;
    },
  );
  return {
    member,
    places,
    carrier: placeHumanSimulationImpulses.prepareCarrier(
      member.body,
      member.profile,
    ),
  };
}

/*
 * By the bone's index, whether it is a bone or one below it.
 */
function subtree(
  body: IAutoMovieMotionHumanBody,
  root: AutoMovieHumanoidBone,
): readonly boolean[] {
  const below: boolean[] = [];
  const bones: AutoMovieHumanoidBone[] = [root];
  for (const bone of bones) {
    const index: number = AutoMovieEngineBoneIndex[bone];
    below[index] = true;
    bones.push(
      ...(body.topology.children[index] ?? []).map(
        (child: IAutoMovieBone): AutoMovieHumanoidBone => child.bone,
      ),
    );
  }
  return below;
}

/*
 * The colliders of a performer's segment that `keep` admits by the bone each
 * came from.
 */
function prepareColliders(
  { member, places }: IGripping,
  bone: AutoMovieHumanoidBone,
  keep: (rider: number) => boolean,
): (step: number) => IColliders {
  const { profile, riders, targets }: IHumanSimulationMember = member;
  const place: number = places[AutoMovieEngineBoneIndex[bone]]!;
  const own: readonly number[] = riders[place]!;
  const shapes: IColliders["shapes"] = profile.segments[place]!.shapes.filter(
    (
      _shape: IAutoMoviePhysicalProfile["segments"][number]["shapes"][number],
      i: number,
    ): boolean => keep(own[i]!),
  );
  return (step: number): IColliders => ({
    pose: targets[step]![bone]!,
    shapes,
  });
}

/*
 * The nearest pair of colliders of two segments in their sampled poses.
 */
function nearest(a: IColliders, b: IColliders): readonly [string, string] {
  let best: readonly [string, string] = ["", ""];
  let least: number = Infinity;
  for (const shapeA of a.shapes)
    for (const shapeB of b.shapes) {
      const distance: number = AutoMovieEnginePhysics.physicalShapePairDistance(
        a.pose,
        shapeA,
        b.pose,
        shapeB,
      );
      if (distance < least) {
        least = distance;
        best = [shapeA.id, shapeB.id];
      }
    }
  return best;
}

/*
 * A simulated performer, as a grip reads it.
 */
interface IGripping {
  /* The performer. */
  member: IHumanSimulationMember;

  /* By the bone's index, the place of its segment in the profile. */
  places: readonly (number | undefined)[];

  /* The profile segment that carries a rig bone. */
  carrier: ReturnType<typeof placeHumanSimulationImpulses.prepareCarrier>;
}

/*
 * A segment's colliders in its pose.
 */
interface IColliders {
  /* The segment's world frame. */
  pose: IAutoMovieRigidTransform;

  /* The colliders. */
  shapes: IAutoMoviePhysicalSegment["shapes"];
}

/*
 * A gripping arm's bones.
 */
interface IArm {
  /* The side. */
  side: AutoMovieHumanSide;

  /* The upper arm and the forearm. */
  chain: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone];

  /* The hand. */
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
