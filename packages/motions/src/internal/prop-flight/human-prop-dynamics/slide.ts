import { AutoMovieEngineGravity, AutoMovieEngineMotionTrajectory } from "@automovie/engine";
import type { IAutoMovieMotionHumanPropDynamics, IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import type { IPiece as IHumanPropDynamicsPiece } from "./IPiece";
import { spans as humanPropDynamicsSpans } from "./spans";
import { prepareInside as humanPropDynamicsPrepareInside } from "./prepareInside";
import { slideRelease as humanPropDynamicsSlideRelease } from "./slideRelease";
import { heldSlide as humanPropDynamicsHeldSlide } from "./heldSlide";
import { launchSlideStop } from "./launchSlideStop";
import { joined as humanPropDynamicsJoined } from "./joined";

/*
 * Props with mass and friction moved by the hands' force: a prop on the floor
 * slides under Newton's second law and Coulomb friction, a hinged prop turns
 * under its torque, and the pushing body leans so its weight balances the
 * reaction of the force it applies.
 *
 * - **Slide.** A prop of mass `m` at rest stays while the applied horizontal
 *   force is within the static friction `μs m g`; once moving it accelerates at
 *   `(F - μk m g) / m` against its motion (Coulomb's law), until it stops,
 *   where the static friction holds it again. Its position and speed are
 *   integrated at plan time by the engine's integrator, each stop located
 *   inside its step and the integration restarted there, so playback and seek
 *   read the same path.
 * - **Hinge.** A door of moment of inertia `I` about its hinge turns at `θ'' = τ
 *   / I` under the torque applied at its handle.
 * - **Lean.** A body pushing horizontally with a force `F` at the height `y` of
 *   its hands leans until its weight's moment about its feet, `M g h sin θ`,
 *   balances the push's reaction, `F y` (static moment balance).
 *
 * The prop's mass and its static and kinetic friction are its model's
 * (`IAutoMovieBody`), read by the caller; this module reads coefficients only.
 * First pass: rolling resistance is the kinetic coefficient the producer gives;
 * the push's force profile comes from the caller, since no pushing-strength
 * study has been read for it. `slideProp` offers the trajectory as the frame of
 * a prop in a performance. `hingeProp` supplies an articulation track. The film
 * authors each drive independently of the poses that follow the prop.
 */

/**
 * A slide's distance and speed along the push.
 *
 * Coulomb's law switches at rest: a sliding prop decelerates at the kinetic
 * friction until its speed reaches zero, and is then held by the static
 * friction for as long as the push stays within it. A fixed step that
 * straddles the stop would carry the kinetic deceleration past it, so the
 * stop is located inside its step and the integration restarted there at
 * rest: the switching point of a discontinuous right-hand side (Hairer,
 * Nørsett and Wanner, Solving Ordinary Differential Equations I, section
 * II.6). Sample held spans at step midpoints and ends, locating release
 * within the first bracket over the static threshold. Integrate only the
 * kinetic spans and stop at the falling zero of speed on their Hermite
 * curve. At each declared jump in the push
 * (`ISlide.breaks`), integration ends and restarts from the same state,
 * reading the push from the corresponding side of the jump.
 * Parameter props: The prop and the force.
 * Returns: The trajectory of `[distance, speed]`, the integrator's step its
 * first piece's and its knots those of all its pieces.
 */
export function slide(
  props: IAutoMovieMotionHumanPropDynamics.ISlide,
): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
  if (props.end <= props.start)
    throw new Error(
      `integrateMotionTrajectory: the interval ${props.start} to ${props.end} is not forward`,
    );
  const { mass } = props;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const held: number = props.friction * mass * g;
  const braked: number = props.kinetic * mass * g;
  const h: number = AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
  const pieces: IHumanPropDynamicsPiece[] = [];
  let x0: readonly number[] = [0, 0];
  for (const [start, end] of humanPropDynamicsSpans(props.start, props.end, props.breaks)) {
    const inside: (t: number) => number = humanPropDynamicsPrepareInside(start, end);
    function force(t: number): number {
      return props.force(inside(t));
    }
    function sliding(
      t: number,
      x: readonly number[],
    ): IAutoMovieIntegrateMotionTrajectory.IRate {
      return { dx: [x[1]!, (force(t) - braked) / mass] };
    }
    let second: number = start;
    while (second < end) {
      if (x0[1] === 0) {
        const release: number = humanPropDynamicsSlideRelease(second, end, h, force, held);
        if (release > second)
          pieces.push({
            end: release,
            path: humanPropDynamicsHeldSlide(second, release, h, x0[0]!),
          });
        second = release;
        if (second === end) break;

        // A falling event starting at zero needs its first positive lobe
        // bracketed on the launch step. Use the step's own Hermite data.
        const launchEnd: number = Math.min(end, second + h);
        if (launchEnd <= second)
          throw new Error(`A slide step cannot advance from ${second} s`);
        const launch: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
          AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
            f: sliding,
            x0,
            start: second,
            end: launchEnd,
            h: launchEnd - second,
          });
        const stop: number | undefined = launchSlideStop(
          launch.interval!(second),
        );
        if (stop !== undefined) {
          const distance: number = launch.at(stop).x[0]!;
          const rest: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
            humanPropDynamicsHeldSlide(stop, stop, h, distance);
          pieces.push({
            end: stop,
            path: {
              ...launch,
              end: stop,
              h,
              times: [second, stop],
              at: (t: number): IAutoMovieIntegrateMotionTrajectory.IState =>
                t < stop ? launch.at(t) : rest.at(t),
            },
          });
          second = stop;
          x0 = [distance, 0];
          if (second === end) pieces.push({ end, path: rest });
          continue;
        }
        second = launch.end;
        pieces.push({ end: second, path: { ...launch, h } });
        x0 = launch.at(second).x;
        if (second === end) break;
      }
      const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f: sliding,
          x0,
          start: second,
          end,
          events: [
            {
              g: (_t: number, x: readonly number[]): number => x[1]!,
              direction: "falling",
            },
          ],
        });
      second = path.end;
      pieces.push({ end: second, path });
      x0 = path.at(second).x;
      if (path.stopped !== undefined) {
        x0 = [x0[0]!, 0];
        if (second === end)
          pieces.push({ end, path: humanPropDynamicsHeldSlide(end, end, h, x0[0]!) });
      }
    }
  }
  return humanPropDynamicsJoined(props.start, props.end, pieces);
}
