import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IPercussionStrokeTarget } from "./IPercussionStrokeTarget";

/** What one stroke strikes, with what. */
export interface IHeldPercussionStroke {
  /** The hand that already grips the stick. */
  hand: AutoMovieHumanSide;
  /** The held stick's subject, declaring `grip` and `face` sites. */
  stick: string;
  /** The struck prop. */
  struck: IPercussionStrokeTarget;
}
