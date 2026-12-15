import { AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareDirectPostureBones } from "../../body-kinematics/prepareDirectPostureBones";
import type { IEnteringFrame } from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareEnteringFrame } from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import { prepareMotionHumanAuditProbes } from "../../collider-audit/prepareMotionHumanAuditProbes";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import type { IPartnerOverlap } from "./IPartnerOverlap";

/**
 * Measure only the displayed arm at a scheduled sample.
 *
 * Both probe directions share a sphere test. The independent swept audit
 * needs clearance certificates between poses. This point query consumes only
 * probe depths, so it requests neither GJK distances nor per-probe room.
 */
export function preparePartnerOverlap(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  partner: IAutoMovieMotionHumanAuditTangleModel.IModel,
): (
  time: number,
  posture: IAutoMovieMotionHumanPosture,
  otherAt: (time: number) => IEnteringFrame,
) => IPartnerOverlap | undefined {
  type Part = IAutoMovieMotionHumanAuditTangleModel.IPart;
  type Depths = ReturnType<typeof prepareMotionHumanAuditProbes>;
  type Target = ReturnType<Depths>;
  const arm: readonly boolean[] = body.tangle.arms[side];
  const parts: Part[] = body.tangle.parts.filter(
    (_part: Part, i: number): boolean => arm[i]!,
  );
  const requested: AutoMovieHumanoidBone[] = parts.map((part: Part): AutoMovieHumanoidBone => part.bone);
  const bones: ReturnType<typeof prepareDirectPostureBones> = prepareDirectPostureBones(body, requested);
  const place: ReturnType<typeof prepareHumanCollidersPlaced> = prepareHumanCollidersPlaced(body, requested);
  const entering: ReturnType<typeof prepareEnteringFrame> = prepareEnteringFrame({ parts });
  function depths(part: Part): Depths {
    return prepareMotionHumanAuditProbes(part.shapes);
  }
  const own: Depths[] = parts.map(depths);
  const their: Depths[] = partner.parts.map(depths);
  return (
    time: number,
    posture: IAutoMovieMotionHumanPosture,
    otherAt: (time: number) => IEnteringFrame,
  ): IPartnerOverlap | undefined => {
    const mine: IEnteringFrame = entering(place(bones(posture)));
    const other: IEnteringFrame = otherAt(time);
    const targets: Target[] = [];
    let depth: number = AutoMovieCoreFilmTolerance.SELF;
    let performer: number = -1;
    let partnerPart: number = -1;
    let reverse: boolean = false;
    for (let i: number = 0; i < parts.length; ++i) {
      const a: Part = parts[i]!;
      let target: Target | undefined;
      for (let j: number = 0; j < their.length; ++j) {
        const b: Part = partner.parts[j]!;
        if (AutoMovieCoreVector3.distance(mine.centres[i]!, other.centres[j]!) >= a.radius + b.radius)
          continue;
        const forward: Target = targets[j] ??= their[j]!(other.placed[j]!);
        // Ties keep the original order: all arm probes in i,j order,
        // followed by all partner probes in j,i order.
        const intoPartner: number = forward(a.probes, mine.placed[i]!);
        if (intoPartner > depth || (intoPartner === depth && reverse)) {
          depth = intoPartner;
          performer = i;
          partnerPart = j;
          reverse = false;
        }
        target ??= own[i]!(mine.placed[i]!);
        const intoArm: number = target(b.probes, other.placed[j]!);
        if (intoArm > depth || (intoArm === depth && reverse && j < partnerPart)) {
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
      time, depth, partnerPart,
      from: reverse ? "partner" : "performer",
      pair: { a: reverse ? b : a, b: reverse ? a : b, depth, time: 0 },
    };
  };
}
