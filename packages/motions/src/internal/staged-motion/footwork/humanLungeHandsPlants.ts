import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import type { IHumanLungePivotSchedule } from "./HumanLungePivot";

/*
 * The lunge's hands and feet records (`HumanLunge`): the feet's plant windows
 * between their pivot swings, the whip hand's grip and the line hand's contact
 * check.
 */
/**
 * The feet's plant windows: each foot on the ground from the action's start
 * to its first swing, between its swings, and from its last to the end.
 * Parameter schedule: The pivot steps.
 * Parameter duration: The action's length.
 * Returns: The windows, shares of the action.
 */
export function humanLungeHandsPlants(
  schedule: IHumanLungePivotSchedule,
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  const windows: IAutoMovieMotionHumanContactWindow[] = [];
  for (const side of HUMAN_LUNGE_HANDS_SIDES) {
    let start: number = 0;
    for (const pivot of schedule.steps) {
      const lift: number =
        pivot.start + (side === pivot.lead ? 0 : schedule.swing);
      windows.push(humanLungeHandsPlant(side, start / duration, lift / duration));
      start = lift + schedule.swing;
    }
    windows.push(humanLungeHandsPlant(side, start / duration, 1));
  }
  return windows;
}

/**
 * The two feet.
 */
const HUMAN_LUNGE_HANDS_SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * One foot's plant window, shares of the action.
 */
function humanLungeHandsPlant(
  side: AutoMovieHumanSide,
  start: number,
  end: number,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: `${side}Foot`,
    kind: "plant",
    start,
    end: Math.max(start, end),
    support: { kind: "ground" },
  };
}
