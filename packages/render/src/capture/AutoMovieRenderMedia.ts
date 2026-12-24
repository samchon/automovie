import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { describeFrames as describeFramesInternal } from "../internal/capture-guides/describeFrames";
import { findFrame as findFrameInternal } from "../internal/capture-guides/findFrame";
import { framePath as framePathInternal } from "../internal/capture-guides/framePath";
import { framePattern as framePatternInternal } from "../internal/capture-guides/framePattern";
import { passFrames as passFramesInternal } from "../internal/capture-guides/passFrames";
import { describeRenderPasses } from "../internal/render-passes/describeRenderPasses";
import type { IAutoMovieRenderPass } from "../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderFrameSequence } from "./IAutoMovieRenderFrameSequence";

/** Utilities that name rendered media and output locations. */
export namespace AutoMovieRenderMedia {
  /**
   * Ids of the passes a sequence can be drawn in, `beauty` first: the built-in
   * ones, then a subject's own.
   */
  export function guidePasses(
    own?: readonly IAutoMovieRenderPass[],
  ): readonly string[] {
    return describeRenderPasses(own).map(
      ({ id }: IAutoMovieInspectionPass): string => id,
    );
  }

  /**
   * Describe a numbered picture sequence, `frame_<number>.png` from zero unless
   * told otherwise. The numbers take the digits of the last one, or more where
   * `digits` asks for more, so the names always sort in order.
   *
   * ```ts
   * const beauty = AutoMovieRenderMedia.describeFrames({ folder: "frames", count: 24 });
   * const depth = AutoMovieRenderMedia.passFrames(beauty, "depth");
   * AutoMovieRenderMedia.framePath(depth, 7); // frames/frame_07.depth.png
   * AutoMovieRenderMedia.framePattern(depth); // frames/frame_%02d.depth.png
   * ```
   */
  export function describeFrames(
    props: Pick<IAutoMovieRenderFrameSequence, "count"> &
      Partial<IAutoMovieRenderFrameSequence>,
  ): IAutoMovieRenderFrameSequence {
    return describeFramesInternal(props);
  }

  /** The sequence of a pass beside the beauty one, tagged by the pass's id. */
  export function passFrames(
    beauty: IAutoMovieRenderFrameSequence,
    pass: string,
  ): IAutoMovieRenderFrameSequence {
    return passFramesInternal(beauty, pass);
  }

  /** The path of file `index` of a sequence, counted from zero. */
  export function framePath(
    sequence: IAutoMovieRenderFrameSequence,
    index: number,
  ): string {
    return framePathInternal(sequence, index);
  }

  /** The pattern FFmpeg reads or writes a sequence by. */
  export function framePattern(
    sequence: IAutoMovieRenderFrameSequence,
  ): string {
    return framePatternInternal(sequence);
  }

  /** The index of a path in a sequence, or null when it is none of its files. */
  export function findFrame(
    sequence: IAutoMovieRenderFrameSequence,
    path: string,
  ): number | null {
    return findFrameInternal(sequence, path);
  }
}
