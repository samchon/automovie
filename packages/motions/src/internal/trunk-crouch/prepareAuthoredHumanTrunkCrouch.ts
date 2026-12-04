import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanTrunkKnee,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import type { IHumanTrunkPoseKneeAngles } from "../trunk-pose/IHumanTrunkPoseKneeAngles";
import { prepareHumanTrunkPoseKneeAngles } from "../trunk-pose/prepareHumanTrunkPoseKneeAngles";
import { humanTrunkPoseKneeInclineReach } from "../trunk-pose/humanTrunkPoseKneeInclineReach";
import { prepareReadHumanStance } from "../foot-support/prepareReadHumanStance";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkPoseKneeLegs } from "../trunk-pose/prepareHumanTrunkPoseKneeLegs";
import type { IInfluenceKeyTime } from "../trunk-authoring/IInfluenceKeyTime";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanTrunkLedInfluence } from "../trunk-authoring/prepareHumanTrunkLedInfluence";
import { admitHumanTrunkCrouchKnee } from "./admitHumanTrunkCrouchKnee";
import { prepareHumanTrunkCrouchLowering } from "./prepareHumanTrunkCrouchLowering";
import { prepareHumanTrunkCrouchBend } from "./prepareHumanTrunkCrouchBend";

/**
 * Lower the hips into a crouch over planted legs.
 *
 * Squat depth follows Escamilla (2001). Ankle dorsiflexion follows Hyodo
 * et al. (2017), and descent joint order follows Zawadka et al. (2020).
 *
 * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `depth` or `pitch`
 *   when it is negative (fix: give 0 or more); on `depth.degrees` when a knee
 *   depth is not positive (fix: give the knee's flexion in positive degrees),
 *   or when its thigh leaves the hip's flexion range no room, with `feasible`
 *   the deepest knee flexion the heels allow (fix: crouch less deep, or raise
 *   the heels with `heels: "up"`); on `back` or `legs` given with a knee
 *   depth, which places the hips by the legs' geometry and plants both (fix:
 *   omit them, or give the depth in metres).
 */
export function prepareAuthoredHumanTrunkCrouch<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { influence, variations } = prepareHumanTrunkLedInfluence(
    context,
    props,
    props.phases.influence(props),
  );
  const knee: IAutoMovieMotionHumanTrunkKnee | undefined =
    typeof props.depth === "number" ? undefined : props.depth;
  for (const [axis, value] of [
    ["depth", typeof props.depth === "number" ? props.depth : 0],
    ["pitch", props.pitch],
  ] as const)
    if (!(value >= 0))
      throw new AutoMovieMotionHumanRefusal({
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
      });
  if (knee !== undefined) admitHumanTrunkCrouchKnee(props, knee);
  const legs: readonly AutoMovieHumanSide[] = props.legs ?? ["left", "right"];
  // A knee depth's ankle, heel lift and joint timing are shared defaults,
  // read only for a knee depth.
  const lifted: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee?.heels === "up"
      ? AutoMovieMotionHumanDefaults.number(context, { key: "crouch.heel" })
      : undefined;
  const heel: number = lifted?.value ?? 0;
  const flexed: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee === undefined
      ? undefined
      : AutoMovieMotionHumanDefaults.number(context, { key: "crouch.ankle" });
  // The heel lift and the leg's angles of a knee depth, refused now: they
  // read the range table alone.
  const angles: IHumanTrunkPoseKneeAngles | undefined =
    knee === undefined || flexed === undefined
      ? undefined
      : prepareHumanTrunkPoseKneeAngles(
          flexed.value,
          "depth.degrees",
        )(knee.degrees, heel);
  const anklePeak: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee === undefined
      ? undefined
      : AutoMovieMotionHumanDefaults.number(context, {
          key: "crouch.anklePeak",
        });
  const pelvisPeak: IAutoMovieMotionHumanDefault.INumbered | undefined =
    knee === undefined
      ? undefined
      : AutoMovieMotionHumanDefaults.number(context, {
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
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const standing: IAutoMovieMotionHumanPosture = stance(influence.start);
  const lowered: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture =
    angles === undefined || peaks === undefined
      ? prepareHumanTrunkCrouchLowering(
          influence,
          prepareHumanTrunkPoseCrouch(
            {
              body: context.body,
              standing,
              depth: typeof props.depth === "number" ? props.depth : 0,
              pitch,
              back: props.back,
              legs,
            },
            null,
          ),
        )
      : prepareHumanTrunkCrouchBend(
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
  // The ankle and the pelvis peak early in the descent, at keys of their own.
  const early: readonly IInfluenceKeyTime[] =
    peaks === undefined
      ? []
      : [peaks.ankle, peaks.pelvis].map(
          (peak: number): IInfluenceKeyTime => ({
            type: "pass",
            time: influence.start + influence.rise * peak,
          }),
        );
  return prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      [...influenceKeyTimes(influence, false), ...early]
        .sort(
          (a: IInfluenceKeyTime, b: IInfluenceKeyTime): number =>
            a.time - b.time,
        )
        .filter(
          (
            key: IInfluenceKeyTime,
            i: number,
            keys: readonly IInfluenceKeyTime[],
          ): boolean => i === 0 || key.time > keys[i - 1]!.time,
        )
        .map((key: IInfluenceKeyTime): IHumanChangeKey => {
          const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
          return { ...key, beneath, changed: lowered(beneath, key.time) };
        }),
      influence.start,
      influence.end,
    ).filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.type !== "limb" ||
        legs.some((side) => track.limb === `${side}Leg`),
    ),
    // A metric crouch holds its fitted ankles on the entered ground.
    // Publish those plants for the span claimed by the crouch's leg tracks.
    contacts:
      knee === undefined &&
      context.carrier === undefined &&
      (context.beneath?.length ?? 0) === 0
        ? context.entry.supports.flatMap((support) =>
            support.kind === "plant" &&
            support.support.kind === "ground" &&
            legs.some(
              (side) =>
                context.entry.feet[side].planted &&
                support.part === `${side}Foot`,
            )
              ? [
                  {
                    ...support,
                    start: influence.start / props.phases.end,
                    end: influence.end / props.phases.end,
                  },
                ]
              : [],
          )
        : [],
    defaults: [lifted, flexed, anklePeak, pelvisPeak].flatMap(
      (read: IAutoMovieMotionHumanDefault.INumbered | undefined) =>
        read === undefined ? [] : [read.use],
    ),
    variations,
  });
}
