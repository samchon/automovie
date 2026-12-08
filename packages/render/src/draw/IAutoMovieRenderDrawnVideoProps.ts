import type {
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import type { AutoMovieRenderDrawSession } from "./AutoMovieRenderDrawSession";
import type { IAutoMovieRenderDrawActivity } from "./IAutoMovieRenderDrawActivity";

/** Inputs for drawing and encoding one subject's video. */
export interface IAutoMovieRenderDrawnVideoProps {
  /** The opened draw session. */
  session: Pick<AutoMovieRenderDrawSession, "subject" | "frame" | "speak">;
  /** Encoding controls; the frame format comes from the subject. */
  spec: Omit<IAutoMovieRenderSpec, "frameFormat">;
  /** Folder for frame files. */
  frameDir: string;
  /** Encoded output path. */
  outputPath: string;
  /** Complete soundtrack, or null for none. */
  audio: string | null;
  /** Store one file whole. */
  write: (path: string, data: Uint8Array) => Promise<void>;
  /** Read one sound-list file whole. */
  read: (path: string) => Promise<Uint8Array>;
  /** Run FFmpeg with the arguments and completed draw record. */
  encode: (
    args: readonly string[],
    drawn: Pick<
      IAutoMovieDrawnVideoResult,
      "frames" | "diagnostics" | "sound" | "cut" | "controls"
    >,
  ) => Promise<void>;
  /** Guide passes to draw beside the film. */
  controls?: IAutoMovieRenderDrawnVideoProps.IControlOutput;
  /** Draw a transparent layer instead of the opaque film. */
  background?: "scene" | "transparent";
  /** Observe requests and completions at the native frame and file boundaries. */
  observe?: (activity: IAutoMovieRenderDrawActivity) => void;
  /**
   * Receive each frame receipt after its beauty and requested guide files have
   * been written.
   */
  frameWritten?: (frame: IAutoMovieDrawnVideoResult["frames"][number]) => void;
  /** Receive the available scene audit when drawing stops before encoding. */
  incompleteAudit?: (audit: IAutoMovieInspectionDiagnostics.IAudit) => void;
  /**
   * Additional draw sessions used to render contiguous frame chunks in
   * parallel while preserving exact sequential receipts, diagnostics, lip sync
   * and encoded output.
   */
  workers?: readonly Pick<AutoMovieRenderDrawSession, "frame" | "speak">[];
}

/** The guide-pass output of a drawn video. */
export namespace IAutoMovieRenderDrawnVideoProps {
  /** The guide passes drawn beside the film and where they are written. */
  export interface IControlOutput {
    /**
     * The control passes, admitted by `AutoMovieRenderDraw.admitControlPasses`
     * before any frame is drawn.
     */
    passes: readonly string[];
    /**
     * Folder for the unencoded control pictures, written as
     * `frame_<i>.<pass>.png`.
     */
    frameDir: string;
  }
}
