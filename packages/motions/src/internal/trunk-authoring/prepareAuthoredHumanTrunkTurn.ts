import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import type { IHumanTrunkPoseSpinal } from "../trunk-pose/IHumanTrunkPoseSpinal";
import { prepareHumanTrunkPoseTwistRoom } from "../trunk-pose/prepareHumanTrunkPoseTwistRoom";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTrunkPoseTwist } from "../trunk-pose/prepareHumanTrunkPoseTwist";
import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanJointChange } from "../prepared-tracks/prepareHumanJointChange";
import type { IAuthoredHumanTrunkDirection } from "./IAuthoredHumanTrunkDirection";
import { prepareAuthoredHumanTrunkDirection } from "./prepareAuthoredHumanTrunkDirection";

/**
 * Turns the trunk about the vertical by a yaw, or toward a target.
 *
 * Use it for a twist of the trunk over planted feet: a wind-up, a turn toward
 * a neighbour, the trunk's part of a throw. For a turn of the whole body on
 * its feet use a step; for a gaze that recruits the trunk as it needs, use
 * `AutoMovieMotionHumanLook.at`.
 *
 * The yaw is a twist shared by the lumbar and thoracic joints in the
 * defaults' `trunk.twist.lumbar` and `trunk.twist.thoracic` shares, each
 * within its range; where one reaches its range, the other takes the rest. A
 * target's yaw is the azimuth of its origin from the hips' facing, read on
 * the posture at the window's opening when `frozen` and at every second when
 * `live`. With `righting`, the neck and the head take the turn back within
 * their ranges, half each, so the head keeps facing where it did (the
 * head-righting reflex).
 *
 * The part adds joint tracks on the trunk, and on the neck and head with
 * `righting`. The base retains its foot motion and contacts. The part
 * reports the two twist shares it read and names no events.
 *
 * @param context The occurrence's context.
 * @param props The phases, the window, the yaw or target and the righting.
 * @returns The part.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on `by.degrees` or
 *   `by.target` when the lumbar and thoracic joints cannot take the yaw from
 *   the posture at the window's opening, with `feasible` the yaw they take on
 *   that side (fix: turn less, or turn the feet with a step first).
 */
export function prepareAuthoredHumanTrunkTurn<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ITurn<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const righting: boolean = props.righting ?? false;
  const postureAt: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const opening: IAutoMovieMotionHumanPosture = postureAt(influence.start);
  const direction: IAuthoredHumanTrunkDirection = prepareAuthoredHumanTrunkDirection(
    context,
    props.by.type === "yaw" ? undefined : props.by,
    opening,
    influence.start,
  );
  // The turn's split between the lumbar and the thoracic spine.
  const lumbar: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, {
      key: "trunk.twist.lumbar",
    });
  const thoracic: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, {
      key: "trunk.twist.thoracic",
    });
  const weights: IHumanTrunkPoseSpinal = {
    lumbar: lumbar.value,
    thoracic: thoracic.value,
    cervical: 0,
  };
  const degrees: number | undefined =
    props.by.type === "yaw" ? props.by.degrees : undefined;
  const yaw: IAuthoredHumanTrunkDirection["azimuth"] =
    degrees === undefined ? direction.azimuth : (): number => degrees;
  const asked: number = yaw(opening, influence.start) * influence.peak;
  const room: number = prepareHumanTrunkPoseTwistRoom(body, weights)(
    opening,
    Math.sign(asked),
  );
  if (Math.abs(asked) > room)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: props.by.type === "yaw" ? "by.degrees" : "by.target",
      value: asked,
      feasible: {
        kind: "range",
        minimum: asked < 0 ? -room : 0,
        maximum: asked < 0 ? 0 : room,
        unit: "degrees",
      },
      reason: `the lumbar and thoracic joints turn ${room.toFixed(1)} degrees that way from where they stand, short of the ${Math.abs(asked).toFixed(1)} asked`,
      fix: "turn less, or turn the feet with a step first",
    });
  const twist: ReturnType<typeof prepareHumanTrunkPoseTwist> =
    prepareHumanTrunkPoseTwist(body, weights, righting);
  const weight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  const keys: readonly IHumanChangeKey[] = influenceKeyTimes(
    influence,
    direction.live,
  ).map((key: IInfluenceKeyTime): IHumanChangeKey => {
    const beneath: IAutoMovieMotionHumanPosture =
      key.time === influence.start ? opening : postureAt(key.time);
    return {
      ...key,
      beneath,
      changed: twist(beneath, yaw(beneath, key.time) * weight(key.time)),
    };
  });
  const bones: readonly AutoMovieHumanoidBone[] = righting
    ? ["spine", "chest", "neck", "head"]
    : ["spine", "chest"];
  return prepareHumanPart({
    tracks: bones.flatMap(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack[] =>
        prepareHumanJointChange(keys, bone, influence.start, influence.end),
    ),
    defaults: [lumbar.use, thoracic.use],
  });
}
