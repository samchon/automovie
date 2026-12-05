import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionMeetingRole,
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanTimingTransport } from "../partner-contact/humanTimingTransport";
import { placeHumanTouchReach } from "./placeHumanTouchReach";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/**
 * How long a hand's reach to a mutual meeting's point takes: the free-space
 * time of its distance (`humanTimingTransport`), and at least
 * what its arm's arc needs within the audit's travel bound (`place`) where
 * the performer's posture is known, so the reach the meeting's instant pins
 * meets the bound its arm is laid by.
 * Parameter body: The body.
 * Parameter bones: The performer's world bones where it stands.
 * Parameter entry: Its posture and pose there, when known.
 * Parameter side: The hand.
 * Parameter surface: The surface that meets the point: the palm, or the fist.
 * Parameter point: The meeting's point, world.
 * Returns: Seconds.
 */
export function measureHumanTouchReachMeeting(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieMotionMeetingRole["bones"],
  entry: IAutoMovieMotionMeetingRole["entry"],
  side: AutoMovieHumanSide,
  surface: MeetingSurface,
  point: IAutoMovieVector3,
): number {
  const from: IAutoMovieVector3 =
    humanHandPrepareFrame(body, side, surface, "relaxed")(bones).point;
  const free: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(point, from),
  );
  return entry === undefined
    ? free
    : Math.max(
        free,
        placeHumanTouchReach(
          body,
          entry,
          side,
          { surface, shape: surface === "fist" ? "fist" : "flat" },
          point,
          "up",
        ),
      );
}

/**
 * The alternatives of `MeetingSurface`'s site.
 */
type MeetingSurface = "palm" | "fist";
