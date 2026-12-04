import type {
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPunch,
} from "@automovie/interface";

/** Read the authored visibility grade of a staged strike's preparation. */
export function readStrikingDefenceTelegraph(
  attack: Pick<IAutoMovieMotionHumanPlacedAction, "family" | "params">,
): number {
  if (attack.family === "kick")
    return (attack.params as IAutoMovieMotionHumanKick.IParams).technique ===
      "round"
      ? 1
      : 0.8;
  if (attack.family === "punch") {
    const p: IAutoMovieMotionHumanPunch.IParams =
      attack.params as IAutoMovieMotionHumanPunch.IParams;
    return p.technique === "straight" && (p.hand ?? "lead") === "lead"
      ? 0.4
      : 0.6;
  }
  return 0.8;
}
