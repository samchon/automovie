import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../../posture/internal/humanPostureHeadingAngles";
import { prepareRespondHumanMounted } from "./prepareRespondHumanMounted";
import type { IHumanMountedBankPhase } from "./IHumanMountedBankPhase";
import { prepareHumanMountedBankBlend } from "./prepareHumanMountedBankBlend";
import { humanMountedBankBank } from "./humanMountedBankBank";

/*
 * The seat response with the bank seats' own: the author's share of the
 * carrier's turn since the start, raised to the whole of its pitch and roll
 * against the start's level heading over a transfer into a bank seat and
 * lowered back over a transfer out of one; the forward lean that brings the
 * holding hands in reach fades by the same share, since a bank seat keeps the
 * trunk's inclination in space and the hands take the reins where they are.
 * Parameter body: The body.
 * Parameter figures: The figures.
 * Parameter start: The carrier contact's rotation at the start.
 * Parameter respond: The author's ratio, 0 to 1.
 * Returns: A reader of the posture in the carrier contact's frame, the
 * clock's phase, the carrier contact's rotation now, each holding hand's
 * contact point in the carrier frame now and the carrier's surge (metres per
 * second squared), giving the posture leant.
 */
export function prepareHumanMountedBankRespond(
  body: IAutoMovieMotionHumanBody,
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  start: IAutoMovieQuaternion,
  respond: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  phase: IHumanMountedBankPhase,
  now: IAutoMovieQuaternion,
  grips: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  surge: number,
) => IAutoMovieMotionHumanPosture {
  const banked = prepareHumanMountedBankBlend(
    figures,
    (seat: IAutoMovieMotionHumanMounted.Seat): number => (humanMountedBankBank(seat) ? 1 : 0),
  );
  const level: IAutoMovieQuaternion = humanPostureHeading({
    yaw: humanPostureHeadingAngles(start).yaw,
    pitch: 0,
    roll: 0,
  });
  const levelling: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(start, level);
  const responding: ReturnType<typeof prepareRespondHumanMounted> =
    prepareRespondHumanMounted(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    phase: IHumanMountedBankPhase,
    now: IAutoMovieQuaternion,
    grips: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    surge: number,
  ): IAutoMovieMotionHumanPosture => {
    const ratio: number = banked(phase);
    return responding(
      posture,
      ratio === 0 ? start : levelling(ratio),
      now,
      respond + (1 - respond) * ratio,
      grips,
      surge,
      1 - ratio,
    );
  };
}
