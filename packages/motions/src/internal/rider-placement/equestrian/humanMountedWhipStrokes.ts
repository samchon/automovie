import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { HumanMountedTimeline } from "./HumanMountedTimeline";
import type { IHumanMountedWhipStroke } from "./IHumanMountedWhipStroke";
import { HUMAN_MOUNTED_WHIP_REACH } from "./HUMAN_MOUNTED_WHIP_REACH";

/**
 * Every figure's strokes, read from its cue track inside its hold.
 * Parameter cue: The performance's cue reader.
 * Parameter offset: The performance's start, film seconds.
 * Parameter figures: The figures.
 * Parameter clock: The performance's clock.
 * Returns: The strokes in time order.
 * When a figure's striking hand holds no rein, a
 * stroke's reach leaves the figure's hold, or two strokes overlap.
 */
export function humanMountedWhipStrokes(
  cue: IAutoMovieMotionHumanActionContext["cue"],
  offset: number,
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  clock: HumanMountedTimeline,
): IHumanMountedWhipStroke[] {
  const out: IHumanMountedWhipStroke[] = [];
  figures.forEach(
    (figure: IAutoMovieMotionHumanMounted.IFigure, i: number): void => {
      const whip: IAutoMovieMotionHumanMounted.IWhip | undefined =
        figure.whip;
      if (whip === undefined) return;
      const axis: string = `figures.${i}.whip`;
      if (
        (whip.hand === "left"
          ? figure.supports?.leftHand
          : figure.supports?.rightHand) === undefined
      )
        humanMountedWhipRefuse(
          axis,
          whip,
          `the ${whip.hand} hand strikes from a rein, and figure ${i} holds none`,
        );
      const start: number = clock.arrivals[i]!;
      const end: number = start + figure.hold;
      const instants: number[] = cue(whip.cue)
        .map((c: Cue): number => c.time - offset)
        .filter((time: number): boolean => start <= time && time < end)
        .sort((a: number, b: number): number => a - b);
      for (const time of instants) {
        const last: IHumanMountedWhipStroke | undefined = out[out.length - 1];
        if (time - HUMAN_MOUNTED_WHIP_REACH < start || time + HUMAN_MOUNTED_WHIP_REACH > end)
          humanMountedWhipRefuse(
            axis,
            time,
            `a stroke at ${time.toFixed(3)} s does not fit its reach inside figure ${i}'s hold`,
          );
        if (last !== undefined && last.time + 2 * HUMAN_MOUNTED_WHIP_REACH > time)
          humanMountedWhipRefuse(
            axis,
            time,
            `the stroke at ${time.toFixed(3)} s overlaps the one before`,
          );
        out.push({ side: whip.hand, time });
      }
    },
  );
  return out;
}

/**
 * Refuse a stroke that cannot be staged.
 */
function humanMountedWhipRefuse(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    feasible: null,
    reason,
    fix: "time the strokes inside a hold whose hand holds a rein, a stroke's reach apart",
  });
}

/**
 * One instant of a performance cue track.
 */
type Cue = ReturnType<IAutoMovieMotionHumanActionContext["cue"]>[number];
