import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IPrepareToolPlaybackProps } from "./prepare-tool-playback/IPrepareToolPlaybackProps";
import { prepareSameFrame } from "./prepare-tool-playback/prepareSameFrame";
import { prepareTrajectory } from "./prepare-tool-playback/prepareTrajectory";
import { prepareUnderTool } from "./prepare-tool-playback/prepareUnderTool";

/**
 * Prepare a placed stirring arm from its actual work poses and a free approach
 * and return, with one continuous trajectory through both joins. A tool outside
 * that scope keeps its authored posture phases.
 */
export function prepareToolPlayback<Plan extends IAutoMovieMotionHumanActionPlan>(
  props: IPrepareToolPlaybackProps<Plan>,
): Plan {
  const { side, entry, ready, recover, target, compose, finish } =
    props;
  const frame: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { ...entry.root },
  };
  const sameFrame: (posture: IAutoMovieMotionHumanPosture) => boolean =
    prepareSameFrame(frame);
  return {
    ...props.plan,
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const fixed: IAutoMovieMotionHumanArmTarget.ITarget = target(frame, ready);
      const composed: IAutoMovieMotionHumanActionPlan = compose(
        (posture, t) => {
          // Both joins of a still tool motion use the work site's fixed goal.
          if (sameFrame(posture) && (t <= ready || recover <= t))
            return {
              ...fixed,
              point: { ...fixed.point },
              rotation: { ...fixed.rotation },
              bend: { ...fixed.bend },
            };
          return target(posture, t);
        },
      );
      const prepared: IAutoMovieMotionHumanActionPlan =
        composed.prepare?.() ?? composed;
      const { prepare: _prepare, preparePosture: _preparePosture, ...authored } =
        props.plan;
      const plan: IAutoMovieMotionHumanActionPlan = {
        ...authored,
        posture: finish(prepared.posture),
        preparePosture: (channels) =>
          finish(
            prepared.preparePosture?.(channels) ?? prepared.posture,
            channels,
          ),
        ...(props.work === undefined
          ? {}
          : {
              preparePlaced: (person, segment) => {
                const placed = prepareTrajectory(
                  { ...props, plan },
                  person,
                  segment,
                );
                return placed === undefined
                  ? undefined
                  : {
                      placed,
                      read: prepareUnderTool(props.base, side, props.fingers),
                    };
              },
            }),
      };
      return plan;
    },
  };
}
