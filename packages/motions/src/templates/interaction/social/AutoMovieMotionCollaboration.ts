import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { during } from "../../../internal/statement/during";
import { follows } from "../../../internal/statement/follows";
import { gripped } from "../../../internal/statement/gripped";
import { leading } from "../../../internal/statement/leading";
import { returned } from "../../../internal/statement/returned";
import { standing } from "../../../internal/statement/standing";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionPose } from "../../../primitives/act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { AutoMovieMotionGrappling } from "../grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionExchange } from "../handling/AutoMovieMotionExchange";
import { AutoMovieMotionHandling } from "../handling/AutoMovieMotionHandling";
import type { AutoMovieMotionSocial } from "./AutoMovieMotionSocial";

/**
 * Work and protection that several bodies do together.
 *
 * To escort somebody by the elbow is `AutoMovieMotionHostage.hold` with steps of both. Furniture
 * that several people move, and a casualty that is carried or dragged, are `lift`, `carry` and
 * `setDown` of `AutoMovieMotionCarrying`. To pull somebody back, or up over an edge, is
 * `AutoMovieMotionGrappling.grapple` with the places to which the hold draws them.
 */
export namespace AutoMovieMotionCollaboration {
  /** The steps of one body. */
  export interface ISteps extends Omit<
    AutoMovieMotionPassage.ISteps,
    keyof IAutoMovieMotionStart
  > {}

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
        // Who takes part in a step gave the thing before away one step further on.
        const ready = (step: number): StatementDraft => {
          const earlier: IBucketBrigade.IItem | undefined = items[item - 1];
          const gave: boolean = earlier !== undefined && step <= earlier.passes.length;
          return comesLast(`${name(item, step)}From`, [
            step === 0 ? at("begin") : at(`${name(item, step - 1)}/${step === 1 ? "end" : "leaves"}`), ...(gave ? [at(`${name(item - 1, step + 1)}/end`)] : []),
          ]);
        };
        const start = (step: number): IAutoMovieMotionStart => ({ id: name(item, step), location, from: at(`${name(item, step)}From`) });
        const given = (step: number): IAutoMovieInstantReference => at(`${name(item, step + 1)}/leaves`);
        const { pose: lifted, ...first } = lifts;
        const { pose: stacked, ...last } = stacks;
        return [
          ready(0), AutoMovieMotionHandling.pickUp({ ...first, ...start(0), holds: given(0), stance: standing(lifted) }),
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

  /** Bodies that pull at one thing against each other. */
  export interface ITugOfWar extends AutoMovieMotionGrappling.ITakesHold {
    /**
     * Where frames of the thing or of the pullers are drawn, heave by heave, the first one
     * counted from `closed`. The author decides who wins.
     *
     * @minItems 1
     */
    readonly heaves: readonly [AutoMovieMotionReach.IThrough.IPlace, ...AutoMovieMotionReach.IThrough.IPlace[]];

    /** The steps with which bodies dig in or give way, from `closed` on. Empty, nobody steps. */
    readonly steps: readonly ISteps[];
  }

  /**
   * Take hold of a thing, such as a rope, and pull it to and fro until one side has it.
   *
   * How far each leans back is `stance`. The pull of one side reaches the other one through the
   * thing.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `leaves`, which comes with the
   *   last heave and the last step, and `end`.
   */
  export function tugOfWar(props: ITugOfWar): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { holds, arrives, loads, stance, heaves, steps, returns },
    ) => {
      const back = returned(location, at("leaves"), returns);
      return {
        moments: [
          comes("contact", at("begin"), arrives), follows("closed", at("contact"), loads),
          comesLast("leaves", [at("way/heaves/end"), ...steps.map((
            _: ISteps,
            index: number,
          ) => at(`way/steps${index}/end`))]), back.end,
        ],
        // On the way the steps bear the bodies from there on.
        lasting: borne(stance, at(steps.length === 0 ? "end" : "closed")),
        way: [
          ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: () => at("leaves") }),
          ...stood(leading("contact", arrives, at("closed")), at("contact"), stance),
          AutoMovieMotionReach.through({ id: "heaves", location, from: at("closed"), targets: heaves }),
          ...steps.map((one: ISteps, index: number): StatementDraft => AutoMovieMotionPassage.steps({ ...one, id: `steps${index}`, location, from: at("closed") })),
          ...back.way,
        ],
      };
    });
  }

  /** A body that comes between another one and a threat. */
  export interface IBlockAndShieldPartner extends AutoMovieMotionGrappling.IClinch {
    /**
     * The steps of each body: one between, the other behind it.
     *
     * @minItems 1
     */
    readonly steps: readonly [ISteps, ...ISteps[]];

    /** What watches the threat from `contact` on, such as the heads of both. */
    readonly looks: readonly AutoMovieMotionSocial.IAttends[];
  }

  /**
   * Step between somebody and a threat, keep them behind with one's ends, and stay so.
   *
   * The holds are those of both: palms that keep the other one back, and a hand that clings to a
   * garment. `arrives` counts from the last step.
   *
   * @returns The act with the moments `begin`, `ready`, at which the last step is done, `contact`,
   *   `closed`, `leaves` and `end`.
   */
  export function blockAndShieldPartner(
    props: IBlockAndShieldPartner,
  ): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { steps, holds, arrives, loads, lasts, stance, looks, returns },
    ) => {
      const back = returned(location, at("leaves"), returns);
      const settles = (when: AutoMovieMotionWhen) => (when === 0 ? during(at("contact"), at("leaves")) : during(at("ready"), at("contact")));
      return {
        moments: [
          comesLast("ready", steps.map((_: ISteps, index: number) => at(`way/steps${index}/end`))),
          comes("contact", at("ready"), arrives), follows("closed", at("contact"), loads), comes("leaves", at("closed"), lasts), back.end,
        ],
        lasting: borne(stance, at("end")),
        way: [
          ...steps.map((one: ISteps, index: number): StatementDraft => AutoMovieMotionPassage.steps({ ...one, id: `steps${index}`, location, from: at("begin") })),
          ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: () => at("leaves") }),
          ...stood(settles(arrives), at("contact"), stance),
          ...looks.map((
            look: AutoMovieMotionSocial.IAttends,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...look, id: `looks${index}`, location, from: at("begin"), arrives: at("contact"), lasts: at("leaves") })),
          ...back.way,
        ],
      };
    });
  }
}
