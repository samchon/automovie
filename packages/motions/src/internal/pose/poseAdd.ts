import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { settleSupportJoints } from "../motion-compiler/support/settleSupportJoints";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanTrackKeys } from "../prepared-tracks/IHumanTrackKeys";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";

/**
 * Adds clinical angles over the posture before them through a window: a
 * startle's neck flexion, a fist's curl, a stage's angles over a fall.
 *
 * Each angle is settled where every stated clinical angle is, so a quantity,
 * a skill range and a share of the joint's own range read the same here.
 */
export function poseAdd<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPose.IAdd<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const timing: ReturnType<typeof props.phases.influence> = props.phases.influence(
    props,
  );
  if (!timing.success) return timing;
  const settled: ReturnType<typeof settleSupportJoints> = settleSupportJoints(
    context,
    "angles",
    props.angles,
  );
  if (!settled.success) return withContactWarnings(settled, timing);
  const window: IHumanTrackKeys = humanInfluenceKeys(timing.value);
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: (
      Object.entries(settled.value.joints) as [
        AutoMovieHumanoidBone,
        readonly [number | undefined, number | undefined, number | undefined],
      ][]
    ).map(
      ([bone, angles]): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          ...window,
          bone,
          blend: "add",
          angles: [
            {
              type: "stop",
              time: window.start,
              value: { x: angles[0] ?? 0, y: angles[1] ?? 0, z: angles[2] ?? 0 },
            },
          ],
        }),
    ),
    variations: [...(timing.value.uses ?? []), ...settled.value.uses],
  });
  return withContactWarnings({ success: true, value }, timing, settled);
}
