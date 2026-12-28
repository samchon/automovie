import type {
  IAutoMovieBodySet,
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { OPEN_TURNS } from "../../internal/statement/OPEN_TURNS";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { labelled } from "../../internal/statement/labelled";
import { measured } from "../../internal/statement/measured";
import { sum } from "../../internal/statement/sum";
import { valued } from "../../internal/statement/valued";
import { windowOf } from "../../internal/statement/windowOf";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../act/IAutoMovieMotionBend";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";

const { act, at, keeping, lasts, meets } = labelled("Closing");

/** Members that open, close until they touch, or stand between others. */
export namespace AutoMovieMotionClosing {
  /** Members that close on something. */
  export interface IClose extends IAutoMovieMotionStart {
    /** What they close on. */
    readonly on: IAutoMovieBodySet;

    /**
     * Where each joint stands before it closes, so that nothing touches yet. A member that
     * begins behind the thing would touch it from there.
     *
     * @minItems 1
     */
    readonly opens: readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]];

    /** When they are open, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** When the first member has closed, counted from then. */
    readonly closes: AutoMovieMotionWhen;

    /**
     * The members that come until they touch, such as each segment of a digit, or a jaw. Empty
     * where `stands` says it for all of them.
     */
    readonly members: readonly IClose.IMember[];

    /**
     * Where joints stand when they have closed, for a thing whose size is known, such as a hand
     * round a handle. They come there together, and nobody looks where they touch.
     */
    readonly stands?: readonly IAutoMovieMotionBend[];

    /**
     * Metres by which both may press into each other.
     *
     * @minimum 0
     */
    readonly depth: IAutoMovieStagingNumber;

    /** How long the hold lasts for which they close. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /**
     * How they open before that is over. A hold that lasts to the end of the staging is never
     * over, so there they stay closed whatever is stated here. `null`, they stay closed to the
     * end, and further statements or nobody open them.
     */
    readonly parts: IClose.IParting | null;
  }
  export namespace IClose {
    /** Members that open before the hold ends, so that the thing is free when it does. */
    export interface IParting {
      /**
       * Where the joints stand at the end of the hold.
       *
       * @minItems 1
       */
      readonly bends: readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]];

      /**
       * Seconds before the end of the hold at which they begin to open.
       *
       * @exclusiveMinimum 0
       */
      readonly begins: number;

      /**
       * Seconds after the end of the hold for which members and thing still stop each other.
       *
       * @minimum 0
       */
      readonly solid: number;
    }

    /** One member. */
    export interface IMember {
      /** Its solid. */
      readonly solid: IAutoMovieBodySet.IPart;

      /**
       * The joints that close it.
       *
       * @minItems 1
       */
      readonly by: readonly [IAutoMovieCoordinateReference, ...IAutoMovieCoordinateReference[]];

      /**
       * Seconds by which it has closed later than the first one.
       *
       * @minimum 0
       */
      readonly later: number;

      /**
       * Metres from the surface at which it still counts as closed.
       *
       * @exclusiveMinimum 0
       */
      readonly spread: IAutoMovieStagingNumber;
    }
  }

  /**
   * Close members on a thing until each touches it.
   *
   * A member that is too short misses its wish by its distance and breaks no hold. What
   * holds the thing is a contact of its own. The angle of a closed member is stated only by
   * `stands`.
   *
   * @returns The act with the moments `begin`, `open`, `closed` and `end`, which is the end of
   *   the hold.
   */
  export function close(props: IClose): IAutoMovieStagingGroup {
    return act(props, (
      { on, opens, arrives, closes, members, stands = [], depth, lasts: stays, parts: parting },
    ) => {
      const { moments, end } = lasts("closed", stays);
      const parts: IClose.IParting | null = end === null ? null : parting;
      const begins = parts?.begins ?? 0;
      const opening: ReturnType<typeof at> | null = parts === null ? null : at("end", sum({ value: begins, factor: -1 }));
      const held = opening === null ? keeping("closed", stays, end) : during(at("closed"), opening);
      // Entry and closure ask about the same solid. With a single member the
      // meeting asks about that exact set too. A stated pose needs no solids.
      const sets = members.map(({ solid }) => ({ bodies: [solid.body], only: [solid] }));
      const solids: IAutoMovieBodySet | undefined = sets.length < 2 ? sets[0] : {
        bodies: sets.map(({ bodies }) => bodies[0]!),
        only: sets.map(({ only }) => only[0]!),
      };
      // A delayed jaw must already touch when opening starts. Keep the same
      // clock and goal window for members that arrive together.
      let delayed: Map<number, ReturnType<typeof during>> | undefined;
      const touching = (later: number) => {
        if (later === 0) return windowOf(held);
        if (end === null) return during(at("closed", later), null);
        const known = delayed?.get(later);
        if (known) return known;
        const interval = during(at("closed", later), opening ?? end);
        delayed ??= new Map();
        delayed.set(later, interval);
        return interval;
      };
      const closing = members.map(({ by, later, spread }, index): StatementDraft => ({
        type: "goal", id: `closes${index}`, when: touching(later), by, roots: [], approach: { from: at("open") },
        aim: { type: "measure", measure: { type: "clearance", a: sets[index]!, b: on }, within: { most: 0 }, tolerance: spread },
      }));
      const finish = moments[0];
      const limits = delayed
        ? Array.from(delayed.values(), ({ from }) => ({ after: from, least: begins }))
        : parts === null ? undefined : [{ after: at("closed"), least: begins }];
      return {
        moments: [
          comes("open", at("begin"), arrives), comes("closed", at("open"), closes),
          ...(finish && limits ? [{ ...finish, bounds: [...(finish.bounds ?? []), ...limits] }] : moments),
        ],
        way: [
          // Members stop at the thing, whose place its own holds decide. Behind the end each stops the other.
          ...(solids === undefined ? [] : [{
            type: "meeting" as const, id: "solid", during: during(at("begin"), end), a: solids, b: on, law: { type: "solid" as const, depth, moves: "a" as const },
          }]),
          ...(parts === null || parts.solid === 0 || solids === undefined ? [] : [{
            type: "meeting" as const, id: "apart", during: during(at("end"), at("end", parts.solid)), a: solids, b: on, law: { type: "solid" as const, depth },
          }]),
          // The meeting applies before the opening pose. Give each member its own
          // freedoms at entry so an overlapping rest pose can clear the object, which itself stays.
          ...members.map((
            { by }: IClose.IMember,
            index: number,
          ): StatementDraft => ({
            ...measured(`enters${index}`, at("begin"), { type: "clearance", a: sets[index]!, b: on }, { least: sum({ value: depth, factor: -1 }) }),
            // Entry is tested at the start itself. An implicit approach
            // would move a free start one clock resolution past birth.
            by, roots: [], approach: { from: at("begin") },
          })),
          ...opens.map((
            bend: IAutoMovieMotionBend,
            index: number,
          ): StatementDraft => ({ ...valued(`opens${index}`, at("open"), bend), approach: { from: at("begin") } })),
          ...closing,
          ...stands.map((
            bend: IAutoMovieMotionBend,
            index: number,
          ): StatementDraft => ({ ...valued(`stands${index}`, held, bend), approach: { from: at("open") } })),
          ...(parts === null || opening === null ? [] : parts.bends.map((
            bend: IAutoMovieMotionBend,
            index: number,
          ): StatementDraft =>
            ({ ...valued(`parts${index}`, at("end"), bend), approach: { from: opening } }))),
        ],
      };
    });
  }

  /** Which members close on what, for an act that gives the times itself. */
  export interface IGrasp extends Pick<
    IClose,
    "on" | "opens" | "members" | "stands" | "depth" | "parts"
  > {}

  /** A holder with its members, for an act that takes hold with several. */
  export interface IGrip {
    /** What holds. */
    readonly grip: IAutoMovieMotionJoin;

    /** The members that close behind it. `null`, further statements or nobody say it. */
    readonly closes: IGrasp | null;
  }

  /** Members that stand between others. */
  export interface IThread extends IAutoMovieMotionStart {
    /**
     * The members, each in its gap.
     *
     * @minItems 1
     */
    readonly members: readonly [IThread.IMember, ...IThread.IMember[]];

    /** When each stands in its gap, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long they stay there. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }
  export namespace IThread {
    /** One member. */
    export interface IMember {
      /** Its frame, such as the middle of the first segment of a digit. */
      readonly frame: IAutoMovieFrameReference;

      /**
       * What bounds the gap. The gap is the mean of these frames, so it moves with them and
       * fits any size.
       *
       * @minItems 2
       */
      readonly gap: readonly [IAutoMovieFrameReference, IAutoMovieFrameReference, ...IAutoMovieFrameReference[]];

      /** What is wanted there, in the axes of the mean. Along the gap it is open, and so is an absent turn. */
      readonly hold: IAutoMovieDirections;

      /** The joints that may move for it. */
      readonly by: readonly IAutoMovieCoordinateReference[];
    }
  }

  /**
   * Hold members in gaps, as laced fingers before the palms meet, or a thread at an eye.
   *
   * The author states which member stands between which others. Nothing here chooses it.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`.
   */
  export function thread(props: IThread): IAutoMovieStagingGroup {
    return act(props, ({ members, arrives, lasts: stays }) => {
      const { moments, end } = meets("arrival", arrives, stays);
      return {
        moments,
        way: members.map(
          (
            { frame, gap, hold, by }: IThread.IMember,
            index: number,
          ): StatementDraft => ({
            type: "goal",
            id: `gap${index}`,
            when: windowOf(keeping("arrival", stays, end)),
            by,
            approach: { from: at("begin") },
            aim: {
              type: "frame",
              in: {
                type: "between",
                members: gap.map((one: IAutoMovieFrameReference) => ({
                  frame: one,
                  weight: 1,
                })),
              },
              frame,
              hold: { ...OPEN_TURNS, ...hold },
            },
          }),
        ),
      };
    });
  }
}
