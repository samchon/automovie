import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import { prepareLiftedStrikingLegGoals } from "../striking-legs/prepareLiftedStrikingLegGoals";
import { readStrikingEntryFeet } from "../striking-target/readStrikingEntryFeet";
import type { IStrikingDefenceTiming } from "./IStrikingDefenceTiming";
import type { IStrikingDefenceFootwork } from "./IStrikingDefenceFootwork";
import type { IStrikingStepSupport } from "./IStrikingStepSupport";
import { prepareStrikingStepSupport } from "./prepareStrikingStepSupport";

/** Read the foot supports as the authored defence leaves the entry stance and returns. */
export function prepareStrikingDefenceFootwork(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
  timing: IStrikingDefenceTiming,
  checking: AutoMovieHumanSide | undefined,
): IStrikingDefenceFootwork | undefined {
  const recovery: IStrikingStepSupport | undefined =
    prepareStrikingStepSupport(context);
  if (recovery === undefined) return undefined;
  const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    {
      ...readStrikingEntryFeet(context.entry),
      ...recovery.landings,
    };
  const { touchdown, release }: IStrikingDefenceFootSchedule =
    readStrikingDefenceFootSchedule(
      timing,
      {
        left: recovery.landings.left !== undefined,
        right: recovery.landings.right !== undefined,
      },
      checking,
      recovery.bearing,
    );
  // Each foot's height above its landing and whether it bears, by seconds.
  const rising: Record<AutoMovieHumanSide, (t: number) => number> = {
    left: recovery.prepareRise("left", touchdown.left),
    right: recovery.prepareRise("right", touchdown.right),
  };
  const bearing: Record<AutoMovieHumanSide, (t: number) => boolean> = {
    left: prepareStrikingDefenceFootDown(
      "left",
      { touchdown, release },
      checking,
      timing.end,
    ),
    right: prepareStrikingDefenceFootDown(
      "right",
      { touchdown, release },
      checking,
      timing.end,
    ),
  };
  const legs = prepareLiftedStrikingLegGoals(context.body, feet);
  return {
    touchdown,
    release,
    // The leg goals follow the moment's lifted feet.
    legs: (t: number): ReturnType<typeof legs> =>
      legs(
        { left: rising.left(t), right: rising.right(t) },
        { left: bearing.left(t), right: bearing.right(t) },
      ),
  };
}

function readStrikingDefenceFootSchedule(
  timing: Pick<IStrikingDefenceTiming, "begin" | "movement">,
  landing: Record<AutoMovieHumanSide, boolean>,
  checking: AutoMovieHumanSide | undefined,
  bearing: AutoMovieHumanSide | undefined,
): IStrikingDefenceFootSchedule {
  const arrival: number = Math.max(timing.begin, 0.5 * timing.movement);
  return {
    touchdown: {
      left: landing.left ? arrival : 0,
      right: landing.right ? arrival : 0,
    },
    release:
      checking !== undefined && checking === bearing ? arrival : timing.begin,
  };
}

function prepareStrikingDefenceFootDown(
  side: AutoMovieHumanSide,
  schedule: IStrikingDefenceFootSchedule,
  checking: AutoMovieHumanSide | undefined,
  end: number,
): (t: number) => boolean {
  const landed: number = schedule.touchdown[side];
  const waits: boolean = side === checking;
  return (t: number): boolean =>
    landed <= t && (!waits || t < schedule.release || end <= t);
}

interface IStrikingDefenceFootSchedule {
  /**
   * Each foot's touchdown, seconds; 0 for a foot already down.
   */
  touchdown: Record<AutoMovieHumanSide, number>;

  /**
   * The checking leg's release, seconds.
   */
  release: number;
}
