import { AutoMovieRenderSceneRenderMode } from "@automovie/render";
import * as THREE from "three";

import { createViewerCameraState } from "./internal/createViewerCameraState";
import { createViewerDisplayPublication } from "./internal/createViewerDisplayPublication";

import "./internal/declareCompletedFrameEvent";
/** Owns Viewer display clocks, completed-frame publication and saving. */
export namespace AutoMovieViewerDisplay {
  /** A completed display clock that distinguishes requests from drawn frames. */
  export interface IClock {
    /** Last committed display time in seconds. */
    current(): number;
    /** Run a producer under its requested scene time. */
    run(seconds: number, produce: () => void): void;
    /** Commit the requested time, or the active producer time, as completed. */
    complete(seconds?: number): number;
  }

  /** Ports for staging and publishing completed display generations. */
  export interface IPublicationRequest {
    /** Copy the original completed snapshot; false leaves pending state intact. */
    copy(): boolean;
    /** Start encoding/upload after a successful copy. */
    start(session: string, generation: number): void;
    /** Release the caller's pending snapshot and close publication. */
    release(): void;
  }

  /** Lifecycle controls for a completed display publication. */
  export interface IPublication {
    /** Whether publication remains available, including while staged. */
    active(): boolean;
    /** Stage an original snapshot without publishing its generation. */
    prepare(): boolean;
    /** Commit a staged snapshot or copy and publish the active display. */
    commit(session: string, generation: number): boolean;
    /** Copy and publish a changed display using its current identity. */
    changed(): boolean;
    /** Release resources and forbid further publication. */
    dispose(): void;
  }

  /** Inputs for copying and asynchronously saving completed display frames. */
  export interface ISaveRequest {
    /** Display canvas to copy when no custom paint port is supplied. */
    canvas: HTMLCanvasElement;
    /** Metadata observed at the completed draw boundary. */
    observe(): IDisplayMetadata | undefined;
    /** Paint existing visible layers onto the owned copy surface, when needed. */
    paint?(surface: HTMLCanvasElement): void;
    /** Retain the encoded completed bitmap for graphics recovery, when needed. */
    retain?(blob: Blob): void;
  }

  /** Native canvas event methods used to publish a completed frame. */
  export interface IFrameCanvas {
    /** Read the opt-in observer attribute. */
    getAttribute?(name: string): string | null;
    /** Dispatch the completed-frame event. */
    dispatchEvent?(
      event: HTMLElementEventMap["automovie:completed-frame"],
    ): boolean;
  }

  /** Inputs for publishing one completed frame to an opted-in canvas. */
  export interface IPublishCompletedFrameRequest {
    /** Canvas whose observer attribute controls event delivery. */
    canvas: IFrameCanvas;
    /** Facts read from the draw-completion owner. */
    frame: ICompletedFrame;
    /** Mark an explicit original redraw as changed. */
    explicitDraw?: boolean;
  }

  /** Inputs for a validated original-producer redraw. */
  export interface IRedrawCompletedFrameRequest {
    /** Requested scene time, seconds. */
    seconds: number;
    /** Completed-frame observations and callbacks owned by the mount. */
    options: IRedrawCompletedFrameOptions;
  }

  /** Producer observations and callbacks used to validate one redraw. */
  export interface IRedrawCompletedFrameOptions {
    /** Actual completed publication count. */
    completedCount(): number;
    /** Actual last completed scene seconds. */
    completedSeconds(): number;
    /** Current original-producer observation, absent before a completed draw. */
    readFrame(): Omit<ICompletedFrame, "control"> | undefined;
    /** Original draw; must throw if it refuses the requested state. */
    produce(seconds: number): void;
    /** Publish a newly supplied legacy observation at these seconds. */
    publish(frame: Omit<ICompletedFrame, "control">, seconds: number): void;
  }

  /** Frame controller inputs and the borrowed mount collaborators. */
  export interface IFrameControlRequest {
    /** Native camera owned by this mount. */
    camera: THREE.Camera;
    /** Actual completed scene time, in seconds. */
    currentSeconds(): number;
    /** Refuse operations after the mounted owner has stopped. */
    assertActive(): void;
    /** Rebase the mount clock before a restored draw or resumed tick. */
    rebase(seconds: number): void;
    /** Complete an original draw at these authoritative scene seconds. */
    redraw(seconds: number): void;
    /** Optional source pause; release(true) resumes, release(false) retires. */
    freezeCompleted?(): (resume: boolean) => void;
  }

