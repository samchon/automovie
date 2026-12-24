import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook as Look } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPose as Pose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk as Trunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanSide as Side } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import type { IHandPhrase } from "../gesture/IHandPhrase";
import type { IHandPlace } from "../gesture/IHandPlace";
import { besides } from "../gesture/besides";
import { gesturePlay } from "../gesture/gesturePlay";
import { handPhrase } from "../gesture/handPhrase";
import { handPlace } from "../gesture/handPlace";
import type { handDigits } from "../hand/handDigits";
import { sided } from "../social-act/sided";

type Operand = IAutoMovieMotionHumanOperand<string>;

/** Sign the beats one after another, with what the head, the trunk and the face say on the same clock. */
export function signedPhrase(
  props: signedPhrase.IProps,
): IAutoMovieMotionHumanPlay {
  const { dominantHand, beats, style, retract, manner } = props;
  const other: AutoMovieHumanSide = Side.other(dominantHand);

  /** Which pose each hand takes in a beat; a hand without one is left where it is. */
  const posed = (
    { dominant, nonDominant }: signedPhrase.IBeat,
  ): readonly { side: AutoMovieHumanSide; pose: signedPhrase.IPose }[] => [
    { side: dominantHand, pose: dominant },
    ...(nonDominant === undefined ? [] : [{
      side: other,
      // Places are stated for the hand that acts, so the same pose is its mirror image.
      pose: nonDominant === "mirror" ? dominant
        : nonDominant === "baseHand" ? { handshape: "saluteFlat" as const, location: style.base }
        : nonDominant,
    }]),
  ];

  const signs: readonly { name: string; leave: string; rows: readonly IHandPhrase.IBeat[] }[] = beats.map((
    beat,
    index,
  ) => {
    const { duration, approach, repeat } = beat;
    const name: string = `sign${index + 1}`;
    const hands = posed(beat);
    const arcs = hands.flatMap(({ side, pose }) => pose.movement?.type === "arc" ? [{ side, pose, to: pose.movement.to, seconds: pose.movement.seconds }] : []);
    const first: IHandPhrase.IBeat = {
      name, hands: hands.map(({ side, pose }) => shown(side, pose, style)),
      ...(approach === undefined ? {} : { approach }), ...(repeat === undefined ? {} : { repeat }),
    };
    if (arcs.length === 0)
      return { name, leave: `${name}Leave`, rows: [{ ...first, hold: duration }] };
    // Both hands arrive together, by the longer of their ways, and are halfway at the top.
    const seconds: IHandPhrase.Way = { type: "part", of: { type: "longest", of: arcs.map((
      arc,
    ) => arc.seconds) }, share: 1 / 2 };
    const ways = arcs.map(({ side, pose, to }) => {
      const { surface = "palm" } = pose;
      return { side, surface, from: standing(side, pose), to: handPlace(side, to, surface) };
    });
    return {
      name, leave: `${name}ToLeave`,
      rows: [
        first,
        {
          name: `${name}Over`, approach: seconds,
          hands: ways.map(({ side, surface, from, to }) => ({
            side, surface,
            at: {
              type: "offset", of: { type: "between", a: from, b: to, axes: "b" }, axes: "world",
              transform: { position: { x: 0, y: style.arcMetres, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          })),
        },
        { name: `${name}To`, approach: seconds, hands: ways.map((
          { side, surface, to },
        ) => ({ side, surface, at: to })), hold: duration },
      ],
    };
  });

  const phrase = handPhrase({
    beats: signs.flatMap(({ rows }) => rows),
    // The elbows hang as the hands let them.
    arms: { left: { elbow: { type: "strain" } }, right: { elbow: { type: "strain" } } },
    ...(retract === undefined ? {} : { retract }), ...(manner === undefined ? {} : { manner }),
  });
  return gesturePlay(
    "signPhrase",
    phrase,
    "sign1",
    beats.flatMap((beat, index) => {
      const { name, leave } = signs[index]!;
      return cues(
        beat,
        {
          start: signs[index - 1]?.leave ?? "start",
          reached: name,
          leave,
          end: signs[index + 1]?.name ?? "end",
        },
        style,
      );
    }),
  );
}

/** Where a hand is as a sign begins. */
function standing(
  side: AutoMovieHumanSide,
  { location, surface }: signedPhrase.IPose,
): IAutoMovieMotionFrameTarget {
  return "touch" in location
    ? { type: "site", site: anchor(side, location.touch) }
    : handPlace(side, location, surface);
}

/** One hand at the beginning of a sign and what it repeats there. */
function shown(
  side: AutoMovieHumanSide,
  pose: signedPhrase.IPose,
  style: signedPhrase.IStyle,
): IHandPhrase.IHand {
  const { handshape, location, surface, movement } = pose;
  const at: IAutoMovieMotionFrameTarget = standing(side, pose);
  const touches: boolean = "touch" in location;
  return {
    side, at, fingers: handshape, ...(surface === undefined ? {} : { surface }), ...(touches ? { touch: true as const } : {}),
    // From a touched place it goes off along the surface's own direction, and in the air toward where the palm looks.
    ...(movement?.type === "tap" ? { to: { type: "proportional" as const, of: at, axes: "of" as const, y: { metres: style.tapMetres } } } : {}),
    ...(movement?.type === "oscillation" ? { to: movement.to } : {}),
    ...(movement?.type === "circle" ? {
      trace: {
        path: { type: "circle" as const, radius: { shares: { forearm: movement.radius } }, start: 0, turns: side === "left" ? movement.turns : -movement.turns },
      },
    } : {}),
  };
}

/** The place on the body, on the acting hand's own side where there are two. */
function anchor(
  side: AutoMovieHumanSide,
  touch: signedPhrase.Anchor,
): AutoMovieHumanoidRegion {
  switch (touch) {
    case "cheek":
    case "temple":
    case "ear":
    case "shoulder":
      return sided(touch, side);
    case "otherPalm":
      return sided("palm", Side.other(side));
    case "otherHandBack":
      return sided("handBack", Side.other(side));
    case "otherWrist":
      return sided("wrist", Side.other(side));
    case "forehead":
    case "nose":
    case "mouth":
    case "chin":
    case "throat":
    case "sternum":
      return touch;
  }
}

/** What the body says besides the hands: there with the sign and gone with it. */
function cues(
  { roleShift, headCue, shrug, face }: signedPhrase.IBeat,
  { start, reached, leave, end }: Readonly<Record<"start" | "reached" | "leave" | "end", string>>,
  style: signedPhrase.IStyle,
): readonly Operand[] {
  const window = {
    start,
    end,
    rise: { start, end: reached },
    fall: { start: leave, end },
  };
  const { nod, shake, chinUp } = style;
  return [
    ...besides({
      start, end, reached, leave,
      ...(headCue === "chinUp" || shrug ? {
        angles: {
          ...(headCue === "chinUp" ? { head: [-chinUp.head, 0, 0], neck: [-chinUp.neck, 0, 0] } : {}),
          ...(shrug ? { leftShoulder: [0, style.shrug, 0], rightShoulder: [0, style.shrug, 0] } : {}),
        },
      } : {}),
      ...(roleShift?.lean === undefined ? {} : { lean: roleShift.lean }),
      ...(face === undefined ? {} : { face }),
    }),
    ...(roleShift === undefined ? [] : [Trunk.turn<string>({ ...window, by: { type: "yaw", degrees: roleShift.yaw } })]),
    ...(headCue === "tiltLeft" || headCue === "tiltRight"
      ? [Look.tilt<string>({ ...window, roll: style.tilt, toward: headCue === "tiltLeft" ? "left" : "right" })] : []),
    ...(headCue === "nod" ? [Pose.add<string>({
      start: reached, end: leave, angles: { head: [nod.head, 0, 0], neck: [nod.neck, 0, 0] }, repeat: { count: nod.count },
    })] : []),
    ...(headCue === "shake" ? [Pose.add<string>({
      start: reached, end: leave, angles: { head: [0, 0, shake.head], neck: [0, 0, shake.neck] }, repeat: { count: shake.count, opposite: true },
    })] : []),
  ];
}

/** Companion types of {@link signedPhrase}. */
export namespace signedPhrase {
  /**
   * A place of the body that a hand touches. `cheek`, `temple`, `ear` and `shoulder` are
   * on the acting hand's own side, and the last three are on the other hand.
   */
  export type Anchor =
    | "forehead" | "nose" | "mouth" | "chin" | "throat" | "sternum"
    | "cheek" | "temple" | "ear" | "shoulder"
    | "otherPalm" | "otherHandBack" | "otherWrist";

  /** What a hand does once it is at the location. */
  export type Movement =
    /** It goes off by `tapMetres` and comes back at each repetition. */
    | { readonly type: "tap" }
    /** It goes to another place or attitude and comes back at each repetition. */
    | { readonly type: "oscillation"; readonly to: IHandPlace }
    /** It goes round in the plane of its palm through the repetitions; `radius` is in forearm lengths. */
    | { readonly type: "circle"; readonly radius: number; readonly turns: number }
    /** It goes over to another place in the air and stays there, after any repetition. */
    | { readonly type: "arc"; readonly to: IHandPlace; readonly seconds: number };

  /** One hand in one sign. */
  export interface IPose {
    /** What the digits show. */
    readonly handshape: handDigits.Fingers;

    /**
     * Where the hand is: a place in the air from the chest in the signer's own shoulder
     * widths and forearms, with the directions of the fingers and the palm, or a place
     * of the body that it touches.
     */
    readonly location: IHandPlace | { readonly touch: Anchor };

    /** The surface of the hand at the location; the palm when absent. */
    readonly surface?: IAutoMovieMotionHumanHand.Surface;

    /** What the hand does there; it is still when absent. */
    readonly movement?: Movement;
  }

  /** One sign with everything that is said at the same time. */
  export interface IBeat {
    /** Seconds the sign stays after its movement. @exclusiveMinimum 0 */
    readonly duration: number;

    /** Seconds of the way to it; the signer's own when absent. @exclusiveMinimum 0 */
    readonly approach?: number;

    /** The repetitions of a tap, an oscillation or a circle in this sign, for both hands; needed with one of them. */
    readonly repeat?: IHandPhrase.IRepeat;

    readonly dominant: IPose;

    /**
     * The other hand: a pose of its own, the mirror image of the dominant one, or a flat
     * hand with the palm up to sign on. It stays where it is when absent.
     */
    readonly nonDominant?: IPose | "mirror" | "baseHand";

    /** The turn into another person of the story: degrees to the left, and a lean ahead or along an azimuth. */
    readonly roleShift?: { readonly yaw: number; readonly lean?: besides.IBody["lean"] };

    /** What the head says. */
    readonly headCue?: "nod" | "shake" | "tiltLeft" | "tiltRight" | "chinUp";

    /** Whether the shoulders go up. */
    readonly shrug?: boolean;

    /** The face at its fullest. */
    readonly face?: IAutoMovieExpressionRecipe;
  }

  /** The sizes that the beats do not state. */
  export interface IStyle {
    /** The place of a hand that is signed on. */
    readonly base: IHandPlace;

    /** Metres a tapping hand goes off. */
    readonly tapMetres: number;

    /** Metres an arc rises over the middle of its way. */
    readonly arcMetres: number;

    /** Degrees of each dip of a nod, and the dips in a sign. */
    readonly nod: { readonly head: number; readonly neck: number; readonly count: number };

    /** Degrees to either side of a shake, and the shakes in a sign. */
    readonly shake: { readonly head: number; readonly neck: number; readonly count: number };

    /** Degrees of a tilt. */
    readonly tilt: number;

    /** Degrees the chin is raised. */
    readonly chinUp: { readonly head: number; readonly neck: number };

    /** Degrees each shoulder is raised. */
    readonly shrug: number;
  }

  export interface IProps extends IAutoMovieMotionHumanTemplateParams {
    readonly dominantHand: AutoMovieHumanSide;
    readonly beats: readonly IBeat[];
    readonly style: IStyle;
    readonly retract?: number;
  }
}
