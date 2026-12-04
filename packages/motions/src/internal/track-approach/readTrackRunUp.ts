import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ITrackRunUp } from "./ITrackRunUp";
import { prepareTrackApproachHips } from "./prepareTrackApproachHips";

/** Read a run-up from the preceding run's planted take-off foot and horizontal speed. Return no approach when the entry comes from another action. */
export function readTrackRunUp(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  minimum: number,
  axis: string,
  foot: AutoMovieHumanSide | undefined,
): ITrackRunUp | undefined {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  if (entry.from?.family !== "run") return undefined;
  const planted: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => entry.feet[side].planted,
  );
  const side: AutoMovieHumanSide | undefined =
    foot ?? (planted.length === 1 ? planted[0] : undefined);
  if (side === undefined || !planted.includes(side))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: foot ?? planted.join(" and "),
      feasible: { kind: "alternatives", values: planted },
      reason:
        foot === undefined
          ? `the run is cut with ${planted.length === 0 ? "no foot" : "both feet"} on the ground, so no take-off foot is planted`
          : `the run is cut while the ${foot} foot is in the air`,
      fix: "cut the run at the take-off foot's footfall (until its HeelStrike event)",
    });
  const flat: IAutoMovieVector3 = {
    x: entry.velocity.linear.x,
    y: 0,
    z: entry.velocity.linear.z,
  };
  const speed: number = AutoMovieEngineVector3.length(flat);
  if (speed < minimum || speed < 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "approach",
      value: speed,
      feasible: { kind: "range", minimum, maximum: null, unit: "m/s" },
      reason: `the approach reaches the take-off at ${speed.toFixed(2)} m/s, below the ${minimum.toFixed(2)} m/s this event takes off from`,
      fix: "run faster or longer before the take-off",
    });
  // The rest of the run's own stance on that foot: its window's end and
  // the hips the run planned there, a reach the run's legs already met.
  const from: IAutoMovieMotionHumanEntryState.IFrom = entry.from;
  const footPart = side === "left" ? "leftFoot" : "rightFoot";
  const window: IAutoMovieMotionHumanPreparedContact | undefined =
    from.motion.contacts.find(
      (c: IAutoMovieMotionHumanPreparedContact): boolean =>
        c.part === footPart &&
        c.start <= from.share + 1e-9 &&
        c.end >= from.share - 1e-9,
    );
  const end: number = (window?.end ?? from.share) * from.motion.end;
  const track = from.motion.tracks.find((each) => each.type === "posture");
  return {
    foot: side,
    speed,
    heading: AutoMovieEngineVector3.scale(flat, 1 / speed),
    ankle: { ...entry.feet[side].ankle },
    stance: end - from.share * from.motion.end,
    toeOff: prepareTrackApproachHips(context.body)(
      track?.read(end) ?? entry.posture,
    ),
  };
}

/** The action inputs needed to read an approach. */
type OfContext = "body" | "entry";
