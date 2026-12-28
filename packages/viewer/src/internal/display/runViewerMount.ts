import {
  AutoMovieRenderPass,
  AutoMovieRenderSceneRenderMode,
} from "@automovie/render";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";
import type { IViewerClock } from "../playback/IViewerClock";
import { clampViewerSecond } from "../playback/clampViewerSecond";
import { moveViewerClock } from "../playback/moveViewerClock";
import { readViewerClock } from "../playback/readViewerClock";
import type { IViewerMount } from "./IViewerMount";
import { controlDisplayFrame } from "./controlDisplayFrame";
import { createDisplayClock } from "./createDisplayClock";
import { publishDisplayFrame } from "./publishDisplayFrame";
import { redrawDisplayFrame } from "./redrawDisplayFrame";
import { startMountClock } from "./startMountClock";

/**
 * Run a mount's frame loop: keep the viewport in step, ask the producer for
 * each frame's second, draw unless the producer did, and tell who listens.
 *
 * A canvas the page hides has nothing to draw on, so the producer is not
 * called, and the clock runs on until it is shown again. A canvas that changed
 * its size lost its picture, so the second shown is drawn again even while the
 * mount is frozen. An error stops the loop, releases the mount and is thrown.
 *
 * @param mount The mounted scene and its ports.
 * @returns The mount's controls.
 */
