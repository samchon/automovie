import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";

/*
 * The tool's frame at a progress along its path at a second, carried with the
 * advance and a followed target: a followed target moves the landing with it,
 * and on an advancing stroke the hand is carried by what the shoulder is ahead
 * of or behind the advance's own progress, so a lunge never drives the body
 * through its own hand.
 *
 * Part of `StrikingBlade.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `onPath`.
 */
export function StrikingBladeOnPath(
  prepared: StrikingBladeOnPath.IPrepared,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  read: (() => ReturnType<typeof resolveHumanTrunk>) | undefined,
  ratio: number,
) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const { stroke, shoulderOf, borne }: StrikingBladeOnPath.IPrepared = prepared;
  const stop: number = stroke.stop;
  const follow: IAutoMovieMotionHumanStrikingBlade.IStroke["follow"] =
    stroke.follow;
  // A path is laid from the shoulder as it stands to the shoulder the
  // advance brings, as if the body advanced with the stroke's own
  // progress. The body advances on its own time, so the hand is carried
  // by what the shoulder is ahead of or behind that: otherwise a lunge
  // drives the body through its own hand and folds the arm to its limit.
  const carried: boolean = stroke.advance !== "none" && stop > 0;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    read: (() => ReturnType<typeof resolveHumanTrunk>) | undefined,
    ratio: number,
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
    const laid: IAutoMovieMotionHumanStrikingHeld.IHandFrame = stroke.path(
      stop < 1 ? Math.min(stop, ratio) : ratio,
      t,
    );

    // A followed target moves the landing with it; the arm's reference
    // stays planned on the path alone.
    const sought: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
      follow === undefined
        ? laid
        : {
            ...laid,
            point: AutoMovieEngineVector3.add(laid.point, follow(t)),
          };
    if (!carried) return sought;
    return {
      ...sought,
      point: AutoMovieEngineVector3.add(
        sought.point,
        AutoMovieEngineVector3.subtract(
          shoulderOf(posture, read),
          AutoMovieEngineVector3.lerp(
            borne[0],
            borne[1],
            Math.min(1, Math.max(0, ratio / stop)),
          ),
        ),
      ),
    };
  };
}

/*
 * The `onPath` of `StrikingBlade.plan`, built from what that plan prepared.
 */
export namespace StrikingBladeOnPath {
  /*
   * What `StrikingBlade.plan` prepared for its `onPath`.
   */
  export interface IPrepared {
    /*
     * The `stroke` `StrikingBlade.plan` prepared.
     */
    stroke: Pick<
      IAutoMovieMotionHumanStrikingBlade.IStroke,
      "path" | "stop" | "follow" | "advance"
    >;

    /*
     * The `shoulderOf` `StrikingBlade.plan` prepared.
     */
    shoulderOf: (
      posture: IAutoMovieMotionHumanPosture,
      read?: () => ReturnType<typeof resolveHumanTrunk>,
    ) => IAutoMovieVector3;

    /*
     * The holding shoulder where the stroke starts and where it lands.
     */
    borne: readonly [IAutoMovieVector3, IAutoMovieVector3];
  }
}
