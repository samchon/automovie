import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureSampling,
  IAutoMovieCaptureSamplingMovement,
  IAutoMovieCaptureSubject,
  IAutoMovieDrawCall,
  IAutoMovieDrawDepthCall,
  IAutoMovieDrawDepthResult,
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnPicture,
} from "@automovie/interface";

import type { IDrawSession } from "../internal/draw-session/IDrawSession";
import { closeDrawSession } from "../internal/draw-session/closeDrawSession";
import { depthDrawSession } from "../internal/draw-session/depthDrawSession";
import { drawSessionCall } from "../internal/draw-session/drawSessionCall";
import { drawSessionCell } from "../internal/draw-session/drawSessionCell";
import { drawSessionFrame } from "../internal/draw-session/drawSessionFrame";
import { flowDrawSession } from "../internal/draw-session/flowDrawSession";
import { movementDrawSession } from "../internal/draw-session/movementDrawSession";
import { openDrawSession } from "../internal/draw-session/openDrawSession";
import type { IAutoMovieRenderDrawActivity } from "./IAutoMovieRenderDrawActivity";
import type { IAutoMovieRenderDrawFrameOptions } from "./IAutoMovieRenderDrawFrameOptions";
import type { IAutoMovieRenderDrawFrameTransport } from "./IAutoMovieRenderDrawFrameTransport";
import type { IAutoMovieRenderDrawPage } from "./IAutoMovieRenderDrawPage";
import type { IAutoMovieRenderDrawProps } from "./IAutoMovieRenderDrawProps";

/**
 * A host's hold on one draw page: the props injected before it loaded, the
 * subject it described, and the calls that turn cells and frames into pictures
 * through its draw function.
 *
 * Every picture a host saves comes through `draw`, `drawing` or `frame`, which
 * call the page's draw function and decode what it returns; the session never
 * screenshots the page and injects no style into it. Each call is bounded by
 * the session's timeout, so a subject that never reports ready fails the call
 * with the cell or frame it was drawing instead of holding the host forever.
 * `draw`, `drawing` and `frame` calls may overlap: the page draws them one at
 * a time in call order, reading one back while it places the next, and a
 * call's timeout starts once the call before it has answered, so its wait
 * behind that call spends none of it. Call `close` while no draw is pending.
 *
 * ```ts
 * const session = await AutoMovieRenderDrawSession.open({
 *   page,
 *   url,
 *   props: { subject: "starter", props: null },
 *   backend: "swiftshader; Chromium 131",
 *   timeout: 120_000,
 * });
 * const plan = planCapture({
 *   request,
 *   subject: session.subject,
 *   cuts: [],
 * });
 * await runCapture({
 *   plan,
 *   draw: (cell) => session.drawing(cell, plan),
 *   folder,
 *   revision,
 *   match: "cell",
 * });
 * await session.close();
 * ```
 */
export class AutoMovieRenderDrawSession {
  /** The subject the page created, as a capture plans against it. */
  public readonly subject: IAutoMovieCaptureSubject;

  /** The WebGL renderer string the page reported. */
  public readonly renderer: string;

  /**
   * What every drawn row records as its backend: the host's launch description,
   * then the renderer string.
   */
  public readonly backend: string;

  /** The opened page this class operates on. */
  private readonly session_: IDrawSession;

  /**
   * Hold an opened page; `open` prepares it.
   */
  private constructor(session: IDrawSession) {
    this.session_ = session;
    this.subject = session.subject;
    this.renderer = session.renderer;
    this.backend = session.backend;
  }

  /**
   * Inject the props, load the draw page, wait for its draw function and
   * describe its subject.
   *
   * Each bounded page operation gets the session timeout. When requested,
   * report host requests and their successful completions. When the page stops
   * responding, the last receipt identifies the pending host operation. A
   * rejected open leaves page cleanup with the caller.
   */
  public static async open(
    props: AutoMovieRenderDrawSession.IOpenProps,
  ): Promise<AutoMovieRenderDrawSession> {
    return new AutoMovieRenderDrawSession(await openDrawSession(props));
  }

  /**
   * Draw one call and decode its picture.
   *
   * Its timeout starts once the session's previous draw call has answered or
   * run out of time. It rejects when the page's draw throws, when it does not
   * answer within the timeout, naming `what`, and when the picture is not the
   * call's raster.
   */
  public draw(
    call: IAutoMovieDrawCall,
    what: string,
  ): Promise<IAutoMovieDrawnPicture> {
    return drawSessionCall(this.session_, call, what);
  }

