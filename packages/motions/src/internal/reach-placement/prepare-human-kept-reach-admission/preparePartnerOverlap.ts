import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareDirectPostureBones } from "../../body-kinematics/prepareDirectPostureBones";
import type { IEnteringFrame } from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareEnteringParts } from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringParts";
import { prepareMotionHumanAuditProbes } from "../../collider-audit/prepareMotionHumanAuditProbes";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import type { IPartnerOverlap } from "./IPartnerOverlap";

/**
 * Measure only the displayed arm at a scheduled sample.
 *
 * A gap or penetration can fail between probes, even for two parts
 * thinner than the skin allowance. Measure surviving shape pairs and keep
 * the original directional audit for probes that extend beyond the solids.
 */
export function preparePartnerOverlap(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  partner: IAutoMovieMotionHumanAuditTangleModel.IModel,
): (
  time: number,
  posture: IAutoMovieMotionHumanPosture,
  otherAt: (time: number) => IEnteringFrame,
  clearance?: number,
) => IPartnerOverlap | undefined {
  type Part = IAutoMovieMotionHumanAuditTangleModel.IPart;
  type Depths = ReturnType<typeof prepareMotionHumanAuditProbes>;
  type Target = ReturnType<Depths>;
  const arm: readonly boolean[] = body.tangle.arms[side];
  const parts: Part[] = body.tangle.parts.filter(
    (_part: Part, i: number): boolean => arm[i]!,
  );
  const requested: AutoMovieHumanoidBone[] = parts.map(
    (part: Part): AutoMovieHumanoidBone => part.bone,
  );
  const bones: ReturnType<typeof prepareDirectPostureBones> = prepareDirectPostureBones(
    body,
    requested,
  );
  const place: ReturnType<typeof prepareHumanCollidersPlaced> = prepareHumanCollidersPlaced(
    body,
    requested,
  );
  const entering: ReturnType<typeof prepareEnteringParts> = prepareEnteringParts(
    parts,
  );
  interface ITarget {
    limit: number;
    bind: Depths;
  }
  // A sphere or capsule's signed point distance is the distance to its
  // centre or axis minus its radius. Even a probe on the axis cannot sink
  // deeper. A thin part still contributes its probes in the other direction.
  function depths(part: Part): ITarget | undefined {
    let limit: number = 0;
    for (const shape of part.shapes) {
      if (shape.kind !== "sphere" && shape.kind !== "capsule") {
        limit = Infinity;
        break;
      }
      limit = Math.max(limit, shape.radius);
    }
    return limit <= AutoMovieCoreFilmTolerance.SELF
      ? undefined
      : { limit, bind: prepareMotionHumanAuditProbes(part.shapes) };
  }
  const own: (ITarget | undefined)[] = parts.map(depths);
  const their: (ITarget | undefined)[] = partner.parts.map(depths);
  type Distance = ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapePairDistance>;
  let distances: Map<number, Distance[]> | undefined;
  // When the arm part cannot receive a deeper probe, only the remaining
  // partner targets need a pair test. Keep their original profile indices.
  const receivers: number[] = [];
  for (let j: number = 0; j < their.length; ++j)
    if (their[j] !== undefined) receivers.push(j);
  return (
    time: number,
    posture: IAutoMovieMotionHumanPosture,
    otherAt: (time: number) => IEnteringFrame,
    clearance: number = 0,
  ): IPartnerOverlap | undefined => {
    const mine: IEnteringFrame = entering(place(bones(posture)));
    const other: IEnteringFrame = otherAt(time);
    const targets: Target[] = [];
    // Keep the solver's remaining millimetre visible to the interval
    // reader. Only a depth beyond the film limit is a violation.
    let depth: number = HUMAN_ARM_TRAJECTORY_DEPTH;
    let performer: number = -1;
    let partnerPart: number = -1;
    let reverse: boolean = false;
    for (let i: number = 0; i < parts.length; ++i) {
      const a: Part = parts[i]!;
      for (let j = 0; j < partner.parts.length; ++j) {
        const b: Part = partner.parts[j]!;
        if (AutoMovieCoreVector3.distance(mine.centres[i]!, other.centres[j]!) >=
            a.radius + b.radius + clearance - depth) continue;
        const key: number = i * partner.parts.length + j;
        let readers: Distance[] | undefined = distances?.get(key);
        if (readers === undefined) {
          readers = a.shapes.flatMap((first) => b.shapes.map((second) =>
            AutoMovieCorePhysics.preparePhysicalShapePairDistance(first, second),
          ));
          (distances ??= new Map()).set(key, readers);
        }
        for (const distance of readers) {
          const short: number = clearance -
            distance(mine.placed[i]!.pose, other.placed[j]!.pose, clearance - depth);
          if (!(short > depth)) continue;
          depth = short;
          performer = i;
          partnerPart = j;
          reverse = false;
        }
      }
      if (clearance > 0) continue;
      const armTarget: ITarget | undefined = own[i];
      let target: Target | undefined;
      const both: boolean = armTarget !== undefined && armTarget.limit >= depth;
      const count: number = both ? their.length : receivers.length;
      for (let k: number = 0; k < count; ++k) {
        const j: number = both ? k : receivers[k]!;
        const partnerTarget: ITarget | undefined = their[j];
        const forward: ITarget | undefined =
          partnerTarget !== undefined && partnerTarget.limit >= depth
            ? partnerTarget
            : undefined;
        if (
          forward === undefined &&
          (armTarget === undefined ||
          armTarget.limit < depth)
        )
          continue;
        const b: Part = partner.parts[j]!;
        if (
          AutoMovieCoreVector3.distance(mine.centres[i]!, other.centres[j]!) >=
          a.radius + b.radius
        )
          continue;
        // Ties keep the original order: all arm probes in i,j order,
        // followed by all partner probes in j,i order.
        if (forward !== undefined) {
          const read: Target = targets[j] ??= forward.bind(other.placed[j]!);
          const intoPartner: number = read(a.probes, mine.placed[i]!, depth);
          if (intoPartner > depth || (intoPartner === depth && reverse)) {
            depth = intoPartner;
            performer = i;
            partnerPart = j;
            reverse = false;
          }
        }
        if (armTarget === undefined || armTarget.limit < depth) continue;
        target ??= armTarget.bind(mine.placed[i]!);
        const intoArm: number = target(b.probes, other.placed[j]!, depth);
        if (
          intoArm > depth ||
          (intoArm === depth &&
          reverse &&
          j < partnerPart)
        ) {
          depth = intoArm;
          performer = i;
          partnerPart = j;
          reverse = true;
        }
      }
    }
    if (performer === -1) return undefined;
    const a: AutoMovieHumanoidBone = parts[performer]!.bone;
    const b: AutoMovieHumanoidBone = partner.parts[partnerPart]!.bone;
    return {
      time,
      depth,
      partnerPart,
      from: reverse ? "partner" : "performer",
      pair: { a: reverse ? b : a, b: reverse ? a : b, depth, time: 0 },
    };
  };
}
