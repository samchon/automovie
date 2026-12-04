import type { AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { IStrikingDefenceTiming } from "./IStrikingDefenceTiming";
import type { IStrikingDefenceFootwork } from "./IStrikingDefenceFootwork";

/** Read the contact and foot support windows for the placed defence. */
export function readStrikingDefenceWindows(
  checking: AutoMovieHumanSide | undefined,
  timing: Pick<IStrikingDefenceTiming, WindowsTiming>,
  support?: IStrikingDefenceFootwork,
): IAutoMovieMotionHumanContactWindow[] {
  return (["left", "right"] as const).flatMap(
    (side): IAutoMovieMotionHumanContactWindow[] => {
      const from: number = (support?.touchdown[side] ?? 0) / timing.end;
      const to: number =
        side === checking
          ? (support?.release ?? timing.begin) / timing.end
          : 1;
      function plant(
        from: number,
        to: number,
      ): IAutoMovieMotionHumanContactWindow {
        return {
          part: `${side}Foot`,
          kind: "plant",
          start: from,
          end: to,
          support: { kind: "ground" },
        };
      }
      return [
        ...(from <= to ? [plant(from, to)] : []),
        ...(side === checking ? [plant(1, 1)] : []),
      ];
    },
  );
}

type WindowsTiming = "begin" | "end";
