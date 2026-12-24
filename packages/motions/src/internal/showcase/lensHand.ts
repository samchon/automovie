import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHandPhrase } from "../gesture/IHandPhrase";
import { hipCrest } from "../gesture/hipCrest";
import { LENS_HANDS } from "./LENS_HANDS";

/** A free hand on the hip, shown to the lens or where the author puts it. */
export function lensHand(props: lensHand.IProps): IHandPhrase.IHand {
  if (!("accent" in props)) return props;
  const { side, accent } = props;
  return accent === "hip"
    ? { side, fingers: "eased", touch: true, at: hipCrest(side, "back") }
    : { side, ...LENS_HANDS[accent] };
}

/** Companion types of {@link lensHand}. */
export namespace lensHand {
  /** A named place with what the fingers do there, or the author's own. */
  export type IProps = IAccent | IHandPhrase.IHand;

  export interface IAccent {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** What it does. */
    readonly accent: "hip" | keyof typeof LENS_HANDS;
  }
}