  /**
   * The capture run's draw function: draw one planned cell through
   * `AutoMovieRenderDraw.planCall`, returning its picture with the legend of
   * its marks in the top-left corner, the legend texts and the inspection's
   * labels for the run to stamp, the session's backend, the
   * resolved camera as JSON with the fixed view text that draws it again, and
   * the paths each pattern resolved to. Source-backed trail segments keep the
   * settled draw's exact played clocks and positions for capture.
   */
  public drawing(
    cell: IAutoMovieCaptureCell,
    plan: Pick<IAutoMovieCapturePlan, "subject" | "times" | "layout">,
  ): Promise<IAutoMovieCaptureDrawing> {
    return drawSessionCell(this.session_, cell, plan);
  }

  /**
   * Draw one delivered frame in every given pass through the subject's own
   * camera, at its raster, one draw call per pass in the order given. With
   * `background` `transparent` the page draws over a transparent background and
   * returns straight alpha. When `diagnosticPass` is given, only that pass
   * collects diagnostics. `options` give the passes' settings and ask the
   * first pass for picks and tracked points.
   */
  public frame(
    seconds: number,
    passes: readonly string[],
    inspectionDiagnostics?: IAutoMovieDrawCall["inspectionDiagnostics"],
    background?: IAutoMovieDrawCall["background"],
    diagnosticPass?: string,
    options?: IAutoMovieRenderDrawFrameOptions,
  ): Promise<IAutoMovieDrawnPass[]> {
    return drawSessionFrame(
      this.session_,
      seconds,
      passes,
      inspectionDiagnostics,
      background,
      diagnosticPass,
      options,
    );
  }

  /**
   * Measure the forward optical flow from the film picture at
   * `call.seconds` to the one at `call.next`, through the subject's own camera
   * at the call's raster: per pixel from the top-left, how far in pixels the
   * surface point its centre shows moves, `x` right and `y` down, with `1e10`
   * in both where the flow is unknown. It is ordered and timed with the draw
   * calls, and rejects naming `what`.
   */
  public flow(
    call: IAutoMovieDrawFlowCall,
    what: string,
  ): Promise<Float32Array> {
    return flowDrawSession(this.session_, call, what);
  }

  /**
   * Measure the nearest and the farthest surface the film picture at
   * `call.seconds` shows through the subject's own camera at the call's
   * raster, with the shot it shows. A film's depth channel joins them into one
   * range for each shot. It rejects naming `what`.
   */
  public depth(
    call: IAutoMovieDrawDepthCall,
    what: string,
  ): Promise<IAutoMovieDrawDepthResult> {
    return depthDrawSession(this.session_, call, what);
  }

  /**
   * The seconds a capture by movement draws: the frames between which nothing
   * goes farther than the stated share of the picture through the subject's own
   * camera. A range outside the subject comes back as it is, for the plan to
   * refuse. It rejects naming `what`.
   */
  public movement(
    sampling: IAutoMovieCaptureSamplingMovement,
    what: string,
  ): Promise<IAutoMovieCaptureSampling> {
    return movementDrawSession(this.session_, sampling, what);
  }

  /** Close the page. */
  public close(): Promise<void> {
    return closeDrawSession(this.session_);
  }
}

export namespace AutoMovieRenderDrawSession {
  /** The page and browser operations needed to open a draw session. */
  export interface IOpenProps {
    /** A fresh page. The caller retains it until `open` resolves. */
    page: IAutoMovieRenderDrawPage;

    /** Address of the page that installs the draw function. */
    url: string;

    /** Subject selection and data given to the page. */
    props: IAutoMovieRenderDrawProps;

    /** The host's selected backend and browser description. */
    backend: string;

    /**
     * Budget of each page call in milliseconds. With `progress` it is the
     * longest silence of the page inside a call, and no call has a total.
     */
    timeout: number;

    /**
     * Listens to the page's reports, such as the events of its
     * `__automovieMotionProgress`: calls the listener at each one until the
     * returned function is called.
     */
    progress?: (listener: () => void) => () => void;

    /** Receive requests and acknowledged completions during the session. */
    observe?: (activity: IAutoMovieRenderDrawActivity) => void;

    /**
     * Optional binary frame transport hosted on the draw page's loopback
     * server so raw RGBA pixels bypass CDP JSON serialization.
     */
    frameTransport?: IAutoMovieRenderDrawFrameTransport;
  }
}
