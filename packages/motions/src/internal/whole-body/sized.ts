import type { IAutoMovieNumberLength } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import { onPart } from "../statement/onPart";

/**
 * Lengths that grow with a body, for places that belong to it and not to the scene.
 *
 * Each is a share of the distance between two frames that the rig of the body declares, at rest.
 * So one case fits a tall person and a child, and a limb of an animal or a boom of a machine is
 * stated in the same way. A plain number beside them is metres of the scene, such as the height
 * of a bench.
 */
export namespace sized {
  /** Two sites or links of one body, whose distance at rest is the measure. */
  export interface ISpan {
    readonly body: IAutoMovieMotionBody;

    /** The root when absent. */
    readonly from?: string;
    readonly to: string;
  }

  /** Metres of the scene, or a length of a body. */
  export type ILength = number | IAutoMovieNumberLength;

  /** Shares by axis. */
  export interface IPlace {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
  }

  /** Lengths by axis. */
  export interface IShift {
    readonly x?: ILength;
    readonly y?: ILength;
    readonly z?: ILength;
  }

  /** Lengths by axis, of which one that is `null` is open. */
  export type IOpenShift = { readonly [Axis in keyof IShift]: IShift[Axis] | null };

  /** So many times the span. */
  export function of({ body, from, to }: ISpan, share: number): IAutoMovieNumberLength {
    return { type: "length", from: onPart(body, from), to: onPart(body, to), share };
  }

  /** A shift of so many spans along each axis. An axis that is not stated stays so. `null` counts in metres of the scene. */
  export function place(span: ISpan | null, { x, y, z }: IPlace): IShift {
    const length = (share: number): ILength => (span === null ? share : of(span, share));
    return { ...(x === undefined ? {} : { x: length(x) }), ...(y === undefined ? {} : { y: length(y) }), ...(z === undefined ? {} : { z: length(z) }) };
  }

  /** So many times a length, such as the negative one for the other side of a body. Nothing stays 0, since stored data has no negative one. */
  export function times(length: ILength, factor: number): ILength {
    return typeof length === "number" ? length * factor + 0 : { ...length, share: length.share * factor + 0 };
  }
}
