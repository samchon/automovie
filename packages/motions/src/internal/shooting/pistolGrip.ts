import type { AutoMovieBodySide, IAutoMovieStagingNumber } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { grip } from "../handling/grip";
import { sum } from "../statement/sum";

/** The hand that shoots round the grip from behind and its own side, and the other one over its fingers. `a` belongs to the pistol. */
export function pistolGrip(
  { body, gun, radius, round, x, side, hand }: pistolGrip.IGrip,
): IAutoMovieMotionJoin {
  return grip.bar({
    body,
    side: hand,
    on: AutoMovieMotionFrame.beside(
      AutoMovieMotionFrame.on(gun, "grip"),
      undefined,
      AutoMovieMotionFrame.turned("x", sum({ value: round, factor: hand === "right" ? 1 : -1 })),
    ),
    turn: hand === "left" ? 180 : 0,
    radius,
    ...(x === undefined ? {} : { x }),
    ...(hand === side ? { hold: "firm" } : {}),
  });
}
export namespace pistolGrip {
  /** Geometry of one hand's grip on a pistol. */
  export interface IHandGrip {
    readonly radius: IAutoMovieStagingNumber;
    readonly round: IAutoMovieStagingNumber;
    readonly x?: IAutoMovieStagingNumber;
  }

  /** Whose hand is on which pistol. */
  export interface IGrip extends IHandGrip {
    readonly body: IAutoMovieMotionBody;
    readonly gun: string;

    /** The hand that shoots. */
    readonly side: AutoMovieBodySide;

    /** The hand that this grip is of. The one that shoots holds firmly. */
    readonly hand: AutoMovieBodySide;
  }
}
