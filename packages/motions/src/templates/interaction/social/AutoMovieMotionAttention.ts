import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { attentionParts } from "../../../internal/social/attentionParts";
import { act } from "../../../internal/statement/act";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comes } from "../../../internal/statement/comes";
import { lasts as staying } from "../../../internal/statement/lasts";
import { meets } from "../../../internal/statement/meets";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionTrail } from "./AutoMovieMotionTrail";

/**
 * A body with a head and two eyes attends to a place, a thing or somebody.
 *
 * What moves is followed. The look of anything else, such as a lamp or a gun, is
 * `AutoMovieMotionReach.look`.
 */
export namespace AutoMovieMotionAttention {
  /** Both eyes on a place. */
  export interface IEyes
    extends
      IAutoMovieMotionStart,
      Pick<AutoMovieMotionReach.ILook, "arrives" | "lasts" | "approach" | "rank"> {
    readonly body: IAutoMovieMotionBody;

    /** What the eyes are on. */
    readonly toward: IAutoMovieFrameReference;
  }

  /**
   * Turn both eyes to a place and keep them there, while the head stays as it is.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`.
   */
  export function eyes(props: IEyes): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, toward, arrives, lasts, approach, rank }) => {
      const { moments, end } = meets("arrival", arrives, lasts);
      return {
        moments,
        way: attentionParts.EYES.map((eye) =>
          AutoMovieMotionReach.look({
            ...attentionParts.look(body, eye, toward),
            ...stated({ approach, rank }),
            location,
            from: at("begin"),
            arrives: at("arrival"),
            lasts: stays(lasts, end),
          }),
        ),
      };
    });
  }

  /** Eyes, head, and optionally an upper carrier (such as the chest) on a place. */
  export interface IAttend extends IEyes {
    /** When the head has followed, counted from the arrival of the eyes. */
    readonly follows: AutoMovieMotionWhen;

    /**
     * Optional upper-carrier follow-through behind the head turn via `type: "lag"`, cascading
     * eyes -> head -> upper carrier without breaking contacts or goals. Absent, only the eyes
     * and head turn.
     */
    readonly carrier?: IAttend.ICarrier;
  }
  export namespace IAttend {
    /** How an upper carrier trails the head turn. */
    export interface ICarrier {
      /**
       * Seconds behind the head turn.
       *
       * @minimum 0
       */
      readonly delay: number;

      /** Share of the head lag carried into the upper carrier. */
      readonly factor: number;

      /**
       * Seconds over which the follow-through grows and fades.
       *
       * @minimum 0
       */
      readonly ramp: number;

      /** Part of the body that trails the head, such as `chest`. */
      readonly part: string;
    }
  }

  /**
   * Turn the eyes to a place, let the head follow until they reach it with ease, and stay on it.
   * When `carrier` is stated, the named upper carrier trails the head via `type: "lag"`.
   *
   * @returns The act with the moments `begin`, `arrival`, at which the eyes are there, `turned`, at
   *   which the head has followed, and `end`.
   */
  export function attend(props: IAttend): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { body, toward, arrives, lasts, approach, rank, follows, carrier },
    ) => {
      const { moments, end } = staying("turned", lasts);
      const on = { ...stated({ approach, rank }), location, from: at("begin"), lasts: stays(lasts, end) };
      const followLasts = lasts === 0 ? at("turned") : end;
      return {
        moments: [comes("arrival", at("begin"), arrives), comes("turned", at("arrival"), follows), ...moments],
        way: [
          ...attentionParts.EYES.map((eye) => AutoMovieMotionReach.look({ ...attentionParts.look(body, eye, toward), ...on, arrives: at("arrival"), lasts: lasts === 0 ? at("turned") : on.lasts })),
          AutoMovieMotionReach.look({ ...attentionParts.look(body, "head", toward), ...on, arrives: at("turned") }),
          ...(carrier === undefined ? [] : AXES.map((axis) => AutoMovieMotionTrail.trail({
            id: `carrier_${axis}`,
            location,
            from: at("begin"),
            chain: [bodyOf.joint(body, "head", axis), bodyOf.joint(body, carrier.part, axis)],
            delay: carrier.delay,
            factor: carrier.factor,
            ramp: carrier.ramp,
            lasts: followLasts,
          }))),
        ],
      };
    });
  }
}

const AXES = ["twist", "flexion"] as const;

/** How long a look of the act stays: to the end of the act, or as long as the staging, or not at all. */
function stays(
  lasts: AutoMovieMotionWhen | null,
  end: IAutoMovieInstantReference | null,
): AutoMovieMotionWhen | null {
  return lasts === 0 ? 0 : end;
}

function stated(
  { approach, rank }: Pick<AutoMovieMotionAttention.IEyes, "approach" | "rank">,
): Pick<AutoMovieMotionAttention.IEyes, "approach" | "rank"> {
  return {
    ...(approach === undefined ? {} : { approach }),
    ...(rank === undefined ? {} : { rank }),
  };
}
