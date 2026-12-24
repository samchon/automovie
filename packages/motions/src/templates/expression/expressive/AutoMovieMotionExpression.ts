import type { IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { EXPRESSIONS } from "../../../internal/expression/EXPRESSIONS";
import { FACES } from "../../../internal/expression/FACES";
import type { IExpression as Expression } from "../../../internal/expression/IExpression";
import type { IShown as Shown } from "../../../internal/expression/IShown";
import { pair } from "../../../internal/expression/pair";
import { still } from "../../../internal/expression/still";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comes } from "../../../internal/statement/comes";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionAttention } from "../../interaction/social/AutoMovieMotionAttention";

/**
 * Faces that come, stay and go, by their names or as weights of the channels of a body.
 *
 * Mouths that speak are `AutoMovieMotionSignal.speak`.
 */
export namespace AutoMovieMotionExpression {
  /** Weights of channels from 0 to 1 by their ids, and degrees of joints by `joint.axis`. */
  export type IShown = Shown;

  /** A face with its times, what goes with it, what follows it and its blinks. */
  export type IExpression = Expression;

  /** Lids that close and open some times. */
  export type IBlinks = Expression.IBlinks;

  /** A face that has a name. */
  export type Name = keyof typeof EXPRESSIONS | keyof typeof FACES;

  /** The face of a name. */
  export function named(name: Name): IExpression {
    return name in EXPRESSIONS ? EXPRESSIONS[name as keyof typeof EXPRESSIONS] : { intensity: 1, times: [0.3, 1.5, 0.5], shows: FACES[name as keyof typeof FACES] };
  }

  /** Who shows which face, and when. */
  export interface IShow extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** Its name, or a face of the author's own. */
    readonly face: Name | IExpression;

    /** Share of the weights that shows, from 0 to 1. That of the face when absent. */
    readonly intensity?: number;

    /** When it is there, how long it stays and when it is gone, each counted from the one before. Those of the face when absent. */
    readonly rises?: AutoMovieMotionWhen;
    readonly holds?: AutoMovieMotionWhen;
    readonly falls?: AutoMovieMotionWhen;

    /** What the eyes are on while it is there. Absent, further statements or nobody say it. */
    readonly toward?: IAutoMovieFrameReference;
  }

  /**
   * Let a face come, stay and go.
   *
   * What follows it, such as the cheeks after the corners of the mouth, comes and goes a little
   * later, and the lids blink within it.
   *
   * @returns The act with the moments `begin`, `shown`, `leaves`, `gone` and `end`, at which what
   *   follows it has gone too.
   */
  export function show(props: IShow): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, face, intensity, rises, holds, falls, toward }) => {
      const worn: IExpression = typeof face === "string" ? named(face) : face;
      const { times: [rise, hold, leave], shows, turns = {}, follow, blinks } = worn;
      const { lag, linger } = follow ?? { lag: 0, linger: 0 };
      const sized = (weights: IShown): IShown => Object.fromEntries(Object.entries(weights).map(([key, weight]) => [key, (intensity ?? worn.intensity) * weight]));
      const envelope = (id: string, waits: number, shown: IShown, there: AutoMovieMotionWhen, gone: AutoMovieMotionWhen): readonly IAutoMovieStagingGroup[] => Object.keys(shown).length === 0 ? [] : [AutoMovieMotionPosture.play({
        id, location, from: at("begin", waits), body: bodyOf.id(body), pace: { type: "keyed" },
        keys: [{ when: 0, values: valuesOf(body, still(shown)) }, { when: there, values: valuesOf(body, shown) }, { when: at("leaves"), values: valuesOf(body, shown) }, { when: gone, values: valuesOf(body, still(shown)) }],
      })];
      return {
        moments: [comes("shown", at("begin"), rises ?? rise), comes("leaves", at("shown"), holds ?? lag + hold + blinksLast(blinks)), comes("gone", at("leaves"), falls ?? leave), after("end", at("gone"), linger)],
        way: [
          ...envelope("face", 0, { ...sized(shows), ...turns }, at("shown"), at("gone")),
          ...(follow === undefined ? [] : envelope("trail", lag, sized(follow.shows), at("shown", lag), at("gone", linger))),
          ...(blinks === undefined ? [] : [blink({ id: "blinks", location, from: at("shown", lag + hold / 2), body, blinks })]),
          ...(toward === undefined ? [] : [AutoMovieMotionAttention.eyes({ id: "eyes", location, from: at("begin"), body, toward, arrives: at("shown"), lasts: at("leaves") })]),
        ],
      };
    });
  }

  /** Seconds of a face with its own times. */
  export function lasts(face: Name | IExpression): number {
    const { times: [rise, hold, leave], follow, blinks }: IExpression = typeof face === "string" ? named(face) : face;
    return rise + (follow?.lag ?? 0) + hold + blinksLast(blinks) + leave + (follow?.linger ?? 0);
  }

  /** Lids that blink. */
  export interface IBlink extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** How often and how fast. */
    readonly blinks: IBlinks;
  }

  /**
   * Close and open both lids as often as stated.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function blink({ body, blinks: { count, gap, close, dwell, open }, ...start }: IBlink): IAutoMovieStagingGroup {
    const [shut, wide] = [valuesOf(body, pair({ eyeBlink: 1 })), valuesOf(body, pair({ eyeBlink: 0 }))];
    return AutoMovieMotionPosture.play({
      ...start, body: bodyOf.id(body), pace: { type: "keyed" },
      keys: [
        { when: 0, values: wide },
        ...Array.from({ length: count }, (_, index): readonly AutoMovieMotionPosture.IPlay.IKey[] => [
          ...(index === 0 ? [] : [{ when: gap, values: wide }]), { when: close, values: shut }, { when: dwell, values: shut }, { when: open, values: wide },
        ]).flat(),
      ],
    });
  }

  /** Seconds of all blinks. */
  export function blinksLast(blinks: IBlinks | undefined): number {
    if (blinks === undefined) return 0;
    const { count, gap, close, dwell, open } = blinks;
    return count * (close + dwell + open) + (count - 1) * gap;
  }
}
