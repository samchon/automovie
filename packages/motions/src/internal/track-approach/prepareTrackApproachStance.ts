import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/** Read the take-off foot's displayed placement through the rest of the run's stance. */
export function prepareTrackApproachStance(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  foot: AutoMovieHumanSide,
): (t: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const { from, feet }: IAutoMovieMotionHumanEntryState = context.entry;
  const read = from?.motion.tracks.find(
    (track) => track.type === "posture",
  )?.read;
  const cut: number = from === undefined ? 0 : from.share * from.motion.end;
  const entered = feet[foot];
  const leg = foot === "left" ? "leftLeg" : "rightLeg";
  return (t: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const goal: IAutoMovieHumanLimbGoal | undefined = read?.(cut + t).limbs[
      leg
    ];
    return goal?.rotation === undefined
      ? { ankle: { ...entered.ankle }, rotation: entered.rotation }
      : { ankle: { ...goal.point }, rotation: goal.rotation };
  };
}
