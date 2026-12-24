import type {
  IAutoMovieInspectionPass,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import type { IControlDepth } from "./IControlDepth";

/** The `props` argument of `createControlChannelWriter`. */
export interface IControlChannelWriterProps {
  /**
   * Admitted control passes, in request order.
   */
  passes: readonly IAutoMovieInspectionPass[];

  /**
   * The files of the picture the passes stand beside, one for each output
   * frame. Each pass is written under these names with its tag.
   */
  files: IAutoMovieRenderFrameSequence;

  /**
   * Store one file whole.
   */
  write: (path: string, data: Uint8Array) => Promise<void>;

  /**
   * Whether the passes are drawn over a transparent background and keep their
   * coverage as alpha; opaque when absent.
   */
  transparent?: boolean;

  /**
   * The ranges measured for the depth pass; the pass's settings hold when
   * absent.
   */
  depth?: "relative" | IControlDepth;

  /**
   * The settings the passes are drawn with by pass id, in the text of a
   * request; the defaults of a pass that is left out.
   */
  settings?: Readonly<Record<string, string>>;

  /**
   * The points bound to skins that a pass was given, whose indices tell its
   * convention whether face points and toes were drawn.
   */
  landmarks?: readonly IAutoMovieWholeBodyLandmark[];
}
