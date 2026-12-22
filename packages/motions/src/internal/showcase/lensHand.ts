import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHandPhrase } from "../gesture/IHandPhrase";
import { hipCrest } from "../gesture/hipCrest";
import { LENS_HANDS } from "./LENS_HANDS";

/** A free hand on the hip or shown to the lens. */
export function lensHand({ side, accent }: lensHand.IProps): IHandPhrase.IHand {
  return accent === "hip"
    ? { side, fingers: "eased", touch: true, at: hipCrest(side, "back") }
    : { side, ...LENS_HANDS[accent] };
}

/** Companion types of {@link lensHand}. */
export namespace lensHand {
  export interface IProps {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** What it does. */
    readonly accent: "hip" | keyof typeof LENS_HANDS;
  }
}
