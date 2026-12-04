import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadHumanStance } from "../../authoring/internal/prepareReadHumanStance";
import { prepareHumanTrunkPosePelvisRoom } from "../trunk-pose/prepareHumanTrunkPosePelvisRoom";
import { prepareHumanTrunkPoseTip } from "../trunk-pose/prepareHumanTrunkPoseTip";
import { AutoMovieEngineMotionStack } from "@automovie/engine";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanTrunkLedInfluence } from "./prepareHumanTrunkLedInfluence";

/**
 * Bows from the hips: the body above the hip joints pitches forward about
 * them, the hips move `back`, the legs keep their goals, and the head stays
 * on the trunk's line.
 *
 * Use it for a bow, a forward hinge with straight knees, or a lean over a
 * table at the hips. For a lean shared with the spine use `lean`; for a bend
 * into the knees use `crouch`. A look during the bow is
 * `AutoMovieMotionHumanLook.at`'s. Use `prepares` for a bow that begins
 * before a movement. Proficiency sets the anticipatory lead within the act,
 * while the stated pitch, peak time and end stay fixed. The seed does not
 * change the lead.
 *
 * The part is a primitive on the root and the trunk. It reports the lead when
 * `prepares` is set, reads no defaults and names no events.
 *
 * @param context The occurrence's context.
 * @param props The phases, the window, the pitch, the hips' travel back and
 *   the movement's opening instant when the bow leads another movement.
 * @returns The part.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on `angle` when it is not
 *   positive (fix: give a positive pitch), or when it passes the hip flexion
 *   the planted legs leave at the bow's opening, including any lead, with
 *   `feasible` that flexion (fix: bow less, or stand the feet nearer under
 *   the hips).
 */
export function prepareAuthoredHumanTrunkBow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.IBow<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { influence, variations } = prepareHumanTrunkLedInfluence(
    context,
    props,
    props.phases.influence(props),
  );
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  if (!(props.angle > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "angle",
      value: props.angle,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "degrees",
        open: "minimum",
      },
      reason: `a bow of ${props.angle} degrees is not positive`,
      fix: "give a positive pitch",
    });
  const back: number = props.back ?? 0;
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const opening: IAutoMovieMotionHumanPosture = stance(influence.start);
  const room: number = prepareHumanTrunkPosePelvisRoom(body)(opening);
  if (props.angle * influence.peak > room)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "angle",
      value: props.angle,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: room / influence.peak,
        unit: "degrees",
        open: "minimum",
      },
      reason: `the planted legs leave the hips ${room.toFixed(1)} degrees of flexion, short of the ${(props.angle * influence.peak).toFixed(1)} asked`,
      fix: "bow less, or stand the feet nearer under the hips",
    });
  const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
    prepareHumanTrunkPoseTip(body);
  const weighted: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  return prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      influenceKeyTimes(influence, false).map(
        (key: IInfluenceKeyTime): IHumanChangeKey => {
          const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
          const weight: number = weighted(key.time);
          return {
            ...key,
            beneath,
            changed: tip(beneath, props.angle * weight, back * weight),
          };
        },
      ),
      influence.start,
      influence.end,
    ),
    variations,
  });
}
