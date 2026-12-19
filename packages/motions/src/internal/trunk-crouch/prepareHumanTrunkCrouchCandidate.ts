import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { defaultsNumber } from "../defaults/defaultsNumber";
import { prepareReadHumanStanceObservation } from "../foot-support/prepareReadHumanStanceObservation";
import { prepareTrunkHeadHangingArms } from "../head-placement/prepareTrunkHeadHangingArms";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { prepareHumanTrunkChange } from "../prepared-tracks/prepareHumanTrunkChange";
import { measureFrameTargetDistance } from "../reference-frames/measureFrameTargetDistance";
import { settleHumanQuantity } from "../seeded-variation/settleHumanQuantity";
import type { IInfluenceKeyTime } from "../trunk-authoring/IInfluenceKeyTime";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import { prepareHumanTrunkHeldPlants } from "../trunk-authoring/prepareHumanTrunkHeldPlants";
import { prepareHumanTrunkInfluence } from "../trunk-authoring/prepareHumanTrunkInfluence";
import { prepareHumanTrunkStanceKeys } from "../trunk-authoring/prepareHumanTrunkStanceKeys";
import { prepareInfluenceKeyWeight } from "../trunk-authoring/prepareInfluenceKeyWeight";
import type { IHumanTrunkPoseCrouchFit } from "../trunk-pose/IHumanTrunkPoseCrouchFit";
import type { IHumanTrunkPoseKneeAngles } from "../trunk-pose/IHumanTrunkPoseKneeAngles";
import { humanTrunkPoseKneeInclineReach } from "../trunk-pose/humanTrunkPoseKneeInclineReach";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkPoseKneeAngles } from "../trunk-pose/prepareHumanTrunkPoseKneeAngles";
import { prepareHumanTrunkPoseKneeLegs } from "../trunk-pose/prepareHumanTrunkPoseKneeLegs";
import type { IHumanTrunkCrouchCandidate } from "./IHumanTrunkCrouchCandidate";
import type { IHumanTrunkCrouchRoom } from "./IHumanTrunkCrouchRoom";
import { admitHumanTrunkCrouchKnee } from "./admitHumanTrunkCrouchKnee";
import { prepareHumanTrunkCrouchBend } from "./prepareHumanTrunkCrouchBend";
import { prepareHumanTrunkCrouchLowering } from "./prepareHumanTrunkCrouchLowering";
import { prepareHumanTrunkCrouchRetreat } from "./prepareHumanTrunkCrouchRetreat";
import { prepareHumanTrunkCrouchRoom } from "./prepareHumanTrunkCrouchRoom";

/**
 * Lower the hips into a crouch over planted legs.
 *
 * Squat depth follows Escamilla (2001). Ankle dorsiflexion follows Hyodo
 * et al. (2017), and descent joint order follows Zawadka et al. (2020).
 *
 * A depth in metres with no `back` moves the hips back by the least retreat
 * that keeps each planted ankle within its dorsiflexion range
 * (`prepareHumanTrunkCrouchRetreat`), the key needing the most per unit of the
 * influence's weight setting it; a crouch already within every range moves no
 * farther back.
 *
 * @returns The candidate or a finding of kind `parameter`: on `depth` or `pitch`
 *   when it is negative (fix: give 0 or more); on `depth` when a depth in
 *   metres still takes a planted leg's hip, knee or ankle past its flexion range
 *   over the flat feet (`prepareHumanTrunkCrouchRoom`), with `feasible` the
 *   deepest depth those feet allow at the hips' retreat (fix: crouch less deep, move the hips back,
 *   or give a knee depth); on `depth.degrees` when a knee depth is not
 *   positive (fix: give the knee's flexion in positive degrees), or when its
 *   thigh leaves the hip's flexion range no room, with `feasible` the deepest
 *   knee flexion the heels allow (fix: crouch less deep, or raise the heels
 *   with `heels: "up"`); on `back` or `legs` given with a knee depth, which
 *   places the hips by the legs' geometry and plants both (fix: omit them, or
 *   give the depth in metres).
 *
 * A crouch an act recruits for its arms (`occupied`, the arms the act moves)
 * keeps every other arm hanging as it did before the crouch, cleared of the
 * lowered body (`prepareTrunkHeadHangingArms`), as an authored lean does.
 */
