import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanPreparedPlayback } from "./internal/HumanPreparedPlayback";
import { HumanSegmentPose } from "./internal/HumanSegmentPose";

/**
 * Hand an action plan's own phase evaluators to the performance that displays
 * it.
 *
 * A law whose motion is already in closed form per phase (a swim stroke, a
 * cartwheel, a tool cycle) attaches those phases to its plan, and the display
 * reads each second from the phase that covers it instead of resolving the
 * plan's `posture` reader afresh. The plan keeps its `posture` reader for every
 * other consumer. Use `rebind` after a modifier replaces a plan's `posture`
 * with one composed over it. Skill and seed change nothing here.
 */
export namespace AutoMovieMotionHumanPlayback {
  /**
   * Bind a copy of the phases to the plan, as `plan.playback`.
   *
   * The phases are closed intervals on the action's own clock, in seconds from
   * 0 to `plan.duration`; at a second two phases share, the earlier listed one
   * owns it. A phase with `prepare` is read only after the performance has
   * placed the action and run `prepare` once. A read by any body other than
   * `body` uses the plan's `posture` reader instead.
   *
   * @param plan The plan the phases stand for; its `playback` is replaced.
   * @param body The body the phases were authored for. Only its identity is
   *   kept.
   * @param source The phases, their mode and optional setup.
   */
  export function attach(
    plan: IAutoMovieMotionHumanActionPlan,
    body: Pick<IAutoMovieMotionHumanBody, "skeleton">,
    source: IAutoMovieMotionHumanPlayback,
  ): void {
    HumanPreparedPlayback.attach(plan, body, source);
  }

  /**
   * Bind a plan whose `posture` a modifier replaced with one composed over its
   * predecessor's: one `posture`-mode phase over the whole action that reads
   * the new `posture`, keeping the predecessor's `prepare` setup.
   *
   * A composed posture never reuses a fit the predecessor resolved alone.
   *
   * @param plan The plan with the composed `posture` reader.
   * @param predecessor The plan it was composed over.
   * @param body The body both were authored for.
   * @returns `plan`, rebound.
   */
  export function rebind(
    plan: IAutoMovieMotionHumanActionPlan,
    predecessor: IAutoMovieMotionHumanActionPlan,
    body: Pick<IAutoMovieMotionHumanBody, "skeleton">,
  ): IAutoMovieMotionHumanActionPlan {
    return HumanPreparedPlayback.rebindPosture(plan, predecessor, body);
  }

  /**
   * The pose an action displays at a film second, as the performance shows
   * it: the action's posture with its carried holds, overlays, weapon stops,
   * entering transition, range-of-motion clamp and planted contacts.
   *
   * Use it inside `IAutoMovieMotionHumanPlayback.preparePlaced`, which hands
   * over the person and the placed action, to read what the action shows
   * before preparing native phases on it. It reads the action whether or not
   * it is the person's active one at that second.
   *
   * @param person The person the performance placed.
   * @param segment The placed action.
   * @param seconds Film seconds.
   * @returns The displayed pose.
   */
  export function shown(
    person: IAutoMovieMotionHumanSegment.IPerson,
    segment: IAutoMovieMotionHumanSegment,
    seconds: number,
  ): IAutoMoviePose {
    return HumanSegmentPose(person, segment, seconds);
  }
}
