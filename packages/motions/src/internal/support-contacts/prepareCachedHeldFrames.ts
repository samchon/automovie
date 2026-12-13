import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import type { IHold } from "../body-kinematics/prepare-support-held-frames/IHold";
import type { SurfacePoint } from "../body-kinematics/prepare-support-held-frames/SurfacePoint";
import { prepareDatum } from "../body-kinematics/prepare-support-held-frames/prepareDatum";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanLimbChain } from "../limb-chain-placement/humanLimbChain";
import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { PrepareSupportHeldFramesSocket } from "../locomotion/PrepareSupportHeldFramesSocket";
import type { SupportContactForm } from "./SupportContactForm";
import { prepareSupportContactForm } from "./prepareSupportContactForm";

/**
 * Plan-local deduplicated held-limb frame reader for `prepareSupportInterval`.
 *
 * Shares one posture resolver, one bone-frame reader, and per-posture swivel
 * seed maps across all intervals of a support plan so each interior key's
 * hinged-chain swivel seed (`prepareReadHumanLimbSeed`) is computed at most
 * once per limb instead of once per adjacent interval.
 */
export function prepareCachedHeldFrames(
  body: IAutoMovieMotionHumanBody,
  socket?: PrepareSupportHeldFramesSocket,
  demand?: ReadonlySet<AutoMovieHumanLimb>,
): (
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
  limbs: readonly IPrepareSupportHeldFramesHeld[],
) => IPrepareSupportHeldFramesHeldFrames[] {
  if (demand?.size === 0) return (): IPrepareSupportHeldFramesHeldFrames[] => [];
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const activeLimbs: readonly AutoMovieHumanLimb[] =
    demand === undefined
      ? (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const)
      : [...demand];
  const seedReaders: Partial<
    Record<AutoMovieHumanLimb, ReturnType<typeof prepareReadHumanLimbSeed>>
  > = {};
  const middlePlaces: Partial<Record<AutoMovieHumanLimb, number>> = {};
  const feet: Partial<
    Record<AutoMovieHumanLimb, { heel: SurfacePoint; ball: SurfacePoint }>
  > = {};
  const seedCache: Partial<
    Record<AutoMovieHumanLimb, Map<IAutoMovieMotionHumanPosture, IAutoMovieSwivelSeed | null>>
  > = {};
  for (const limb of activeLimbs) {
    seedReaders[limb] = prepareReadHumanLimbSeed(body, limb);
    seedCache[limb] = new Map();
    const middle: AutoMovieHumanoidBone = humanLimbChain(limb).lower;
    middlePlaces[limb] = body.skeleton.bones.findIndex(
      ({ bone }) => bone === middle,
    );
    if (limb !== "leftLeg" && limb !== "rightLeg") continue;
    const left: boolean = limb === "leftLeg";
    feet[limb] = {
      heel: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        left ? body.surfaces.sockets.heelLeft : body.surfaces.sockets.heelRight,
      ),
      ball: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        left ? body.surfaces.sockets.ballLeft : body.surfaces.sockets.ballRight,
      ),
    };
  }
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const frames: IHumanPoseBones = preparePoseBones(body);
  const poseCache: Map<IAutoMovieMotionHumanPosture, IAutoMoviePose> = new Map();
  const bonesCache: Map<IAutoMovieMotionHumanPosture, IAutoMovieResolvedBones> = new Map();

  function readPose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    let cached: IAutoMoviePose | undefined = poseCache.get(posture);
    if (cached === undefined) {
      cached = resolve(posture).pose;
      poseCache.set(posture, cached);
    }
    return cached;
  }
  function readBones(
    posture: IAutoMovieMotionHumanPosture,
    pose: IAutoMoviePose,
  ): IAutoMovieResolvedBones {
    let cached: IAutoMovieResolvedBones | undefined = bonesCache.get(posture);
    if (cached === undefined) {
      cached = frames(pose);
      bonesCache.set(posture, cached);
    }
    return cached;
  }
  function readSeed(
    limb: AutoMovieHumanLimb,
    posture: IAutoMovieMotionHumanPosture,
    pose: IAutoMoviePose,
  ): IAutoMovieSwivelSeed | null {
    const cache = seedCache[limb]!;
    if (cache.has(posture)) return cache.get(posture)!;
    const value: IAutoMovieSwivelSeed | null = seedReaders[limb]!(pose);
    cache.set(posture, value);
    return value;
  }

  return (a, b, limbs) => {
    if (limbs.length === 0) return [];
    const holds: readonly IHold[] = limbs.map(
      (held: IPrepareSupportHeldFramesHeld): IHold => {
        const contact: ReturnType<ReturnType<SupportContactForm>> = form(
          held.contact,
        )(held.at);
        return {
          held,
          target:
            contact.bearing !== undefined
              ? undefined
              : prepareDatum(contact.target),
        };
      },
    );
    const departed: IAutoMoviePose = readPose(a);
    const arrived: IAutoMoviePose = a === b ? departed : readPose(b);
    const before: IAutoMovieResolvedBones = readBones(a, departed);
    const after: IAutoMovieResolvedBones =
      a === b ? before : readBones(b, arrived);
    return holds.map(
      ({ held, target }: IHold): IPrepareSupportHeldFramesHeldFrames => {
        const { limb } = held;
        const a0: IAutoMovieResolvedBone = before[limb.endAt]!;
        const b0: IAutoMovieResolvedBone = after[limb.endAt]!;
        const fromSeed: IAutoMovieSwivelSeed | null = readSeed(
          limb.limb,
          a,
          departed,
        );
        const toSeed: IAutoMovieSwivelSeed | null =
          a === b ? fromSeed : readSeed(limb.limb, b, arrived);
        let seedFn: ((ratio: number) => IAutoMovieSwivelSeed) | undefined;
        if (fromSeed !== null && toSeed !== null) {
          const swivel: number = AutoMovieEngineMath.wrapDegrees(
            toSeed.swivel - fromSeed.swivel,
          );
          const turned: number = fromSeed.twist ?? 0;
          const twist: number = (toSeed.twist ?? 0) - turned;
          const mp: number = middlePlaces[limb.limb]!;
          const beforeBent: number = Math.abs(departed.joints[mp]?.flexion ?? 0);
          const afterBent: number = Math.abs(arrived.joints[mp]?.flexion ?? 0);
          const straight: number =
            fromSeed.branch === toSeed.branch || beforeBent + afterBent === 0
              ? Infinity
              : beforeBent / (beforeBent + afterBent);
          seedFn = (ratio: number): IAutoMovieSwivelSeed => ({
            swivel: fromSeed.swivel + swivel * ratio,
            branch: ratio < straight ? fromSeed.branch : toSeed.branch,
            twist: turned + twist * ratio,
          });
        }
        const held0: IPrepareSupportHeldFramesHeldFrames = {
          limb,
          elevated: target !== undefined,
          point: [{ ...a0.worldPosition }, { ...b0.worldPosition }],
          rotation: [{ ...a0.worldRotation }, { ...b0.worldRotation }],
          bend: [
            { ...before[limb.middleAt]!.worldPosition },
            { ...after[limb.middleAt]!.worldPosition },
          ],
          reference: [limb.reference(a), limb.reference(b)],
          seed: seedFn,
        };
        if (target === undefined && !limb.foot) return held0;

        let pivot: IAutoMovieVector3;
        if (target !== undefined) pivot = target.world(before);
        else {
          const named: ReturnType<PrepareSupportHeldFramesSocket> = socket?.(
            held.contact,
          );
          pivot =
            named === "heel"
              ? feet[limb.limb]!.heel(a0)
              : named === "ball"
                ? feet[limb.limb]!.ball(a0)
                : lowerSocket();
          function lowerSocket(): IAutoMovieVector3 {
            const heel: IAutoMovieVector3 = feet[limb.limb]!.heel(a0);
            const ball: IAutoMovieVector3 = feet[limb.limb]!.ball(a0);
            return heel.y <= ball.y ? heel : ball;
          }
        }
        const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(a0.worldRotation),
          AutoMovieEngineVector3.subtract(pivot, a0.worldPosition),
        );
        return {
          ...held0,
          pivot: {
            local,
            at: [
              { ...pivot },
              target === undefined
                ? AutoMovieEngineVector3.add(
                    b0.worldPosition,
                    AutoMovieEngineQuaternion.rotateVector(
                      b0.worldRotation,
                      local,
                    ),
                  )
                : target.world(after),
            ],
          },
        };
      },
    );
  };
}
