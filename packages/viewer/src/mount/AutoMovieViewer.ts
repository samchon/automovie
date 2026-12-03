import {
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSceneResource,
  AutoMovieRenderSceneShadow,
} from "@automovie/render";
import * as THREE from "three";

import { AutoMovieViewerDisplay } from "../display/AutoMovieViewerDisplay";

/** Owns the imperative browser viewer's mount and renderer retirement lifecycle. */
export namespace AutoMovieViewer {
  /**
   * Handle returned by {@link AutoMovieViewer.mount}; call `stop()` to end the
   * loop and release the renderer, including any dissolve GPU state the frames
   * created.
   */
  export interface IHandle {
    /**
     * Renderer allocated by this mount and shared with the host's explicit
     * draws.
     */
    renderer: THREE.WebGLRenderer;

    /**
     * Publish immediately after this handle's original external draw completes.
     * Optional seconds are that draw's actual playback time; a guide redraw
     * preserves the completed clock when no new time is supplied.
     */
    completeFrame: (elapsedSeconds?: number) => void;

    /**
     * Stop the mounted loop and attempt each owned shadow, compositor and
     * renderer retirement; cleanup failures propagate.
     */
    stop: () => void;
  }

  /**
   * Context creation and original-producer completion settings for one mounted
   * viewer. These values configure output conditions; they do not independently
   * certify cross-hardware pixel equality or actual rendered appearance.
   */
  export interface IMountOptions {
    /**
     * Creation-time multisample antialiasing, true by default; false avoids
     * segment-edge blending without proving cross-GPU byte equality.
     */
    antialias?: boolean;

    /**
     * Fixed canvas pixel ratio; absence follows the current device ratio.
     * Capture hosts pin one for fixed output dimensions. CSS layout owns the
     * logical canvas dimensions.
     */
    pixelRatio?: number;

    /**
     * Creation-time native buffer preservation, false by default; an explicit
     * readback host must choose its required lifetime.
     */
    preserveDrawingBuffer?: boolean;

    /**
     * Return the original handled producer's completed scene/camera/pass, or
     * undefined when it has no completed observation.
     */
    completedFrame?: () =>
      | Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">
      | undefined;

    /**
     * Redraw the handled frame at the requested seconds through its original
     * producer and complete that draw synchronously. Restore supplies the saved
     * production time; ordinary redraw supplies the last completed time.
     * Refusal throws. Call completeFrame after the draw, or expose a distinct
     * new producer record through completedFrame; retaining the previous record
     * is not completion.
     */
    redrawCompleted?: (elapsedSeconds: number) => void;

    /**
     * Pause an independently owned producer clock/audio for the outermost
     * freeze. Return synchronous cleanup: resume=true on the last normal
     * release and resume=false when the mount stops. Nested freezes share this
     * lease. The mount suppresses animation ticks while frozen; explicit
     * redraw/restore still completes through the original producer. A throwing
     * acquisition owns rollback.
     */
    freezeCompleted?: () => (resume: boolean) => void;
  }
  /**
   * Synchronous outcome of one frame producer call. `true` means the producer
   * already drew the frame itself; `false` or `undefined` asks the mount for
   * its one default render of the scene.
   */
  export type FrameOutcome = boolean | undefined;

  /**
   * Produce one frame at the elapsed playback seconds and return its outcome
   * before returning control. The type admits no promise or other value, so a
   * producer cannot settle the current draw later.
   */
  export type FrameProducer = (elapsedSeconds: number) => FrameOutcome;

