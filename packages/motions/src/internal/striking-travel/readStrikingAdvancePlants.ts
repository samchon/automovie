import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type {
  BasePlantPart,
} from "./read-striking-advance-plants/BasePlantPart";

/** Read the lead and rear foot support windows on the authored phrase clock. */
export function readStrikingAdvancePlants(
  lead: AutoMovieHumanSide,
  clock: Pick<IAutoMovieMotionClock, "time" | "end">,
  stay: boolean,
): IAutoMovieMotionHumanContactWindow[] {
  const leadFoot: BasePlantPart = lead === "left" ? "leftFoot" : "rightFoot";
  const rearFoot: BasePlantPart = lead === "left" ? "rightFoot" : "leftFoot";
  function ratio(name: string): number {
    return clock.time(name) / clock.end;
  }
  function plant(
    part: BasePlantPart,
    from: number,
    to: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part,
      kind: "plant",
      start: from,
      end: to,
      support: { kind: "ground" },
    };
  }
  return [
    plant(rearFoot, 0, 1),
    plant(leadFoot, 0, ratio("strokeStart")),
    plant(leadFoot, ratio("stroke"), stay ? 1 : ratio("relax")),
  ];
}
