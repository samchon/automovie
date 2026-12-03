import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareLayPreparedRoot } from "./layPreparedRoot";

/** Read an independent base root without evaluating the hands the prop drives. */
export function prepareHumanDrivenBaseRoot({
  context,
  motion,
}: Pick<IAutoMovieMotionHumanSegment, "context" | "motion">):
  | ((t: number) => IAutoMovieRigidTransform)
  | undefined {
  if (context.carrier !== undefined || motion.overlay === true) return undefined;

  const roots: IAutoMovieMotionHumanPreparedRoot[] = [];
  for (const track of motion.tracks) {
    if (track.type === "posture" && track.channels.includes("root"))
      return undefined;
    if (track.type !== "root") continue;
    if (track.input !== undefined || track.source !== undefined)
      return undefined;
    roots.push(track);
  }

  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const pose = context.entry.pose.root;
  const initial: IAutoMovieMotionHumanPosture =
    pose === null
      ? entry
      : {
          root: pose.translation,
          ...humanPostureHeadingAngles(pose.rotation),
          joints: {},
          limbs: {},
        };
  const read = roots.map((track) => ({
    start: track.start,
    end: track.end >= motion.end - 1e-9 ? Infinity : track.end,
    lay: prepareLayPreparedRoot(track),
  }));
  return (t: number): IAutoMovieRigidTransform => {
    let posture: IAutoMovieMotionHumanPosture = initial;
    for (const { start, end, lay } of read)
      if (start <= t && t < end) posture = lay(t, [], posture);
    return humanFrameScope.root(posture);
  };
}