export function runViewerMount(
  mount: IViewerMount,
): Omit<AutoMovieViewer.IHandle, "renderer"> {
  const { canvas, scene, camera, frames, options }: IViewerMount = mount;
  // The mount draws the scene as it is built, which is what the first pass shows.
  const pass: string = AutoMovieRenderPass.list()[0]!.id;
  let running: boolean = true;
  let scheduled: number | undefined;
  const shouldDraw: AutoMovieViewer.IMountOptions["shouldDraw"] = options?.shouldDraw;
  let invalidated: boolean = false;
  function restored(): void {
    invalidated = true;
  }
  let frameControl: AutoMovieViewerDisplay.IFrameControl | undefined;
  function stopLoop(): void {
    running = false;
    const pending: number | undefined = scheduled;
    scheduled = undefined;
    AutoMovieRenderSceneRenderMode.restoreState([
      (): void => {
        if (pending !== undefined) frames.cancel(pending);
      },
      (): void => {
        if (shouldDraw) canvas.removeEventListener("webglcontextrestored", restored);
      },
      (): void => frameControl?.dispose(),
    ]);
  }
  try {
    let told: AutoMovieViewerDisplay.IDrawingSize | null = null;
    function synchronizeViewport(): ReturnType<IViewerMount["follow"]> {
      const followed: ReturnType<IViewerMount["follow"]> = mount.follow();
      if (followed.size !== null && followed.size !== told) {
        told = followed.size;
        options?.onSize?.(followed.size);
      }
      return followed;
    }
    if (shouldDraw) canvas.addEventListener("webglcontextrestored", restored);
    synchronizeViewport();

    // Seconds come from the film clock, counted from the instant it was held.
    const played: IViewerClock = startMountClock(options?.clock);
    let anchorMs: number | null = null;
    const clock: AutoMovieViewerDisplay.IClock = createDisplayClock();
    let lastCompleted: Completed | undefined;
    let completions: number = 0;
    let drawings: number = 0;
    let lastDrawn: number = 0;
    let producing: boolean = false;
    let refused: boolean = false;
    function active(): void {
      if (!running) throw new Error("The mounted viewer is closed.");
    }
    const ownedControl: AutoMovieViewerDisplay.IFrameControl =
      controlDisplayFrame({
        camera,
        currentSeconds: (): number => clock.current(),
        assertActive: active,
        rebase: (seconds: number): void => {
          moveViewerClock(played, within(seconds), true);
          anchorMs = null;
        },
        redraw: (seconds: number): void => redraw(within(seconds)),
        freezeCompleted: options?.freezeCompleted,
      });
    frameControl = ownedControl;
    function within(seconds: number): number {
      // A second before the start is refused by the control, not moved.
      return seconds < 0
        ? seconds
        : clampViewerSecond(played.transport.interval, seconds);
    }
    function drawn(seconds: number): void {
      lastDrawn = seconds;
      options?.onDrawn?.({ canvas, seconds, index: drawings++ });
    }
    function draw(seconds: number, explicitDraw: boolean = false): void {
      active();
      clock.run(seconds, (): void => {
        const outer: boolean = producing;
        producing = true;
        let handled: boolean;
        try {
          handled = mount.onFrame(seconds) === true;
          if (!running) return;
          refused = !handled && !mount.render();
        } finally {
          producing = outer;
        }
        if (refused) return;
        // Explicit handled redraws are admitted by the enclosing freshness
        // boundary, or by the original producer's own completeFrame call.
        // Automatic completion here would relabel an unchanged untimed record.
        if (!handled || !explicitDraw)
          complete(
            handled
              ? undefined
              : { scene, camera, pass, elapsedSeconds: seconds },
            explicitDraw ? seconds : undefined,
            explicitDraw,
          );
        if (running) drawn(seconds);
      });
    }
    function complete(
      ordinary?: Completed,
      seconds?: number,
      explicitDraw: boolean = false,
    ): void {
      active();
      const completed: Completed | undefined =
        options?.completedFrame?.() ?? ordinary;
      if (completed !== undefined)
        publishCompleted(completed, seconds, explicitDraw);
    }
    function publishCompleted(
      completed: Completed,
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
      publishDisplayFrame({
        canvas,
        frame: { ...completed, elapsedSeconds, control: ownedControl.control },
        explicitDraw,
      });
    }
    function redraw(seconds: number): void {
      active();
      clock.run(seconds, (): void => {
        const { redrawCompleted }: AutoMovieViewer.IMountOptions =
          options ?? {};
        redrawDisplayFrame({
          seconds,
          options: {
            completedCount: (): number => completions,
            completedSeconds: (): number => clock.current(),
            readFrame: (): Completed | undefined => options?.completedFrame?.(),
            produce: (time: number): void => {
              if (redrawCompleted === undefined) return draw(time, true);
              const outer: boolean = producing;
              producing = true;
              try {
                redrawCompleted(time);
              } finally {
                producing = outer;
              }
            },
            publish: (frame: Completed, time: number): void =>
              publishCompleted(frame, time, true),
          },
        });
        if (redrawCompleted !== undefined && running) drawn(seconds);
      });
    }

    const stop: () => void = AutoMovieRenderSceneRenderMode.restoreOnce(
      (): void => mount.release(stopLoop),
    );
    function loop(nowMs: number): void {
      scheduled = undefined;
      if (!running) return;
      anchorMs ??= nowMs;
      // A redraw or a producer below may hold the clock at another second.
      try {
        const { size, changed }: ReturnType<IViewerMount["follow"]> =
          synchronizeViewport();
        if (size === null) {
          if (shouldDraw) invalidated = true;
        } else {
          // A lost drawing buffer needs the completed picture even while
          // frozen. Coalesce restoration and resize in the same frame.
          if (changed || invalidated) {
            invalidated = false;
            if (completions > 0 && !refused) redraw(clock.current());
            else if (drawings > 0) draw(lastDrawn);
          }
          ownedControl.frame((): void => {
            if (completions > 0 && !refused && shouldDraw?.() === false) return;
            if (!running) return;
            draw(
              readViewerClock(played, (nowMs - (anchorMs ??= nowMs)) / 1000)
                .second,
            );
          });
        }
        if (running) scheduled = frames.request(loop);
      } catch (error) {
        if (options?.onError === undefined) {
          AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
        } else {
          let reported: unknown = error;
          try {
            AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
          } catch (restored) {
            reported = restored;
          }
          options.onError(reported);
        }
      }
    }
    scheduled = frames.request(loop);

    return {
      completeFrame: (seconds: number | undefined): void => {
        active();
        function publish(): void {
          complete({ scene, camera, pass }, seconds, true);
        }
        if (seconds === undefined) publish();
        else clock.run(seconds, publish);
        // Inside the producer the frame is told once, when it is finished.
        if (!producing) drawn(clock.current());
      },
      stop,
    };
  } catch (error) {
    AutoMovieRenderSceneRenderMode.restoreState([stopLoop], { error });
  }
}

/** A completed frame before the mount adds its own control. */
type Completed = Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">;
