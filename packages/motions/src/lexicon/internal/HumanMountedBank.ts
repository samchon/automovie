import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { seated } from "../../everyday/internal/seated";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { HumanMountedStirrups } from "./HumanMountedStirrups";
import { prepareRespondHumanMounted } from "./prepareRespondHumanMounted";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";

/*
 * The bank seats of a mounted performance: down a bank the rider sits with the
 * heels down and gives the reins forward while the trunk stays upright in
 * space, and up a bank rides a light seat with the trunk forward over the
 * withers, a hand on the mane where the figure names it. Both keep the trunk's
 * inclination in space against the carrier's pitch and roll at every instant,
 * whatever the carrier's attitude when the performance began, by the response
 * `respondHumanMounted` gives with the start's level heading in place of its
 * attitude.
 */
export namespace HumanMountedBank {
  /*
   * How far the descent's hands let the reins slip through the fingers, away
   * from the bit, forearm lengths: the rein given as the horse stretches its
   * neck down the bank, so the hands keep it without reaching (provisional; no
   * source read gives it).
   */
  export const GIVE: number = 0.5;

  /*
   * A mounted clock's phase: the current figure and how far its transfer has
   * gone.
   */
  export type Phase = Pick<IAutoMovieMotionHumanMounted.IPhase, Phase2>;

  /*
   * Whether a seat kind is a bank seat.
   * Parameter seat: The seat kind.
   * Returns: True for the descent and the ascent.
   */
  export function bank(seat: IAutoMovieMotionHumanMounted.Seat): boolean {
    return seat === "descent" || seat === "ascent";
  }

  /*
   * The trunk joints the descent sets upright: their flexion and lateral bend
   * zeroed, their twist kept.
   */
  export const TRUNK: readonly AutoMovieHumanoidBone[] = ["spine", "chest"];

  /*
   * A bank seat's key: the descent's sits with the pelvis and the trunk upright
   * in the carrier frame, whatever the entry leant, the seat socket where the
   * entry had it, so the response then keeps the trunk upright in space; the
   * ascent's is its out-of-saddle seat as solved.
   * Parameter body: The body.
   * Parameter seat: The bank seat.
   * Parameter key: The seat's posture as solved from the entry or the stirrups.
   * Returns: The key.
   */
  export function key(
    body: IAutoMovieMotionHumanBody,
    seat: IAutoMovieMotionHumanMounted.Seat,
    key: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    if (seat !== "descent") return key;
    const attitude: Pick<IAutoMovieMotionHumanPosture, KeyAttitude> = {
      yaw: key.yaw,
      pitch: 0,
      roll: 0,
    };
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...key.joints };
    for (const bone of TRUNK)
      joints[bone] = [0, 0, (joints[bone] ?? [0, 0, 0])[2]];
    return {
      ...key,
      ...attitude,
      root: seated.prepareRoot(body)(
        seated.prepareSocket(body)(key),
        attitude,
      ),
      joints,
    };
  }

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
  export function prepareRespond(
    body: IAutoMovieMotionHumanBody,
    figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
    start: IAutoMovieQuaternion,
    respond: number,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    phase: Phase,
    now: IAutoMovieQuaternion,
    grips: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    surge: number,
  ) => IAutoMovieMotionHumanPosture {
    const banked = prepareBlend(
      figures,
      (seat: IAutoMovieMotionHumanMounted.Seat): number => (bank(seat) ? 1 : 0),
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
      phase: Phase,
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

  /*
   * How far up the reins toward the bit the hands take them, forearm lengths:
   * an out-of-saddle seat's shortened reins (`HumanMountedStirrups.profile`)
   * less the descent's slipped ones, each blended over the transfers.
   * Parameter figures: The figures.
   * Returns: A reader of the clock's phase, giving forearm lengths.
   */
  export function prepareReins(
    figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  ): (phase: Phase) => number {
    const shortened = HumanMountedStirrups.prepareBlend(
      figures,
      (p: HumanMountedStirrups.IProfile): number => p.reins,
    );
    const slipped = prepareBlend(
      figures,
      (seat: IAutoMovieMotionHumanMounted.Seat): number =>
        seat === "descent" ? -GIVE : 0,
    );
    return (phase: Phase): number =>
      shortened(phase.index, phase.ratio) + slipped(phase);
  }

  /*
   * A per-seat quantity blended from the previous figure's to the current one's
   * by the transfer's share, 0 before the first.
   */
  function prepareBlend(
    figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
    pick: (seat: IAutoMovieMotionHumanMounted.Seat) => number,
  ): (phase: Phase) => number {
    const picked: number[] = figures.map(
      (figure: IAutoMovieMotionHumanMounted.IFigure): number =>
        pick(figure.seat),
    );
    const at = (i: number): number => (i < 0 ? 0 : picked[i]!);
    return (phase: Phase): number =>
      at(phase.index - 1) +
      (at(phase.index) - at(phase.index - 1)) * phase.ratio;
  }
}

/*
 * The alternatives of `KeyAttitude`'s site.
 */
type KeyAttitude = "yaw" | "pitch" | "roll";

/*
 * The alternatives of `Phase2`'s site.
 */
type Phase2 = "index" | "ratio";
