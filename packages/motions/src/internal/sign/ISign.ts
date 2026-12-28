import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IShown } from "../expression/IShown";
import type { IFingers } from "../whole-body/IFingers";
import { otherOf } from "../whole-body/otherOf";

/**
 * A sign of the hands or the head: where it stands, and where it goes to and back from.
 *
 * It is stated for the hand that leads and mirrored for the other side. The parts of the leading hand
 * are named `lead` and those of the other one `other`, such as `leadPalm` for a left or a right palm.
 */
export interface ISign {
  /** How it stands. */
  readonly near: ISign.IPose;

  /** Where it goes to and back from, as often as the times say. Absent, it only stands. */
  readonly far?: ISign.IPose;

  /** Whether the other hand does the same. Only the leading one when absent. */
  readonly both?: boolean;

  /** When and how often. */
  readonly times: ISign.ITimes;

  /** Weights of the face that go with it. */
  readonly face?: IShown;

  /** A site of the body that the eyes are on. */
  readonly looks?: string;
}
export namespace ISign {
  /** Seconds, and how often it goes there and back. */
  export interface ITimes {
    /** Until it stands. */
    readonly arrives: AutoMovieMotionWhen;

    /**
     * How often it goes to the far pose and comes back. 0 when absent.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly passes?: number;

    /** With `far`, it goes to the far pose once more and stands there at last, such as a hand that sweeps something away. It stands at the near one when absent. */
    readonly ends?: "far";

    /** Seconds there and back. Half a second when absent. */
    readonly cycle?: number;

    /** Share of the bends that is left each time it comes back, such as a nod that fades. All of them when absent. */
    readonly keep?: number;

    /** How long it stands at last. */
    readonly lasts: AutoMovieMotionWhen;

    /** Until the body is as it was. Half a second when absent, and `null`, it stays. */
    readonly back?: number | null;
  }

  /** What the body shows at one moment. */
  export interface IPose {
    /** A hand that is not stated goes only where a touch leads it. */
    readonly lead?: IHand;
    readonly other?: IHand;

    /** Sites of the hands that lie on others of the body. */
    readonly meets?: readonly IMeet[];

    /**
     * Degrees of joints by `joint.axis`. A turn or a lean of the head or the trunk is stated for a
     * left hand that leads. The far pose states those that go there and back. What only the near one
     * states stays.
     */
    readonly bends?: IShown;
  }

  /** One hand. */
  export interface IHand {
    /** Where its palm is. Absent, a touch leads it. */
    readonly at?: IPlace;

    /**
     * Its fingers. Absent, this pose says nothing of them. Where only one of both poses states them,
     * the hand keeps that shape from there until the sign leaves, and where both do, it changes from
     * one to the other.
     */
    readonly fingers?: IFingers;
  }

  /** A place in lengths of the arm, out to the own side of the hand, up and ahead. */
  export interface IPlace {
    /** The link in whose axes it is counted, or a temple as `leadTemple`, from which it goes out, up and ahead too. The chest when absent. */
    readonly from?: string;

    /** Surface of the hand that is there, and that points where the fingers do. The palm when absent. */
    readonly surface?: "Palm" | "IndexTip" | "MiddleTip";

    /** Whether the hand may turn about its fingers, so that the palm looks where it is easy. It looks as stated when absent. */
    readonly rolls?: boolean;
    readonly out: number;
    readonly up: number;
    readonly ahead: number;

    /** Where the fingers point and the palm looks, with `x` to the own side of the hand. */
    readonly fingers: IDirection;
    readonly palm: IDirection;
  }

  export interface IDirection {
    readonly x: number;
    readonly y: number;
    readonly z: number;
  }

  /** A site of a hand on another site, whose outward normals oppose each other unless it lies behind. */
  export interface IMeet {
    readonly end: string;
    readonly on: string;

    /** Lengths of the arm by which it stays off the skin, such as a palm behind a closed fist. It lies on it when absent. */
    readonly clear?: number;

    /** Lengths of the arm by which it lies up from there, along `+Z` of the site: up on the head and the trunk, and to the fingers on a hand. */
    readonly up?: number;

    /** Whether both look the same way, such as the pad of a finger on the back of the next one. They look at each other when absent. */
    readonly alike?: boolean;

    /** Which turns it holds. All are open when absent. */
    readonly hold?: IAutoMovieDirections;
  }

  /** The name of a part for the side that leads. */
  export function named(name: string, side: AutoMovieBodySide): string {
    const other: AutoMovieBodySide = otherOf(side);
    return name.replace(/^lead(?=[A-Z])/, side).replace(
      /^other(?=[A-Z])/,
      other,
    );
  }
}
