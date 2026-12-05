import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";
import { type IWalkStationPlan } from "./IWalkStationPlan";
import { type IWalkTempoClock } from "./IWalkTempoClock";
import { type IWalkTempoPlan } from "./IWalkTempoPlan";
import { prepareWalkStation } from "../locomotion/prepareWalkStation";
import { prepareWalkStationPoint } from "../locomotion/prepareWalkStationPoint";
import { retimeWalk } from "./retimeWalk";
import { walkClockEntrainment } from "./walkClockEntrainment";
import { walkStationRests } from "../locomotion/walkStationRests";
import { walkTempo } from "./walkTempo";
import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";
import { normal as humanSkillNormal } from "../striking-timing/human-skill/normal";

/*
 * A stepping plan's timing, the last step of `walk.locomote`: the steps taken a
 * little unevenly in time, called externally, or entrained to a beat track
 * when the walker locks to one. A gait that draws its own tempo keeps a
 * moving station by speed matching.
 *
 * A stride time varies by 3 % in a novice down to 1 % in an expert (the 1 to 3
 * % of healthy adults, Hausdorff; the mapping onto skill is provisional), which
 * each step's own draw carries as the square root of two times that, two
 * independent steps making a stride (`walkTempo`). On a beat track a locked
 * walker lands each strike by its phase correction toward its beat
 * (`walkCadence`, `walkTempo.entrainment`). A cadenced gait keeps its count,
 * its station kept by the length of its steps when it was planned
 * (`walkStation.cadenced`); any other keeps its station by matching the slot's
 * speed (`walkStation`).
 * Parameter context: The walk's context, its station resolved.
 * Parameter planned: The stepping plan on its own clock.
 * Parameter gait: The gait.
 * Parameter clock: The entrained clock already used to plan a timed station, when
 * present.
 * Returns: The plan on its film clock.
 */
export function walkClock(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  planned: IWalkTempoPlan,
  gait: IAutoMovieMotionHumanWalkGait,
  clock: IWalkTempoClock | null = walkClockEntrainment(context, planned),
): IWalkStationPlan {
  const tempo: IWalkStationPlan =
    clock !== null
      ? retimeWalk(planned, clock)
      : gait.called === true
        ? planned
        : walkTempo(planned, prepareUnevenness(context, gait), gait.limp);

  // A gait that draws its own tempo keeps its station by matching the slot's speed; a cadenced one keeps its count.
  const station: IAutoMovieMotionHumanFormation.IStation | undefined =
    context.params.station;
  return station === undefined || gait.called === true
    ? tempo
    : prepareWalkStation(
        tempo,
        prepareWalkStationPoint(context, station),
        context.offset,
        walkStationRests(context, station),
      );
}

/*
 * Companions of walkClock.
 */

/*
 * Each step's own draw of its time, by the step's index.
 */
function prepareUnevenness(
  context: Pick<IAutoMovieMotionHumanActionContext, "random" | "skill">,
  gait: IAutoMovieMotionHumanWalkGait,
): (index: number) => number {
  const spread: number =
    Math.SQRT2 *
    humanSkillQuantity(context.skill, "timing", 0.03, 0.01) *
    (gait.unevenness ?? 1);
  const draws: ReturnType<IAutoMovieMotionHumanActionContext["random"]> =
    context.random("stride");
  return (index: number): number =>
    spread * humanSkillNormal(draws, 2 * index);
}