  /** Frame operations and the state controller returned by frame control. */
  export interface IFrameControl {
    /** Typed capture and restoration controls. */
    control: NonNullable<ICompletedFrame["control"]>;
    /** Run one ordinary producer frame unless frozen. */
    frame(produce: () => void): void;
    /** Close the controller and retire a held producer without resuming it. */
    dispose(): void;
  }

  /** Create the clock, staging, saving and frame-control owners. */
  export function createClock(): AutoMovieViewerDisplay.IClock {
    let displayed: number = 0;
    let producing: number | undefined;
    function validate(seconds: number): void {
      if (seconds < 0)
        throw new Error(
          "A completed display clock requires nonnegative seconds.",
        );
    }
    return {
      current: (): number => displayed,
      run: (seconds: number, produce: () => void): void => {
        validate(seconds);
        const previous: number | undefined = producing;
        producing = seconds;
        try {
          produce();
        } finally {
          producing = previous;
        }
      },
      complete: (seconds?: number): number => {
        const next: number = seconds ?? producing ?? displayed;
        validate(next);
        displayed = next;
        return displayed;
      },
    };
  }

  /** Copy completed pixels and save them asynchronously with bounded work. */
  export function createSave(
    props: AutoMovieViewerDisplay.ISaveRequest,
  ): AutoMovieViewerDisplay.IPublication {
    /*
     * Copy a completed display before asynchronously encoding and saving it. The
     * caller owns completion, facts and commitment. One encoder/upload and one
     * latest pending bitmap bound work; failed snapshots retain the previous
     * pending and published frame. Owned superseded surfaces are released. Prepare
     * copies a provisional visible frame without starting an upload; commit admits
     * the same staged bitmap, or copies a direct active display. Commit/change
     * return whether synchronous copying succeeded; asynchronous encoding or HTTP
     * failures are reported separately and do not certify IO.
     */
    let sequence: number = 0;
    let running: boolean = false;
    const cancellation: AbortController = new AbortController();
    let reader: FileReader | undefined;
    function snapshot(): ICreateViewerDisplaySaveSnapshotResult | undefined {
      const observed: AutoMovieViewerDisplay.IDisplayMetadata | undefined =
        props.observe();
      if (observed === undefined) return undefined;
      const facts: AutoMovieViewerDisplay.IDisplayMetadata =
        structuredClone(observed);
      const surface: HTMLCanvasElement = document.createElement("canvas");
      try {
        if (props.paint !== undefined) props.paint(surface);
        else {
          surface.width = props.canvas.width;
          surface.height = props.canvas.height;
          const context: CanvasRenderingContext2D | null =
            surface.getContext("2d");
          if (context === null)
            throw new Error(
              "A 2D surface is required to retain the completed display.",
            );
          context.drawImage(props.canvas, 0, 0);
        }
        return {
          surface,
          metadata: {
            ...facts,
            width: surface.width,
            height: surface.height,
            displayedAt: new Date().toISOString(),
          },
        };
      } catch (cause) {
        surface.width = 0;
        surface.height = 0;
        throw cause;
      }
    }
    let pending: ICreateViewerDisplaySaveSnapshotResult | undefined;
    async function flush(): Promise<void> {
      if (pending === undefined || running || !publication.active()) return;
      const {
        surface,
        metadata,
      }: {
        surface: HTMLCanvasElement;
        metadata: AutoMovieViewerDisplay.IDisplayMetadata & {
          session?: string;
          generation?: number;
          width: number;
          height: number;
          displayedAt: string;
        };
      } = pending;
      pending = undefined;
      running = true;
      const sequenceId: number = ++sequence;
      try {
        const blob: Blob = await new Promise<Blob>(
          (
            resolve: (value: Blob | PromiseLike<Blob>) => void,
            reject: (reason?: unknown) => void,
          ): void => {
            surface.toBlob(
              (value: Blob | null): void =>
                value === null
                  ? reject(new Error("The displayed frame could not be encoded."))
                  : resolve(value),
              "image/png",
            );
            // The standard copies pixels before asynchronous serialization.
            surface.width = 0;
            surface.height = 0;
          },
        );
        if (!publication.active()) return;
        props.retain?.(blob);
        const data: string = await new Promise<string>(
          (
            resolve: (value: string | PromiseLike<string>) => void,
            reject: (reason?: unknown) => void,
          ): void => {
            const reading: FileReader = new FileReader();
            reader = reading;
            reading.onload = (): void => resolve(String(reading.result));
            reading.onerror = (): void =>
              reject(
                new Error("The encoded display could not be read.", {
                  cause: reading.error,
                }),
              );
            reading.onabort = (): void => reject(cancellation.signal.reason);
            reading.readAsDataURL(blob);
          },
        );
        reader = undefined;
        if (!publication.active()) return;
        const response: Response = await fetch("/display", {
          signal: cancellation.signal,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...metadata, sequence: sequenceId, png: data }),
        });
        if (!response.ok) throw new Error(await response.text());
      } catch (cause) {
        if (!cancellation.signal.aborted)
          console.warn("AUTOMOVIE_DISPLAY_SAVE " + String(cause));
      } finally {
        reader = undefined;
        surface.width = 0;
        surface.height = 0;
        running = false;
        if (pending !== undefined && publication.active()) void flush();
      }
    }
    function copy(): boolean {
      try {
        const completed: ICreateViewerDisplaySaveCompleted | undefined =
          snapshot();
        if (completed === undefined) return false;
        if (pending !== undefined) {
          pending.surface.width = 0;
          pending.surface.height = 0;
        }
        pending = completed;
        return true;
      } catch (cause) {
        console.warn("AUTOMOVIE_DISPLAY_SAVE " + String(cause));
        return false;
      }
    }
    const publication: AutoMovieViewerDisplay.IPublication =
      createViewerDisplayPublication({
        copy,
        start: (session: string, generation: number): void => {
          // The lifecycle calls start only after a successful original copy.
          pending!.metadata.session = session;
          pending!.metadata.generation = generation;
          void flush();
        },
        release: (): void => {
          cancellation.abort();
          reader?.abort();
          if (pending !== undefined) {
            pending.surface.width = 0;
            pending.surface.height = 0;
          }
          pending = undefined;
        },
      });
    return publication;
  }

  /** Create controls for mounted frame playback, restoration and freezing. */
  export function createFrameControl(
    options: AutoMovieViewerDisplay.IFrameControlRequest,
  ): AutoMovieViewerDisplay.IFrameControl {
    const cameraState: AutoMovieViewerDisplay.ICameraState =
      createViewerCameraState({ camera: options.camera });
    let leases: number = 0;
    let releaseProducer: ((resume: boolean) => void) | undefined;
    let closed: boolean = false;
    let failure: ICreateViewerFrameControlFailure | undefined;
    function active(): void {
      if (closed) throw new Error("The viewer frame controller is closed.");
      if (failure !== undefined) throw failure.error;
      options.assertActive();
    }
    const control: NonNullable<
      AutoMovieViewerDisplay.ICompletedFrame["control"]
    > = {
      capture: (): AutoMovieViewerDisplay.IFrameTransfer => {
        active();
        return {
          camera: cameraState.capture(),
          elapsedSeconds: options.currentSeconds(),
        };
      },
      restore: (state: AutoMovieViewerDisplay.IFrameTransfer): void => {
        active();
        const seconds: number = state.elapsedSeconds;
        if (seconds < 0) throw new Error("Viewer transfer has no valid time.");
        const previousCamera: AutoMovieViewerDisplay.ICameraStateSnapshot =
          cameraState.capture();
        const previousSeconds: number = options.currentSeconds();
        cameraState.restore(state.camera);
        try {
          options.rebase(seconds);
          options.redraw(seconds);
        } catch (error) {
          AutoMovieRenderSceneRenderMode.restoreState(
            [
              (): void => cameraState.restore(previousCamera),
              (): void => options.rebase(previousSeconds),
            ],
            { error },
          );
        }
      },
      redraw: (): void => {
        active();
        options.redraw(options.currentSeconds());
      },
      freeze: (): (() => void) => {
        active();
        if (leases === 0) releaseProducer = options.freezeCompleted?.();
        ++leases;
        return AutoMovieRenderSceneRenderMode.restoreOnce((): void => {
          if (closed || --leases !== 0) return;
          const release: ((resume: boolean) => void) | undefined =
            releaseProducer;
          releaseProducer = undefined;
          try {
            AutoMovieRenderSceneRenderMode.restoreState([
              (): void => options.rebase(options.currentSeconds()),
              (): void => {
                release?.(true);
              },
            ]);
          } catch (error) {
            failure = { error };
            throw error;
          }
        });
      },
    };
    return {
      control,
      frame: (produce: () => void): void => {
        active();
        if (leases === 0) produce();
      },
      dispose: AutoMovieRenderSceneRenderMode.restoreOnce((): void => {
        closed = true;
        leases = 0;
        const release: ((resume: boolean) => void) | undefined = releaseProducer;
        releaseProducer = undefined;
        release?.(false);
      }),
    };
  }

  /** Notify an opted-in canvas that the original producer completed a frame. */
  export function publishCompletedFrame(
    request: AutoMovieViewerDisplay.IPublishCompletedFrameRequest,
  ): void {
    /*
     * Notify a supported canvas subscriber from the actual draw-completion owner.
     * The application explicitly subscribes with the public canvas attribute;
     * ordinary unobserved renders allocate no event. Native synchronous DOM
     * delivery avoids SDK replacements and also works across separately bundled
     * consumers. An explicit original redraw is meaningful even when camera, clock
     * and model facts match the preceding frame: graphics recovery still needs new
     * pixels. Ordinary producers retain their supplied idle/change classification.
     *
     * A canvas's own `dispatchEvent` serves, and its listeners receive the event
     * typed through `HTMLElementEventMap`.
     *
     * Completion belongs to the original draw producer. This publisher contributes
     * capture authority without implementing validation or delivery gates.
     */
    const { canvas, frame, explicitDraw = false } = request;
    if (canvas.getAttribute?.("data-automovie-frame-observer") !== "on") return;
    canvas.dispatchEvent?.(
      new CustomEvent<AutoMovieViewerDisplay.ICompletedFrame>(
        "automovie:completed-frame",
        { detail: explicitDraw ? { ...frame, changed: true } : frame },
      ),
    );
  }

  /** Validate and perform an original synchronous redraw at one scene time. */
  export function redrawCompletedFrame(
    request: AutoMovieViewerDisplay.IRedrawCompletedFrameRequest,
  ): void {
    const { seconds, options } = request;
    if (seconds < 0) throw new Error("A redraw requires nonnegative seconds.");
    const before: number = options.completedCount();
    const previous: Omit<AutoMovieViewerDisplay.ICompletedFrame, "control"> | undefined =
      options.readFrame();
    options.produce(seconds);
    if (options.completedCount() === before) {
      const current: Omit<AutoMovieViewerDisplay.ICompletedFrame, "control"> | undefined =
        options.readFrame();
      if (current === undefined || current === previous)
        throw new Error(
          "The original viewer producer did not complete a new redraw.",
        );
      if (
        current.elapsedSeconds !== undefined &&
        current.elapsedSeconds !== seconds
      )
        throw new Error(
          "The original viewer producer completed a different scene time.",
        );
      options.publish(current, seconds);
    }
    if (
      options.completedCount() === before ||
      options.completedSeconds() !== seconds
    )
      throw new Error(
        "The original viewer producer did not complete the requested scene time.",
      );
  }

  /**
   * Detached native camera state that a frame control's camera transfer
   * restores. Vectors and lens values are local native camera data, not a world
   * hierarchy.
   */
  export interface ICameraStateSnapshot {
    /** Native camera class identity; restore requires the same current class. */
    type: string;

    /** Local metre translation, x/y/z. */
    position: THREE.Vector3Tuple;

    /** Local x/y/z/w orientation copied without implicit normalization. */
    quaternion: THREE.QuaternionTuple;

    /** Nonzero dimensionless local axis scales. */
    scale: THREE.Vector3Tuple;

    /** Nonzero camera-up vector used by controls. */
    up: THREE.Vector3Tuple;

    /** Native 32-bit layer bitmask. */
    layers: number;

    /**
     * Native column-major projection values, checked against restored lens
     * state.
     */
    projection: THREE.Matrix4Tuple;

    /** Full-raster view offset, including its enabled flag, or omission by null. */
    view: THREE.PerspectiveCamera["view"];

    /**
     * Native lens scalars: degree fov, metre clip/focus, millimetre film
     * fields.
     */
    lens: ICameraLens;
  }

  /** A native camera's lens, discriminated by its projection kind. */
  export type ICameraLens = IPerspectiveCameraLens | IOrthographicCameraLens;

  /**
   * Perspective lens scalars: degree field of view, metre clip and focus
   * distances, and millimetre film gauge and offset.
   */
  export interface IPerspectiveCameraLens {
    /** Perspective projection. */
    kind: "perspective";

    /** Vertical field of view, degrees. */
    fov: number;

    /** Frustum aspect ratio, width over height. */
    aspect: number;

    /** Near clip distance, metres. */
    near: number;

    /** Far clip distance, metres. */
    far: number;

    /** Dimensionless zoom factor. */
    zoom: number;

    /** Film width, millimetres. */
    filmGauge: number;

    /** Horizontal film offset, millimetres. */
    filmOffset: number;

    /** Focus distance, metres. */
    focus: number;
  }

  /** Orthographic lens scalars: frustum sides and clip planes in metres. */
  export interface IOrthographicCameraLens {
    /** Orthographic projection. */
    kind: "orthographic";

    /** Left frustum side, metres. */
    left: number;

    /** Right frustum side, metres. */
    right: number;

    /** Top frustum side, metres. */
    top: number;

    /** Bottom frustum side, metres. */
    bottom: number;

    /** Near clip distance, metres. */
    near: number;

    /** Far clip distance, metres. */
    far: number;

    /** Dimensionless zoom factor. */
    zoom: number;
  }

  /**
   * A mounted frame's transfer state, captured and restored by its frame
   * controller: the native camera and the scene time it was drawn at.
   */
  export interface IFrameTransfer {
    /** Native camera state of the completed view. */
    camera: ICameraStateSnapshot;

    /** Scene seconds of the completed view, finite and nonnegative. */
    elapsedSeconds: number;
  }

  /**
   * The original scene/camera at an owning producer's completed draw boundary.
   * A controller, when supplied, owns typed state capture/restoration.
   * Consumers observe synchronously and must not treat requested state as
   * rendered facts.
   */
  export interface ICompletedFrame {
    /**
     * Native camera used by the original draw; composite layer cameras belong
     * in facts.
     */
    camera: THREE.Camera;

    /**
     * Original drawn scene; composite facts retain each layer's observed
     * objects.
     */
    scene: THREE.Scene;

    /** Pass actually drawn, including the original producer's handled composite. */
    pass: string;

    /**
     * Seconds of this completed producer state, when its owner exposes a clock.
     * Idle requests do not advance it; a guide redraw preserves the last time.
     * Absence means no clock was supplied, rather than an observed zero.
     */
    elapsedSeconds?: number;

    /** Additional actual frame facts supplied by a handled-composite owner. */
    facts?: object;

    /** Numerical editors require their application transaction before admission. */
    requiresApplication?: boolean;

    /**
     * True when the producer's native controls or model/display transitions
     * changed this view, including an explicit redraw. False marks an idle draw
     * whose exact facts still remain observable; absent preserves eager saving.
     * Application-document changes independently require updated display
     * facts.
     */
    changed?: boolean;

    /** Actual application controller; its state is serialized only by its owner. */
    control?: ICompletedFrameControl;
  }

  /** The control object of {@link ICompletedFrame}. */
  export type ICompletedFrameControl = {
    /** Capture application-owned state corresponding to the live completed view. */
    capture: () => IFrameTransfer;

    /** Restore a state this controller captured. */
    restore: (state: IFrameTransfer) => void;

    /** Synchronously redraw through the original producer or report failure. */
    redraw?: () => void;

    /**
     * Hold animation while retaining the completed view. Nested leases release
     * independently; only the last normal release resumes the owning clock.
     * Explicit redraw/restoration remains available during the hold.
     */
    freeze?: () => () => void;
  };

  /**
   * Facts from the owner of an actually completed interactive display.
   * Application identity and requested values remain separate from
   * observations. This transport record establishes no review acceptance.
   */
  export interface IDisplayMetadata {
    /** Actual loaded application source identity. */
    revision: string;

    /** Native device reported by the completed producer. */
    renderer: string;

    /** Application-owned displayed document, model, pass and view identity. */
    address: object;

    /** Actual camera pose and projection sampled at completion. */
    camera: object;

    /** Separately identified requests or other application-owned facts. */
    [key: string]: unknown;
  }

  /** Camera state capture and restoration through its native lens and transform. */
  export interface ICameraState {
    /** Capture supported camera state. */
    capture(): ICameraStateSnapshot;
    /** Restore a compatible snapshot without mutating on refusal. */
    restore(state: ICameraStateSnapshot): void;
  }

  /** Camera supplied to its native transfer owner. */
  export interface ICameraStateRequest {
    /** Detached auto-updating perspective or orthographic camera. */
    camera: THREE.Camera;
  }

  /** Renderer and perspective camera whose viewport are synchronized. */
  export interface IViewportResizeRequest {
    /** Renderer whose drawing buffer is resized. */
    renderer: Pick<
      THREE.WebGLRenderer,
      "getSize" | "getPixelRatio" | "setDrawingBufferSize"
    >;
    /** Perspective camera whose aspect follows the CSS dimensions. */
    camera: THREE.PerspectiveCamera;
  }

  /** Reports whether a viewport resize changed the raster or projection. */
  export type IViewportResizer = (
    width: number,
    height: number,
    pixelRatio: number,
  ) => boolean;

  /** Canvas style and CSS dimensions for a capture host. */
  export interface IApplyCaptureCanvasSizeRequest {
    /** Canvas-like object whose CSS dimensions are set. */
    canvas: IApplyCaptureCanvasSizeRequestCanvas;
    /** CSS width in pixels. */
    width: number;
    /** CSS height in pixels. */
    height: number;
  }

  /** The canvas object of {@link IApplyCaptureCanvasSizeRequest}. */
  export type IApplyCaptureCanvasSizeRequestCanvas = {
    /** The canvas style whose CSS width and height are set. */
    style: Pick<HTMLCanvasElement["style"], "width" | "height">;
  };

  /** Create a synchronizer for CSS viewport dimensions and renderer raster. */
  export function createViewportResize(
    request: AutoMovieViewerDisplay.IViewportResizeRequest,
  ): AutoMovieViewerDisplay.IViewportResizer {
    const { renderer, camera } = request;
    const size: THREE.Vector2 = new THREE.Vector2();
    return (width: number, height: number, pixelRatio: number): boolean => {
      if (width <= 0 || height <= 0 || pixelRatio <= 0)
        throw new Error(
          "Viewer viewport requires positive CSS dimensions and a positive pixel ratio.",
        );
      if (
        ![Math.floor(width * pixelRatio), Math.floor(height * pixelRatio)].every(
          (extent: number): boolean => extent > 0 && extent <= 0xffffffff,
        )
      )
        throw new Error(
          "Viewer drawing-buffer dimensions must fit positive canvas unsigned-long extents.",
        );
      renderer.getSize(size);
      const rasterChanged: boolean =
        size.x !== width ||
        size.y !== height ||
        renderer.getPixelRatio() !== pixelRatio;
      const projectionChanged: boolean = camera.aspect !== width / height;
      if (!rasterChanged && !projectionChanged) return false;
      if (rasterChanged) renderer.setDrawingBufferSize(width, height, pixelRatio);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      return true;
    };
  }

  /**
   * Apply positive CSS dimensions to the capture canvas; nonpositive dimensions
   * leave it unchanged.
   */
  export function applyCaptureCanvasSize(
    request: AutoMovieViewerDisplay.IApplyCaptureCanvasSizeRequest,
  ): void {
    if (request.width <= 0 || request.height <= 0) return;
    request.canvas.style.width = `${request.width}px`;
    request.canvas.style.height = `${request.height}px`;
  }
}

interface ICreateViewerDisplaySaveSnapshotResult {
  surface: HTMLCanvasElement;
  metadata: AutoMovieViewerDisplay.IDisplayMetadata & {
    session?: string;
    generation?: number;
    width: number;
    height: number;
    displayedAt: string;
  };
}

interface ICreateViewerDisplaySaveCompleted {
  surface: HTMLCanvasElement;
  metadata: AutoMovieViewerDisplay.IDisplayMetadata & {
    session?: string;
    generation?: number;
    width: number;
    height: number;
    displayedAt: string;
  };
}

interface ICreateViewerFrameControlFailure {
  error: unknown;
}