export function prepareHumanTrunkCrouchCandidate<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
  occupied?: readonly AutoMovieHumanSide[],
): IAutoMovieResult<IHumanTrunkCrouchCandidate, IAutoMovieMotionError, null> {
  const timed: ReturnType<typeof prepareHumanTrunkInfluence> =
    prepareHumanTrunkInfluence(context, props);
  if (!timed.success) return timed;
  const { influence } = timed.value;
  const stated = typeof props.depth === "object" && "degrees" in props.depth
    ? props.depth : undefined;
  const degrees = stated !== undefined && typeof stated.degrees !== "number"
    ? settleHumanQuantity(context, "depth.degrees", stated.degrees)
    : undefined;
  if (degrees?.success === false) return withContactWarnings(degrees, timed);
  const variations = [...timed.value.variations, ...(degrees?.value.uses ?? [])];
  const knee = stated === undefined ? undefined : {
    ...stated,
    degrees: typeof stated.degrees === "number" ? stated.degrees : degrees!.value.value,
  };
  const measured = typeof props.depth === "object" && !("degrees" in props.depth)
    ? measureFrameTargetDistance(context, "depth", props.depth)
    : undefined;
  if (measured?.success === false) return withContactWarnings(measured, timed);
  const depth: number = typeof props.depth === "number" ? props.depth : measured?.value ?? 0;
  for (const [axis, value] of [
    ["depth", depth],
    ["pitch", props.pitch],
  ] as const)
    if (value < 0)
      return withContactWarnings(refuseHumanMotion({
        kind: "parameter",
        axis,
        value,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: axis === "depth" ? "m" : "degrees",
        },
        reason: `a crouch's ${axis} of ${value} is negative`,
        fix: "give a depth and an inclination of 0 or more",
      }, context.offset + influence.start), timed);
  if (knee !== undefined) {
    const admitted: ReturnType<typeof admitHumanTrunkCrouchKnee> =
      admitHumanTrunkCrouchKnee(props, knee, context.offset + influence.start);
    if (!admitted.success) return withContactWarnings(admitted, timed);
  }
  const legs: readonly AutoMovieHumanSide[] = props.legs ?? ["left", "right"];
  // A knee depth's ankle, heel lift and joint timing are shared defaults,
  // read only for a knee depth.
  const lifted: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee?.heels === "up"
      ? defaultsNumber(context, { key: "crouch.heel" })
      : undefined;
  const heel: number = lifted?.value ?? 0;
  const flexed: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee === undefined
      ? undefined
      : defaultsNumber(context, { key: "crouch.ankle" });
  // The heel lift and the leg's angles of a knee depth, refused now: they
  // read the range table alone.
  const bent: ReturnType<ReturnType<typeof prepareHumanTrunkPoseKneeAngles>> | undefined =
    knee === undefined || flexed === undefined
      ? undefined
      : prepareHumanTrunkPoseKneeAngles(
          flexed.value,
          "depth.degrees",
        )(knee.degrees, heel, context.offset + influence.start + influence.rise);
  if (bent?.success === false) return withContactWarnings(bent, timed);
  const angles: IHumanTrunkPoseKneeAngles | undefined = bent?.value;
  const anklePeak: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee === undefined
      ? undefined
      : defaultsNumber(context, {
          key: "crouch.anklePeak",
        });
  const pelvisPeak: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee === undefined
      ? undefined
      : defaultsNumber(context, {
          key: "crouch.pelvisPeak",
        });
  const peaks: { ankle: number; pelvis: number } | undefined =
    anklePeak === undefined || pelvisPeak === undefined
      ? undefined
      : { ankle: anklePeak.value, pelvis: pelvisPeak.value };
  const pitch: number =
    knee === undefined
      ? props.pitch
      : Math.min(props.pitch, humanTrunkPoseKneeInclineReach());
  const stance: ReturnType<typeof prepareReadHumanStanceObservation> =
    prepareReadHumanStanceObservation(context, props.phases.end);
  const initial: ReturnType<typeof stance> = stance(influence.start);
  if (!initial.success) return withContactWarnings(initial, timed, bent);
  const standing: IAutoMovieMotionHumanPosture = initial.value;
  // A depth in metres lowers the hips by it whatever the legs allow, so its
  // keys are checked against the planted legs' ranges below. A knee depth
  // places the hips by the legs' own geometry within those ranges.
  function fitted(back: number | undefined): IHumanTrunkPoseCrouchFit {
    return prepareHumanTrunkPoseCrouch(
      {
        body: context.body,
        standing,
        depth,
        pitch,
        back,
        legs,
      },
      null,
    );
  }
  let metric: IHumanTrunkPoseCrouchFit | undefined;
  let lowered: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture;
  if (angles === undefined || peaks === undefined) {
    metric = fitted(props.back);
    lowered = prepareHumanTrunkCrouchLowering(influence, metric);
  } else
    lowered = prepareHumanTrunkCrouchBend(
      influence,
      peaks,
      pitch,
      prepareHumanTrunkPoseKneeLegs({
        body: context.body,
        yaw: standing.yaw,
        heel,
        dorsiflexion: angles.dorsiflexion,
        shankTilt: angles.shankTilt,
        thighTilt: angles.thighTilt,
        standing,
      }),
    );
  // The ankle and the pelvis peak early in the descent and leave their peak
  // late in the ascent, at keys of their own.
  const early: readonly IInfluenceKeyTime[] =
    peaks === undefined
      ? []
      : [peaks.ankle, peaks.pelvis].flatMap(
          (peak: number): IInfluenceKeyTime[] => [
            {
              type: "pass",
              time: influence.start + influence.rise * peak,
            },
            {
              type: "pass",
              time: influence.end - influence.fall * peak,
            },
          ],
        );
  const times: IInfluenceKeyTime[] = [...influenceKeyTimes(influence, false), ...early]
    .sort((a: IInfluenceKeyTime, b: IInfluenceKeyTime): number => a.time - b.time)
    .filter(
      (
        key: IInfluenceKeyTime,
        i: number,
        all: readonly IInfluenceKeyTime[],
      ): boolean =>
        i === 0 || key.time > all[i - 1]!.time,
    );
  let keys: ReturnType<typeof prepareHumanTrunkStanceKeys> =
    prepareHumanTrunkStanceKeys(
      times,
      stance,
      influence.start,
      standing,
      lowered,
    );
  if (!keys.success) return withContactWarnings(keys, timed, bent, initial);
  if (metric !== undefined) {
    // Each key's hips against the planted legs' ranges. The refusal reports
    // the depth that brings the worst key's hips onto the first limit, at
    // that key's inclination.
    const roomOf: ReturnType<typeof prepareHumanTrunkCrouchRoom> =
      prepareHumanTrunkCrouchRoom(context.body, legs);
    const weightOf: (t: number) => number = prepareInfluenceKeyWeight(
      influence,
    );
    function worstOf(
      fit: IHumanTrunkPoseCrouchFit,
      read: readonly IHumanChangeKey[],
    ): { time: number; room: IHumanTrunkCrouchRoom } | undefined {
      let found: { time: number; room: IHumanTrunkCrouchRoom } | undefined;
      for (const key of read) {
        const room: IHumanTrunkCrouchRoom | undefined = roomOf(
          key.changed,
          fit.feet,
        );
        if (
          room !== undefined &&
          (found === undefined ||
          room.drop < found.room.drop)
        )
          found = { time: key.time, room };
      }
      return found;
    }
    let worst: { time: number; room: IHumanTrunkCrouchRoom } | undefined =
      worstOf(metric, keys.value);
    if (
      props.back === undefined &&
      worst !== undefined &&
      worst.room.drop < -AutoMovieCoreFilmTolerance.REFINEMENT
    ) {
      // No retreat is stated, so the hips take the least one that keeps every
      // planted ankle within its dorsiflexion range, scaled with the crouch's
      // weight: the key that needs the most per unit weight sets it.
      const retreatOf: ReturnType<typeof prepareHumanTrunkCrouchRetreat> =
        prepareHumanTrunkCrouchRetreat(context.body, legs);
      let displacement: number = 0;
      for (const key of keys.value) {
        const weight: number = weightOf(key.time);
        if (weight > 0)
          displacement = Math.max(
            displacement,
            retreatOf(key.changed, metric.feet) / weight,
          );
      }
      if (displacement > 0 && Number.isFinite(displacement)) {
        // The stance beneath each key is unchanged; only the change is
        // fitted again.
        metric = fitted(displacement);
        const moved: ReturnType<typeof prepareHumanTrunkCrouchLowering> =
          prepareHumanTrunkCrouchLowering(influence, metric);
        keys = {
          ...keys,
          value: keys.value.map(
            (key: IHumanChangeKey): IHumanChangeKey => ({
              ...key,
              changed: moved(key.beneath, key.time),
            }),
          ),
        };
        worst = worstOf(metric, keys.value);
      }
    }
    if (
      worst !== undefined &&
      worst.room.drop < -AutoMovieCoreFilmTolerance.REFINEMENT
    ) {
      const { depth }: IHumanTrunkPoseCrouchFit = metric;
      const weight: number = weightOf(worst.time);
      const maximum: number = weight > 0
        ? Math.min(depth, Math.max(0, depth + worst.room.drop / weight))
        : 0;
      return withContactWarnings(refuseHumanMotion({
        kind: "parameter",
        axis: "depth",
        value: depth,
        feasible: { kind: "range", minimum: 0, maximum, unit: "m" },
        reason: `a crouch ${depth.toFixed(3)} m deep takes the planted ${worst.room.side} ${worst.room.joint} past its range; over these feet the hips sink at most ${maximum.toFixed(3)} m`,
        fix: "crouch less deep, move the hips back with back, or give the depth as a knee flexion",
      }, context.offset + worst.time), timed, bent, initial, keys);
    }
  }
  if (occupied !== undefined) {
    const hang: ReturnType<typeof prepareTrunkHeadHangingArms> =
      prepareTrunkHeadHangingArms(context, occupied);
    keys = {
      ...keys,
      value: keys.value.map(
        (key: IHumanChangeKey): IHumanChangeKey => ({
          ...key,
          changed: hang(key.beneath, key.changed),
        }),
      ),
    };
  }
  const trunk: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: prepareHumanTrunkChange(keys.value, influence.start, influence.end),
    // A crouch holds its feet on the entered ground, a knee depth's lifted
    // heels rolling onto the balls.
    contacts: prepareHumanTrunkHeldPlants(context, {
      legs,
      influence,
      end: props.phases.end,
      rolls: heel > 0,
    }),
    defaults: [lifted, flexed, anklePeak, pelvisPeak].flatMap(
      (read: IAutoMovieMotionHumanDefault.INumbered | undefined) =>
        read === undefined ? [] : [read.use],
    ),
    variations,
  });
  const value: IHumanTrunkCrouchCandidate = {
    trunk,
    complete: (): IAutoMovieMotionHumanPreparedPart => ({
      ...trunk,
      tracks: prepareHumanChange(
        context, keys.value, influence.start, influence.end, trunk.tracks,
      ).filter(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type !== "limb" ||
          legs.some((side: AutoMovieHumanSide): boolean => track.limb === `${side}Leg`),
      ),
    }),
  };
  return withContactWarnings(
    { success: true, value },
    timed,
    bent,
    initial,
    keys,
  );
}
