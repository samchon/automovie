import type { AutoMovieBodySide } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { grip } from "../handling/grip";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { turnedBy } from "../statement/turnedBy";

/** The hand that shoots round the grip from behind and its own side, and the other one over its fingers. `a` belongs to the pistol. */
export function pistolGrip({ body, gun, radius, round, x, side = "right", hand = side }: pistolGrip.IGrip): IAutoMovieMotionJoin {
  return grip.bar({
    body, side: hand, on: shifted(onPart(gun, "grip"), undefined, turnedBy("x", hand === "right" ? round : -round)),
    turn: hand === "left" ? 180 : 0, radius, ...(x === undefined ? {} : { x }), ...(hand === side ? { hold: "firm" } : {}),
  });
}
export namespace pistolGrip {
  /** Geometry of one hand's grip on a pistol. */
  export interface IHandGrip {
    readonly radius: number;
    readonly round: number;
    readonly x?: number;
  }

  /** Whose hand is on which pistol. */
  export interface IGrip extends IHandGrip {
    readonly body: IAutoMovieMotionBody;
    readonly gun: string;
    readonly side?: AutoMovieBodySide;
    readonly hand?: AutoMovieBodySide;
  }
}
