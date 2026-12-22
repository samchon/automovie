import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";

/** The cartoon action one facial channel moves. */
export interface ICartoonChannelUnit {
  /** The action of the same movement. */
  unit: AutoMovieRenderHumanCartoon.ActionUnit;

  /** The side of the face the channel moves. */
  side: AutoMovieRenderHumanCartoon.IUnitIntensity["side"];

  /** 1 when the channel's weight adds to the action, -1 when it takes from it. */
  sign: 1 | -1;
}
