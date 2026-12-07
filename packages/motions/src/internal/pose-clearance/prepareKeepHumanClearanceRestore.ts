import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionChain,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IHumanChainPlaced } from "../limb-chain-placement/IHumanChainPlaced";
import { FORWARD } from "../reference-frames/FORWARD";
import { LEFT } from "../reference-frames/LEFT";
import { UP } from "../reference-frames/UP";
import { HUMAN_CLEARANCE_ROUNDS } from "./HUMAN_CLEARANCE_ROUNDS";
import type { IExternalSubject } from "./IExternalSubject";
import type { IMeasuredPlacement } from "./IMeasuredPlacement";
import type { IPrepareKeepHumanClearanceKeptChain as IKeptChain } from "./IPrepareKeepHumanClearanceKeptChain";
import type { IPrepareKeepHumanClearanceRestore as IRestore } from "./IPrepareKeepHumanClearanceRestore";
import type { IPrepareKeepHumanClearanceRestored as IRestored } from "./IPrepareKeepHumanClearanceRestored";
import type { IPrepareKeepHumanClearanceStopped as IStopped } from "./IPrepareKeepHumanClearanceStopped";
import { PREPARE_KEEP_HUMAN_CLEARANCE_SHIFT as SHIFT } from "./PREPARE_KEEP_HUMAN_CLEARANCE_SHIFT";
import { findLeastHumanClearance } from "./findLeastHumanClearance";

/**
 * Restore every pair to the given margin. An unresolved pair is returned to
 * the caller, which accepts an optional target only after every pair clears.
 */
export function prepareKeepHumanClearanceRestore(
  body: IAutoMovieMotionHumanActionContext["body"],
  margins: readonly number[],
  chains: readonly IKeptChain[],
  requested: readonly AutoMovieHumanoidBone[],
  work: IAutoMovieMotionHumanActionContext["work"],
): IRestore {
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (
    external: readonly (readonly (IExternalSubject | undefined)[])[],
    posture: IAutoMovieMotionHumanPosture,
  ): IRestored | IStopped => {
    let now: IAutoMovieMotionHumanPosture = posture;
    for (let round: number = 0; ; ++round) {
      // Only the bones measured and moved are fitted and posed.
      const bones: IAutoMovieResolvedBones = posed(resolve(now).pose);
      let worst:
        | {
            chain: IKeptChain;
            segments: readonly IMeasuredPlacement[];
            against: readonly IAutoMovieMotionHumanColliders.IFramed[];
            subject: number;
            external: IExternalSubject | undefined;
            short: number;
          }
        | undefined;
      for (let i: number = 0; i < chains.length; ++i) {
        const chain: IKeptChain = chains[i]!;
        const segments: readonly IMeasuredPlacement[] = chain.segments(bones);
        const subjects: readonly (IExternalSubject | undefined)[] = external[i]!;
        for (let j: number = 0; j < subjects.length; ++j) {
          const subject: IExternalSubject | undefined = subjects[j];
          const against: readonly IAutoMovieMotionHumanColliders.IFramed[] =
            subject?.framed ?? chain.own[j]!(bones);
          const distance: number = findLeastHumanClearance(
            segments,
            against,
            j,
            subject,
          );
          const short: number = margins[j]! - distance;
          if (short > SHIFT && (worst === undefined || short > worst.short))
            worst = {
              chain,
              segments,
              against,
              subject: j,
              external: subject,
              short,
            };
        }
      }
      if (worst === undefined) return { success: true, posture: now };
      const held: boolean = worst.chain.held(now);
      if (round >= HUMAN_CLEARANCE_ROUNDS || held)
        return {
          success: false,
          part: worst.chain.part,
          short: worst.short,
          reason: held ? "held" : "budget",
        };
      // The direction that opens the gap fastest: the distance's gradient under
      // a rigid shift of the part, by central differences.
      function shifted(axis: IAutoMovieVector3, sign: number): number {
        return findLeastHumanClearance(
          worst!.segments.map(
            (placed: IMeasuredPlacement): IMeasuredPlacement => ({
              ...placed,
              pose: {
                ...placed.pose,
                position: AutoMovieEngineVector3.add(
                  placed.pose.position,
                  AutoMovieEngineVector3.scale(axis, sign * SHIFT),
                ),
              },
            }),
          ),
          worst!.against,
          worst!.subject,
          worst!.external,
        );
      }
      // Central differences along the world axes: +X is LEFT, +Y UP, +Z FORWARD.
      const gradient: IAutoMovieVector3 = {
        x: shifted(LEFT, 1) - shifted(LEFT, -1),
        y: shifted(UP, 1) - shifted(UP, -1),
        z: shifted(FORWARD, 1) - shifted(FORWARD, -1),
      };
      if (AutoMovieEngineVector3.length(gradient) === 0)
        return {
          success: false,
          part: worst.chain.part,
          short: worst.short,
          reason: "gradient",
        };
      const away: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        gradient,
      );
      const placed: IHumanChainPlaced = worst.chain.place(now);
      const centre: IAutoMovieVector3 = worst.segments[0]!.pose.position;
      work?.({
        kind: "solve",
        operation: "AutoMovieEngineMotionChain.reach",
        command: "AutoMovieMotionHumanClearance.keep",
      });
      const reached: IAutoMovieMotionChain.IReachResult =
        worst.chain.reach()({
          base: placed.base,
          parent: placed.parent,
          target: AutoMovieEngineVector3.add(
            centre,
            AutoMovieEngineVector3.scale(away, worst.short + SHIFT),
          ),
        });
      now = worst.chain.write(now, placed, reached.rotations);
    }
  };
}
