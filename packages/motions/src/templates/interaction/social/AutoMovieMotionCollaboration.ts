import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { comesLast } from "../../../internal/statement/comesLast";
import { labelled } from "../../../internal/statement/labelled";
import { standing } from "../../../internal/statement/standing";
import type { IAutoMovieMotionPose } from "../../../primitives/act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionExchange } from "../handling/AutoMovieMotionExchange";
import { AutoMovieMotionHandling } from "../handling/AutoMovieMotionHandling";

const { act, at, borne } = labelled("Collaboration");

/**
 * Work that several bodies do together.
 *
 * To pull at a rope, to escort, to shield, to pull back and to haul up are
 * `AutoMovieMotionGrappling.hold` with what goes on meanwhile beside it. It is also how several
 * people hold a piece of furniture or a casualty, which `AutoMovieMotionCarrying.carry` moves.
 */
export namespace AutoMovieMotionCollaboration {
  /** Things that go from hand to hand along a line. */
  export interface IBucketBrigade
    extends
      IAutoMovieMotionStart,
      Pick<IAutoMovieMotionStance, "bearings" | "balanced"> {
    /**
     * The things in the order in which they are taken up. Each goes along the same line.
     *
     * @minItems 1
     */
    readonly items: readonly [IBucketBrigade.IItem, ...IBucketBrigade.IItem[]];
  }
  export namespace IBucketBrigade {
    /** The way of one thing. Each holder keeps it until the next one has it. */
    export interface IItem {
      /** How the first one takes it up. */
      readonly lifts: Omit<AutoMovieMotionHandling.IPickUp, keyof IAutoMovieMotionStart | "holds" | "stance"> & {
        /** How the body stands then. */
        readonly pose: IAutoMovieMotionPose;
      };

      /** How each one gives it to the next one, in order along the line. */
      readonly passes: readonly IPass[];

      /** How the last one puts it down. */
      readonly stacks: Omit<AutoMovieMotionHandling.IPutDown, keyof IAutoMovieMotionStart | "grip" | "stance"> & {
        /** How the body stands then. */
        readonly pose: IAutoMovieMotionPose;
      };
    }

    /** One change of the holder. */
    export interface IPass extends Omit<
      AutoMovieMotionExchange.IHandOver,
      keyof IAutoMovieMotionStart | "grip" | "answer" | "bearings" | "balanced"
    > {
      /** How the next one takes it. */
      readonly takes: Omit<AutoMovieMotionExchange.ITakes, "type" | "holds">;
    }
  }

  /**
   * Pass things down a line, from who takes them up to who puts them down.
   *
   * A change begins when the giver has the thing and the receiver has given the one before away
   * and is back. So several things are on the way at once, and the slowest pair makes the pace.
   *
   * @returns The act with the moments `begin` and `end`, and for each thing, counted from 0,
   *   `placed0`, at which it lies on its place.
   */
  export function bucketBrigadePass(
    props: IBucketBrigade,
  ): IAutoMovieStagingGroup {
    const { location } = props;
    const name = (item: number, step: number): string => `item${item}Step${step}`;
    const withdrawals: IAutoMovieInstantReference[] = [];
    return act(props, ({ items, bearings, balanced }) => ({
      moments: [
        ...items.map((
          { passes }: IBucketBrigade.IItem,
          item: number,
        ): StatementDraft => after(`placed${item}`, at(`way/${name(item, passes.length + 1)}/contact`), 0)),
        comesLast("end", items.flatMap((
          { passes }: IBucketBrigade.IItem,
          item: number,
        ) =>
          Array.from({ length: passes.length + 1 }, (_, step: number) => at(`way/${name(item, step + 1)}/end`)))),
      ],
      lasting: borne({ bearings, balanced }, at("end")),
      way: items.flatMap((
        { lifts, passes, stacks }: IBucketBrigade.IItem,
        item: number,
      ): readonly StatementDraft[] => {
        // A shorter route leaves the later holders' withdrawal references intact.
        const ready = (step: number): StatementDraft => {
          const receives: boolean = step <= passes.length;
          const prior: IAutoMovieInstantReference | undefined = receives ? withdrawals[step] : undefined;
          if (receives) withdrawals[step] = at(`${name(item, step + 1)}/end`);
          return comesLast(`${name(item, step)}From`, [
            step === 0 ? at("begin") : at(`${name(item, step - 1)}/${step === 1 ? "end" : "leaves"}`),
            ...(prior === undefined ? [] : [prior]),
          ]);
        };
        const start = (step: number): IAutoMovieMotionStart => ({ id: name(item, step), location, from: at(`${name(item, step)}From`) });
        const given = (step: number): IAutoMovieInstantReference => at(`${name(item, step + 1)}/leaves`);
        const { pose: lifted, ...first } = lifts;
        const { pose: stacked, ...last } = stacks;
        // A place bears its item from the beginning of the line, including
        // any wait for a free holder. Only the lift ends that one contact.
        const waiting: StatementDraft[] = [];
        if (first.support !== null) {
          const { clear, ...support } = first.support;
          waiting.push(AutoMovieMotionContact.rest({
            ...support,
            id: `${name(item, 0)}Waiting`,
            location,
            from: at("begin"),
            lasts: at(`${name(item, 0)}/lifts`),
            end: { over: 0, clear },
            stance: UNSTATED,
          }));
        }
        return [
          ...waiting,
          ready(0), AutoMovieMotionHandling.pickUp({ ...first, ...start(0), support: null, holds: given(0), stance: standing(lifted) }),
          ...passes.flatMap((
            { takes, ...pass }: IBucketBrigade.IPass,
            index: number,
          ): readonly StatementDraft[] => [
            ready(index + 1),
            AutoMovieMotionExchange.handOver({ ...pass, ...start(index + 1), grip: null, answer: { ...takes, type: "takes", holds: given(index + 1) }, bearings: [], balanced: [] }),
          ]),
          ready(passes.length + 1), AutoMovieMotionHandling.putDown({ ...last, ...start(passes.length + 1), grip: null, stance: standing(stacked) }),
        ];
      }),
    }));
  }
}
