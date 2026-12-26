import type { IAutoMovieFrameOffset, IAutoMovieFrameReference } from "@automovie/interface";
import { AutoMovieMotionSign } from "@automovie/motions";
import { type IActor, type ISceneRecipe, START, mark, place, stand } from "../../catalog/stage";

export const body = "performer";
export const actor: IActor = { id: body, x: 0, z: 0, facing: 0 };
export const open = { type: "open" } as const;
export const pivot = { turnX: open, turnY: open, turnZ: open };

export function offset(from: IAutoMovieFrameReference, x: number, y: number, z: number): IAutoMovieFrameOffset {
  return { type: "offset", from, by: place(x, y, z).place };
}

export function times(arrives: number, lasts: number, back: number, count = 0, cycle = 0): AutoMovieMotionSign.IResolvedTimes {
  return { arrives, lasts, back, count, cycle, keep: 0.8 };
}

/** A single sign has its own expression, hand shapes and return to the opening pose. */
export function gesture(
  sign: AutoMovieMotionSign.Name,
  timing: AutoMovieMotionSign.IResolvedTimes,
  shown: string,
  leaves: string,
  checks: readonly string[],
  camera: ISceneRecipe["camera"],
  face?: AutoMovieMotionSign.IGive["face"],
): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      stand(body),
      AutoMovieMotionSign.give({
        id: sign, from: mark("start", 0.3), stood: START, body, sign, side: "right",
        times: timing, ...(face === undefined ? {} : { face }),
      }),
    ],
    end: mark(sign + "/end", 0.3),
    events: [
      { id: sign + "/shown", label: shown },
      { id: sign + "/leaves", label: leaves },
      { id: sign + "/end", label: "Return to rest" },
    ],
    camera,
    checks,
  };
}
