import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
} from "@automovie/interface";

import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { prepareKissBody } from "./prepareKissBody";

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
  s: Pick<IAutoMovieMotionHumanKiss.ISolved, KissPoseS>,
) => IAutoMovieMotionHumanPosture {
  const turned = prepareHumanHeadShare(2);
  const nod = prepareHumanHeadShare(0);
  const initialTurn: ReturnType<typeof turned> = turned(twist);
  const leaning: ReturnType<typeof prepareKissBody> = prepareKissBody(
    body,
    stance,
    seated,
  );
  return (
    s: Pick<IAutoMovieMotionHumanKiss.ISolved, KissPoseS>,
  ): IAutoMovieMotionHumanPosture => {
    const turn: ReturnType<typeof turned> =
      s.twist === undefined ? initialTurn : turned(s.twist);
    const leaned: IAutoMovieMotionHumanPosture = leaning(entry, s, 1);
    const head: ReturnType<typeof nod> = nod(s.flexion);
    const neck: readonly [number, number, number] = leaned.joints.neck ?? [0, 0, 0];
    const crown: readonly [number, number, number] = leaned.joints.head ?? [0, 0, 0];
    return {
      ...leaned,
      joints: {
        ...leaned.joints,
        neck: [
          neck[0] + head.neck![0],
          neck[1],
          neck[2] + turn.neck![2],
        ],
        head: [
          crown[0] + head.head![0],
          crown[1],
          crown[2] + turn.head![2],
        ],
      },
    };
  };
}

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
