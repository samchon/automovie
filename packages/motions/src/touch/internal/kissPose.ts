import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
} from "@automovie/interface";

import { humanHeadShare } from "../../compose/internal/humanHeadShare";
import { prepareKissBody } from "./kissBody";

/*
 * Build each kiss-search candidate: the kiss's body at its full share
 * (`prepareKissBody`, the model the displayed kiss writes), with the neck's flexion
 * and the head's turn added.
 * Parameter body: The unchanged canonical body for this synchronous search.
 * Parameter entry: The entry posture the kiss is written over.
 * Parameter stance: The standing placements every candidate rises from.
 * Parameter twist: The fixed head twist, degrees.
 * Parameter seated: Whether a seat bears the body, so it neither rises nor is
 * lowered onto the feet.
 * Returns: A fresh complete candidate posture for a pitch, roll, flexion and
 * raise.
 */
export function prepareKissPose(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  stance: IAutoMovieMotionHumanRise.Stance,
  twist: number,
  seated: boolean,
): (
  s: Pick<IAutoMovieMotionHumanKiss.ISolved, KissPoseSResult>,
) => IAutoMovieMotionHumanPosture {
  const initialTurn: ReturnType<typeof humanHeadShare> =
    humanHeadShare(2, twist);
  const leaning: ReturnType<typeof prepareKissBody> = prepareKissBody(
    body,
    entry,
    stance,
    seated,
  );
  return (
    s: Pick<IAutoMovieMotionHumanKiss.ISolved, KissPoseS>,
  ): IAutoMovieMotionHumanPosture => {
    const turn: ReturnType<typeof humanHeadShare> =
      s.twist === undefined
        ? initialTurn
        : humanHeadShare(2, s.twist);
    const leaned: IAutoMovieMotionHumanPosture = leaning(s, 1);
    const head: ReturnType<typeof humanHeadShare> =
      humanHeadShare(0, s.flexion);
    function held(bone: KissPoseHeldBone): readonly [number, number, number] {
      return leaned.joints[bone] ?? [0, 0, 0];
    }
    return {
      ...leaned,
      joints: {
        ...leaned.joints,
        neck: [
          held("neck")[0] + head.neck![0],
          held("neck")[1],
          held("neck")[2] + turn.neck![2],
        ],
        head: [
          held("head")[0] + head.head![0],
          held("head")[1],
          held("head")[2] + turn.head![2],
        ],
      },
    };
  };
}

/*
 * The alternatives of `KissPoseHeldBone`'s site.
 */
type KissPoseHeldBone = "neck" | "head";

/*
 * The alternatives of `KissPoseS`'s site.
 */
type KissPoseS =
  | "pitch"
  | "roll"
  | "flexion"
  | "raise"
  | "sink"
  | "twist"
  | "shift"
  | "advance"
  | "bearing";

/*
 * The alternatives of `KissPoseSResult`'s site.
 */
type KissPoseSResult =
  | "pitch"
  | "roll"
  | "flexion"
  | "raise"
  | "sink"
  | "twist"
  | "shift"
  | "advance"
  | "bearing";
