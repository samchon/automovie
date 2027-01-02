import type {
  IAutoMovieDepthRange,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieRenderSpec,
  IAutoMovieTrackSeed,
} from "@automovie/interface";

import type { IAutoMovieRenderRasterHost } from "../picture/IAutoMovieRenderRasterHost";
import type { AutoMovieRenderDrawSession } from "./AutoMovieRenderDrawSession";
import type { IAutoMovieRenderDrawActivity } from "./IAutoMovieRenderDrawActivity";

/** Inputs for drawing and encoding one subject's video. */
export interface IAutoMovieRenderDrawnVideoProps {
  /**
   * The opened draw session. One without `depth` cannot measure a shot's
   * depth, so its depth channel draws each frame over its own range.
   */
  session: Pick<
    AutoMovieRenderDrawSession,
    "subject" | "frame" | "flow"
  > &
    Partial<Pick<AutoMovieRenderDrawSession, "depth">>;
  /** Encoding controls; the frame format comes from the subject. */
  spec: Omit<IAutoMovieRenderSpec, "frameFormat">;
  /** Folder for frame files. */
  frameDir: string;
  /** Encoded output path. */
  outputPath: string;
  /**
   * Complete soundtrack, or null for none. A film gives the encoder one track,
   * into which all its sound is mixed; an encoding plan can hold several.
   */
  audio: string | null;
  /** Store one file whole. */
  write: (path: string, data: Uint8Array) => Promise<void>;
  /** Read one sound-list file whole. */
  read: (path: string) => Promise<Uint8Array>;
  /**
   * Encode no sound, though the subject has some. A transparent layer is always
   * silent.
   */
  silent?: boolean;
  /**
   * Optional compiled production reader supplying live staged body poses, shot
   * cameras across cuts, and environment sites for resolving sound sources when
   * mixing in-process (`#8847`, `#9001`). When omitted, any browser-prepared
   * `session.subject.soundSourcePreparation` is forwarded instead.
   */
  production?: IAutoMovieProductionReader | undefined;
  /**
   * Run FFmpeg on the written frame files with the arguments and completed draw
   * record. A host gives either this or `streamEncode`, which wins over it.
   */
  encode?: (
    args: readonly string[],
    drawn: Pick<
      IAutoMovieDrawnVideoResult,
      "frames" | "diagnostics" | "sound" | "cut" | "controls"
    >,
  ) => Promise<void>;
  /** Guide passes, tracks and flow to draw beside the film. */
  controls?: IAutoMovieRenderDrawnVideoProps.IControlOutput;
  /** Draw a transparent layer instead of the opaque film. */
  background?: "scene" | "transparent";
  /**
   * Memory for frames drawn ahead of the one being written, in bytes; 2^28 when
   * absent. More are asked for only while they shorten the time of a frame, and
   * the written files do not depend on it.
   */
  aheadBytes?: number;
  /** Optional SHA-256 implementation for the size and RGB bytes of each frame receipt. */
  rasterHost?: Pick<IAutoMovieRenderRasterHost, "digestSha256">;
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
   * Optional streaming video encoder host (Godot MovieWriter / FFmpeg stdin
   * pipe lifecycle). When supplied, frames stream straight into the encoder
   * without writing scratch frame PNGs to disk.
   */
  streamEncode?: IAutoMovieRenderDrawnVideoProps.IStreamEncoder;
}

/** The guide-pass and streaming-encoder contracts of a drawn video. */
export namespace IAutoMovieRenderDrawnVideoProps {
  /** The guide passes drawn beside the film and where they are written. */
  export interface IControlOutput {
    /**
     * Ids of the passes to draw beside the film, the subject's own among them,
     * admitted by `AutoMovieRenderDraw.admitControlPasses` before any frame is
     * drawn.
     */
    passes: readonly string[];
    /**
     * Folder for the unencoded control pictures, written as
     * `frame_<i>.<pass>.png`.
     */
    frameDir: string;
    /**
     * The depth pass's normalization; `linear` when absent. `linear` and
     * `inverse` measure the nearest and the farthest visible surface over all
     * frames of each shot before the first is drawn, so a surface at one
     * distance keeps its grey through the shot. A stated range holds for the
     * whole film. `relative` stretches every frame alone. Written to the
     * channel's convention record with the ranges in metres.
     */
    depth?: IAutoMovieDepthRange | IAutoMovieDepthRange["law"] | "relative";
    /**
     * The settings of the pose pass in the text of a request, which name the
     * landmark set that it draws of every body that has one; `bone-segments`,
     * a line for each bone of any rig, when absent. Written to the channel's convention record.
     */
    pose?: string;
    /**
     * Settings of the other passes by pass id, in the text of a request, such
     * as `{ outline: "3" }`; the defaults of a pass that is left out.
     * Written to each channel's convention record.
     */
    settings?: Readonly<Record<string, string>>;
    /**
     * Points to follow through the film, recorded beside the channels. They
     * need at least one pass.
     */
    tracks?: readonly IAutoMovieTrackSeed[];
    /**
     * Write the forward optical flow from each frame to the next beside the
     * channels, as `IAutoMovieControlRecordFlow` states. It needs at least one
     * pass.
     */
    flow?: boolean;
  }

  /** Raster, clock and alpha metadata handed to a streaming encoder at start. */
  export interface IStreamFormat {
    /** Output frame width in pixels. */
    readonly width: number;
    /** Output frame height in pixels. */
    readonly height: number;
    /** Exact number of frames to be streamed. */
    readonly frameCount: number;
    /** Exact rational presentation rate. */
    readonly frameRate: IAutoMovieProductionFrameRate;
    /** True when wrapping straight-alpha PNGs into `.mov`; false for opaque raw RGBA. */
    readonly transparent: boolean;
  }

  /** One drawn frame handed to a streaming encoder session. */
  export interface IStreamFrame {
    /** Top-down output RGBA bytes (`width * height * 4`). */
    readonly rgba: Uint8Array;
    /** Straight-alpha PNG bytes, supplied only for transparent renders. */
    readonly png?: Uint8Array;
  }

  /** Active streaming encoder session spanning one film render. */
  export interface IStreamEncoderSession {
    /**
     * Write one frame in index order, resolving once the encoder pipe accepts
     * it under backpressure.
     */
    writeFrame(frame: IStreamFrame): Promise<void>;
    /**
     * Close the encoder's input stream, wait for final encoding to finish, and
     * receive the completed draw record.
     */
    end(
      drawn: Pick<
        IAutoMovieDrawnVideoResult,
        "frames" | "diagnostics" | "sound" | "cut" | "controls"
      >,
    ): Promise<void>;
    /** Abort and release the streaming encoder after a draw or write failure. */
    abort(): Promise<void>;
  }

  /** Host factory that opens a streaming FFmpeg encoder before frame zero. */
  export interface IStreamEncoder {
    /**
     * Start the encoder with the planned `pipe:0` argument vector and stream
     * format before any frame is drawn.
     */
    begin(
      args: readonly string[],
      format: IStreamFormat,
    ): Promise<IStreamEncoderSession>;
  }
}
