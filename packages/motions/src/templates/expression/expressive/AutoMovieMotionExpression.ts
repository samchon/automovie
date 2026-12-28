import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import type { IExpression as Expression } from "../../../internal/expression/IExpression";
import type { IShown as Shown } from "../../../internal/expression/IShown";
import type { IWorn } from "../../../internal/expression/IWorn";
import { expressionHelpers } from "../../../internal/expression/expressionHelpers";
import { pair } from "../../../internal/expression/pair";
import { still } from "../../../internal/expression/still";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comes } from "../../../internal/statement/comes";
import { labelled } from "../../../internal/statement/labelled";
import { sum } from "../../../internal/statement/sum";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionAttention } from "../../interaction/social/AutoMovieMotionAttention";

const { act, at } = labelled("Expression");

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
  export type Name = expressionHelpers.Name;

  /** Who shows which face, and when. */
  export interface IShow extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** Its name, or a face of the author's own. */
    readonly face: Name | IExpression;

    /** Share of the weights that shows, from 0 to 1. */
    readonly intensity: number;

    /** When it is there, how long it stays and when it is gone, each counted from the one before. */
    readonly rises: AutoMovieMotionWhen;
    readonly holds: AutoMovieMotionWhen;
    readonly falls: AutoMovieMotionWhen;

    /** Blinks within the hold, with their start offset (seconds after `shown`) or instant. */
    readonly blinks?: { readonly at: number | IAutoMovieInstantReference; readonly blinks: IBlinks };

    /** What the eyes are on while it is there. Absent, further statements or nobody say it. */
    readonly toward?: IAutoMovieFrameReference;
  }

  /**
   * Let a face come, stay and go.
   *
   * What follows it, such as the cheeks after the corners of the mouth, comes and goes a little
   * later, and any authored blinks run at their stated moment.
   *
   * @returns The act with the moments `begin`, `shown`, `leaves`, `gone` and `end`, at which what
   *   follows it has gone too.
   */
  export function show(props: IShow): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ body, face, intensity, rises, holds, falls, blinks, toward }) => {
        const worn: IExpression = typeof face === "string"
          ? expressionHelpers.named(face)
          : face;
        const { shows, turns = {}, follow } = worn;
        const { lag, linger } = follow ?? { lag: 0, linger: 0 };
        const sized = (weights: IShown): IWorn =>
          Object.fromEntries(
            Object.entries(weights).map(([key, weight]) => [
              key,
              sum({ value: weight, factor: intensity }),
            ]),
          );
        const envelope = (
          id: string,
          waits: number,
          shown: IWorn,
          there: AutoMovieMotionWhen,
          gone: AutoMovieMotionWhen,
        ): readonly IAutoMovieStagingGroup[] =>
          Object.keys(shown).length === 0
            ? []
            : [
                AutoMovieMotionPosture.play({
                  id,
                  location,
                  from: at("begin", waits),
                  body: bodyOf.id(body),
                  pace: { type: "keyed" },
                  keys: [
                    { when: 0, values: valuesOf(body, still(shown)) },
                    { when: there, values: valuesOf(body, shown) },
                    { when: at("leaves"), values: valuesOf(body, shown) },
                    { when: gone, values: valuesOf(body, still(shown)) },
                  ],
                }),
              ];
        return {
          moments: [
            comes("shown", at("begin"), rises),
            comes("leaves", at("shown"), holds),
            comes("gone", at("leaves"), falls),
            after("end", at("gone"), linger),
          ],
          way: [
            ...envelope("face", 0, { ...sized(shows), ...turns }, at("shown"), at("gone")),
            ...(follow === undefined ? [] : envelope("trail", lag, sized(follow.shows), at("shown", lag), at("gone", linger))),
            ...(blinks === undefined ? [] : [blink({ id: "blinks", location, from: typeof blinks.at === "number" ? at("shown", blinks.at) : blinks.at, body, blinks: blinks.blinks })]),
            ...(toward === undefined ? [] : [AutoMovieMotionAttention.eyes({ id: "eyes", location, from: at("begin"), body, toward, arrives: at("shown"), lasts: at("leaves") })]),
          ],
        };
      },
    );
  }

  /** A run of postures of the face and the joints, by the names of channels and joints. */
  export interface IPlay extends Omit<AutoMovieMotionPosture.IPlay, "body" | "keys"> {
    readonly body: IAutoMovieMotionBody;

    /**
     * The postures in order.
     *
     * @minItems 1
     */
    readonly keys: readonly [IPlay.IKey, ...IPlay.IKey[]];
  }
  export namespace IPlay {
    /** One posture. */
    export interface IKey {
      /** When, counted from the one before, the first one from the begin. */
      readonly when: AutoMovieMotionWhen;

      /**
       * What shows then: weights of channels from 0 to 1 by their ids, and degrees of joints by
       * `joint.axis`. Name at least one.
       *
       * One that is not named here is joined across this posture, so state what goes back to rest
       * as 0.
       */
      readonly shows: Readonly<Record<string, IAutoMovieStagingValue["value"]>>;
    }
  }

  /**
   * Go through stated postures of a face and of joints, such as a smile that comes while the head
   * turns.
   *
   * @returns The act of `AutoMovieMotionPosture.play`, with the moments `begin` and `end`, and `key0`
   *   and so on for each posture.
   */
  export function play({ body, keys, ...start }: IPlay): IAutoMovieStagingGroup {
    const keyOf = ({ when, shows }: IPlay.IKey): AutoMovieMotionPosture.IPlay.IKey => ({ when, values: valuesOf(body, shows) });
    const [first, ...others] = keys;
    return AutoMovieMotionPosture.play({ ...start, body: bodyOf.id(body), keys: [keyOf(first), ...others.map(keyOf)] });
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
   * @returns The act with the moments `begin` and `end`, at which the gap behind the last blink is over too.
   */
  export function blink(
    { body, blinks: { count, gap, close, dwell, open }, ...start }: IBlink,
  ): IAutoMovieStagingGroup {
    const [shut, wide] = [
      valuesOf(body, pair({ eyeBlink: 1 })),
      valuesOf(body, pair({ eyeBlink: 0 })),
    ];
    const of = sum(close, dwell, open, gap);
    return AutoMovieMotionPosture.groove({
      ...start, period: { prefers: of }, count,
      voices: [{
        phase: 0, body: bodyOf.id(body), pace: { type: "keyed" },
        // The lids stay open from the last key through the gap.
        keys: [{ share: 0, values: wide }, { share: sum(close), of, values: shut }, { share: sum(close, dwell), of, values: shut }, { share: sum(close, dwell, open), of, values: wide }],
      }],
    });
  }
}
