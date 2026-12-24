import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { foothold } from "../../../internal/whole-body/foothold";
import { stanceWays } from "../../../internal/whole-body/stanceWays";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

/**
 * A body stands: on the spot, in a stance that it steps into, or over a foot that it has put
 * somewhere.
 */
export namespace AutoMovieMotionStance {
  /** Somebody who stays where they are. */
  export interface IStill extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** How long, counted from the begin, or a moment such as that at which a walk begins. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** When both feet came where they are. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** Whether the weight stays over the feet. It does when absent, and not where something else bears the body too. */
    readonly balanced?: boolean;
  }

  /** Stand still. Both feet stay where they are, and hands, head and trunk are free for further acts. */
  export function still({ body, lasts, stood, balanced = true, ...start }: IStill): IAutoMovieStagingGroup {
    const bears = (part: string): IAutoMovieMotionJoin => {
      const { a, b, hold } = foothold({ body, stood: stood ?? start.from, part, span: { from: "begin", to: null, sets: null } });
      return { a, b, hold };
    };
    return AutoMovieMotionContact.bear({
      ...start, lasts, balanced: balanced ? [bodyOf.id(body)] : [], pose: UNSTATED, ends: [bears("leftHeel"), bears("leftToePads"), bears("rightHeel"), bears("rightToePads")],
    });
  }

  /** A stance. Places are lengths of the body, or metres where they are plain numbers, counted from where each part stood. */
  export interface IInto extends IAutoMovieMotionStart, Pick<stanceWays.IStance, "left" | "right" | "first">, Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;

    /** Where the hips are in the stance, to the left, up and ahead. Where they were when absent. */
    readonly hips?: NonNullable<stanceWays.IPose["hips"]>;

    /** Where the chest is. Over the hips when absent. */
    readonly chest?: NonNullable<stanceWays.IPose["chest"]>;
  }

  /**
   * Step into a stance, one foot after the other, and stay in it.
   *
   * @returns The act with the moments `begin`, `still`, `loads`, `lift0` and `set0` for a first of two
   *   feet, `stance` and `end`.
   */
  export function into({ body, left, right, first, hips = {}, chest, stood, ...start }: IInto): IAutoMovieStagingGroup {
    const who = { body, stood: stood ?? start.from };
    const { positions, contacts, on, balanced } = stanceWays(who).into({
      ...(left === undefined ? {} : { left }), ...(right === undefined ? {} : { right }), ...(first === undefined ? {} : { first }), pose: { hips, ...(chest === undefined ? {} : { chest }), arms: [0, 5] },
    });
    return AutoMovieMotionPassage.course({
      ...start, beats: [beat("still", 0.3), ...beatsOf(who, positions)], contacts: [...contacts, ...on(null)], balanced: [...balanced, { bodies: [bodyOf.id(body)], from: "stance", to: null }],
    });
  }

  /** One step. */
  export interface IStep extends IAutoMovieMotionStart, stanceWays.IStep, Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;
  }

  /**
   * Take one step with a throw, a blow or a lean, and stay over that foot.
   *
   * @returns The act with the moments `begin`, `still`, `loads`, at which the foot leaves, `passes`,
   *   `plants`, `over` and `end`.
   */
  export function step({ id, location, from, until, body, stood = from, ...goes }: IStep): IAutoMovieStagingGroup {
    const { still: waits, positions, contacts, balanced } = stanceWays({ body, stood }).step(goes);
    return AutoMovieMotionPassage.course({ id, location, from, ...(until === undefined ? {} : { until }), beats: [beat("still", waits), ...beatsOf({ body, stood }, positions)], contacts, balanced });
  }
}