  /**
   * Mount a render loop on a canvas and return its controls. `onFrame` runs
   * once per animation frame; return `true` when it handled drawing itself.
   * Calling the returned handle's `stop()` releases the loop, scene shadow
   * products and renderer.
   */
  export function mount(
    canvas: HTMLCanvasElement,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    onFrame: AutoMovieViewer.FrameProducer,
    options?: AutoMovieViewer.IMountOptions,
  ): AutoMovieViewer.IHandle {
    const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
      canvas,
      antialias: options?.antialias ?? true,
      preserveDrawingBuffer: options?.preserveDrawingBuffer ?? false,
    });
    let running: boolean = true;
    let scheduled: number | undefined;
    let frameControl: AutoMovieViewerDisplay.IFrameControl | undefined;
    try {
      const resize: AutoMovieViewerDisplay.IViewportResizer =
        AutoMovieViewerDisplay.createViewportResize({ renderer, camera });
      function synchronizeViewport(): boolean {
        return resize(
          canvas.clientWidth || 1,
          canvas.clientHeight || 1,
          options?.pixelRatio ??
            (window.devicePixelRatio > 0 ? window.devicePixelRatio : 1),
        );
      }
      synchronizeViewport();

      let startMs: number | null = null;
      const clock: AutoMovieViewerDisplay.IClock =
        AutoMovieViewerDisplay.createClock();
      let timeOffset: number = 0;
      let lastCompleted:
        | Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">
        | undefined;
      let completions: number = 0;
      function active(): void {
        if (!running) throw new Error("The mounted viewer is closed.");
      }
      const ownedControl: AutoMovieViewerDisplay.IFrameControl =
        AutoMovieViewerDisplay.createFrameControl({
          camera,
          currentSeconds: (): number => clock.current(),
          assertActive: active,
          rebase: (seconds: number): void => {
            timeOffset = seconds;
            startMs = null;
          },
          redraw,
          freezeCompleted: options?.freezeCompleted,
        });
      frameControl = ownedControl;
      const control: NonNullable<
        AutoMovieViewerDisplay.ICompletedFrame["control"]
      > = ownedControl.control;
      function draw(seconds: number, explicitDraw: boolean = false): void {
        active();
        clock.run(seconds, (): void => {
          const handled: boolean = onFrame(seconds) === true;
          if (!running) return;
          if (!handled) {
            AutoMovieRenderSceneRenderMode.guardRetirement(scene);
            AutoMovieRenderSceneShadow.guardRetirement(scene, renderer);
            renderer.render(scene, camera);
          }
          // Explicit handled redraws are admitted by the enclosing freshness
          // boundary, or by the original producer's own completeFrame call.
          // Automatic completion here would relabel an unchanged untimed record.
          if (handled && explicitDraw) return;
          complete(
            handled
              ? undefined
              : { scene, camera, pass: "beauty", elapsedSeconds: seconds },
            explicitDraw ? seconds : undefined,
            explicitDraw,
          );
        });
      }
      function complete(
        ordinary?: Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">,
        seconds?: number,
        explicitDraw: boolean = false,
      ): void {
        active();
        const completed:
          | Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">
          | undefined = options?.completedFrame?.() ?? ordinary;
        if (completed !== undefined)
          publishCompleted(completed, seconds, explicitDraw);
      }
      function publishCompleted(
        completed: Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">,
        seconds?: number,
        explicitDraw: boolean = false,
      ): void {
        active();
        if (!explicitDraw && completed === lastCompleted) return;
        if (
          seconds !== undefined &&
          completed.elapsedSeconds !== undefined &&
          seconds !== completed.elapsedSeconds
        )
          throw new Error(
            "Requested completion time differs from the original producer's completed time.",
          );

        // An idle handled frame has not advanced the published viewport clock.
        const elapsedSeconds: number = clock.complete(
          seconds ?? completed.elapsedSeconds,
        );
        lastCompleted = completed;
        ++completions;
        AutoMovieViewerDisplay.publishCompletedFrame({
          canvas,
          frame: { ...completed, elapsedSeconds, control },
          explicitDraw,
        });
      }
      function redraw(seconds: number = clock.current()): void {
        active();
        clock.run(seconds, (): void => {
          AutoMovieViewerDisplay.redrawCompletedFrame({
            seconds,
            options: {
              completedCount: (): number => completions,
              completedSeconds: (): number => clock.current(),
              readFrame: ():
                | Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">
                | undefined => options?.completedFrame?.(),
              produce: (time: number): void => {
                if (options?.redrawCompleted !== undefined)
                  options.redrawCompleted(time);
                else draw(time, true);
              },
              publish: (
                frame: Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">,
                time: number,
              ): void => publishCompleted(frame, time, true),
            },
          });
        });
      }

      const stop: () => void = AutoMovieRenderSceneRenderMode.restoreOnce(
        (): void => {
          AutoMovieViewer.release(renderer, scene, (): void => {
            running = false;
            if (scheduled !== undefined) cancelAnimationFrame(scheduled);
            scheduled = undefined;
            ownedControl.dispose();
          });
        },
      );
      function loop(nowMs: number): void {
        scheduled = undefined;
        if (!running) return;
        if (startMs === null) startMs = nowMs;
        try {
          if (synchronizeViewport() && completions > 0) redraw(clock.current());
          ownedControl.frame((): void =>
            draw(timeOffset + (nowMs - startMs!) / 1000),
          );
          if (running) scheduled = requestAnimationFrame(loop);
        } catch (error) {
          AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
        }
      }
      scheduled = requestAnimationFrame(loop);

      return {
        renderer,
        completeFrame: (seconds: number | undefined): void => {
          active();
          function publish(): void {
            complete({ scene, camera, pass: "beauty" }, seconds, true);
          }
          if (seconds === undefined) publish();
          else clock.run(seconds, publish);
        },
        stop,
      };
    } catch (error) {
      AutoMovieRenderSceneRenderMode.restoreState(
        [
          (): void => {
            running = false;
            if (scheduled !== undefined) cancelAnimationFrame(scheduled);
          },
          (): void => {
            frameControl?.dispose();
          },
          (): void => {
            AutoMovieRenderSceneResource.releaseRenderer(renderer);
          },
        ],
        { error },
      );
    }
  }

  /**
   * End a loop, its native scene shadow products and owned renderer. The loop
   * must stop scheduling first; geometry and materials remain caller-owned.
   */
  export function release(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    stopLoop: () => void,
  ): void {
    AutoMovieRenderSceneRenderMode.restoreState([
      stopLoop,
      (): void => {
        AutoMovieRenderSceneShadow.resetTargets(scene, renderer);
      },
      (): void => {
        AutoMovieRenderSceneResource.releaseRenderer(renderer);
      },
    ]);
  }
}
