import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPose, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanPreparedJoint, IAutoMovieMotionHumanVariation } from "@automovie/interface";
import type { IHumanTrackKeys } from "../prepared-tracks/IHumanTrackKeys";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";

import type { IAdded } from "./IAdded";
import { degrees } from "./degrees";
import type { IRead } from "./IRead";

/**
 * Adds clinical angles over the posture before them through a window: a
 * startle's neck flexion, a fist's curl, a stage's angles over a fall.
 */
export function poseAdd<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPose.IAdd<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const window: IHumanTrackKeys = humanInfluenceKeys(
    props.phases.influence(props),
  );
  const added: readonly IAdded[] = degrees(context, props.angles);
  return prepareHumanPart({
    tracks: added.map(
      ({ bone, angles }: IAdded): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          ...window,
          bone,
          blend: "add",
          angles: [
            {
              type: "stop",
              time: window.start,
              value: {
                x: angles[0].value,
                y: angles[1].value,
                z: angles[2].value,
              },
            },
          ],
        }),
    ),
    variations: added.flatMap(
      ({ angles }: IAdded): IAutoMovieMotionHumanVariation.IUse[] =>
        angles.flatMap(({ uses }: IRead) => [...uses]),
    ),
  });
}
