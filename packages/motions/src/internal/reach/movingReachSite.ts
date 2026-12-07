import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/**
 * A shared moving material site may carry an authored trajectory. Restrict
 * this to a rigid prop with its own motion, which takes precedence over
 * custody, and one site throughout. A frozen goal or a released wrist left
 * in the world cannot share this live frame. Like MoveIt
 * `AttachedBody::computeTransform`, the live transform carries the local pose.
 */
export function movingReachSite(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanReach.IArm<string>, "stages" | "phases" | "back">,
): IAutoMovieMotionFrameTargetSite | undefined {
  const last: IAutoMovieMotionHumanReach.IStage<string> | undefined =
    props.stages.at(-1);
  if (
    last?.type !== "goal" ||
    (props.back === undefined &&
      last.end !== undefined &&
      props.phases.time(last.end) < props.phases.end)
  )
    return undefined;
  let site: IAutoMovieMotionFrameTargetSite | undefined;
  for (const stage of props.stages) {
    if (stage.type !== "goal" || stage.goal.track === "frozen") return undefined;
    let target: IAutoMovieMotionFrameTarget = stage.goal.target;
    while (target.type === "offset") target = target.of;
    if (
      target.type !== "site" ||
      target.entity === undefined ||
      target.entity === context.subject ||
      (site !== undefined &&
        (site.entity !== target.entity || site.site !== target.site))
    )
      return undefined;
    site = target;
  }
  try {
    const { prop }: IAutoMovieMotionHumanPropReader = context.prop(
      site!.entity!,
    );
    return prop.motion !== undefined &&
      prop.point === undefined &&
      prop.poseAt === undefined &&
      prop.soft === undefined
      ? site
      : undefined;
  } catch {
    return undefined;
  }
}
