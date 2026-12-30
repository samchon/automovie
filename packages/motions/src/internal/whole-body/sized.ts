import type {
  IAutoMovieNumberLength,
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { sum } from "../statement/sum";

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

  /** A plain or summed share of a body length, or metres stated outright. */
  export type IShare = number | IAutoMovieNumberSum;

  /** Any staging number accepted as a share or length, including drawn or tabled numbers. */
  export type INumber = IAutoMovieStagingNumber;

  /** Metres of the scene, or a length of a body. */
  export type ILength = IAutoMovieStagingNumber;

  /** Shares by axis. */
  export interface IPlace<Share extends INumber = number> {
    readonly x?: Share;
    readonly y?: Share;
    readonly z?: Share;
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
  export function of(
    { body, from, to }: ISpan,
    share: INumber
  ): IAutoMovieNumberLength {
    return {
      type: "length",
      from: AutoMovieMotionFrame.on(body, from),
      to: AutoMovieMotionFrame.on(body, to),
      share,
    };
  }

  /** A shift of so many spans along each axis. An axis that is not stated stays so. `null` counts in metres of the scene. */
  export function place(
    span: ISpan | null,
    { x, y, z }: IPlace<INumber>
  ): IShift {
    const length = (share: INumber): ILength => (span === null
      ? share
      : of(span, share));
    return {
      ...(x === undefined ? {} : { x: length(x) }),
      ...(y === undefined ? {} : { y: length(y) }),
      ...(z === undefined ? {} : { z: length(z) }),
    };
  }

  /** Declare how the length scales, in order, without reading any of its quantities. */
  export function times(share: IShare, factor: IShare): IAutoMovieNumberSum;
  export function times(length: ILength, factor: INumber): ILength;
  export function times(length: ILength, factor: INumber): ILength {
    const measure = typeof length === "object" && length.type === "length"
      ? length
      : null;
    const value: INumber = typeof length === "object" && length.type === "length"
      ? length.share
      : length;
    const scaled: IAutoMovieNumberSum<IAutoMovieStagingNumber> = typeof value === "number" && typeof factor === "number"
      ? sum({ value, factor })
      : product(value, factor);
    return measure === null ? scaled : { ...measure, share: scaled };
  }

  /** Keep products flat when a shift is scaled several times. */
  function product(value: INumber, factor: INumber): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
    const left: IAutoMovieNumberSum<IAutoMovieStagingNumber> = typeof value === "object" && value.type === "sum"
      ? value
      : { type: "sum", terms: [{ value }] };
    const { type: _type, by = [], ...right }: IAutoMovieNumberSum<IAutoMovieStagingNumber> = typeof factor === "object" && factor.type === "sum"
      ? factor
      : { type: "sum", terms: [{ value: factor }] };
    return { ...left, by: [...(left.by ?? []), right, ...by] };
  }
}
