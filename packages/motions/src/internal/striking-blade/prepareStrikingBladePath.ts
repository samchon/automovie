import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the path at a stage instant, allowing for a moving target and the difference in shoulder progress. */
export function prepareStrikingBladePath(
  prepared: IStrikingBladePathInput,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  read: (() => IAutoMovieResolvedBones) | undefined,
  ratio: number,
) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const { stroke, shoulderOf, borne }: IStrikingBladePathInput = prepared;
  const stop: number = stroke.stop;
  const follow: IAutoMovieMotionHumanStrikingBlade.IStroke["follow"] =
    stroke.follow;
  // A path is laid from the shoulder as it stands to the shoulder the
  // advance brings, as if the body advanced with the stroke's own
  // progress. The body advances on its own time, so the hand is carried
  // by what the shoulder is ahead of or behind that: otherwise a lunge
  // drives the body through its own hand and folds the arm to its limit.
  const carried: boolean = stroke.advance !== "none" && stop > 0;
  const shoulderAt: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(borne[0], borne[1]);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    read: (() => IAutoMovieResolvedBones) | undefined,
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
          shoulderAt(Math.min(1, Math.max(0, ratio / stop))),
        ),
      ),
    };
  };
}

interface IStrikingBladePathInput {
  /**
   * The authored path, its normalized stopping point and its travel.
   */
  stroke: Pick<
    IAutoMovieMotionHumanStrikingBlade.IStroke,
    "path" | "stop" | "follow" | "advance"
  >;

  /**
   * Read the placed shoulder from the current posture or a prepared bone reading.
   */
  shoulderOf: (
    posture: IAutoMovieMotionHumanPosture,
    read?: () => IAutoMovieResolvedBones,
  ) => IAutoMovieVector3;

  /**
   * World positions of the holding shoulder at stroke start and landing.
   */
  borne: readonly [IAutoMovieVector3, IAutoMovieVector3];
}
