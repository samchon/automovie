import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { heldDrive } from "../play/heldDrive";
import type { IWorkBeat } from "./IWorkBeat";
import { handWay } from "./handWay";

/**
 * Take a handle and move the joint under it through its travels.
 *
 * The handle is held from `<name>Held` to `<name>Left`. A travel publishes its own name as
 * the joint gets there.
 *
 * @param props The handle, the hand and the travels.
 * @param from The instant the hand sets out.
 * @param after The instant the hand is back.
 */
export function drivenBeat(
  props: drivenBeat.IDriven,
  from: string,
  after: string,
): IWorkBeat {
  const { name, prop, articulation, handle, hand, reach, travels, withdraw } = props;
  const held: string = `${name}Held`;
  const left: string = `${name}Left`;
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
    {
      ...handWay({
        name: from, side: hand, to: { type: "site", entity: prop, site: handle }, ...(reach === undefined ? {} : { seconds: reach }),
      }),
      event: true,
    },
    { name: held, length: travels[0]!.seconds },
  ];
  const keys: { time: string; travel: number | "rest"; stop?: true }[] = [
    { time: held, travel: 0 },
  ];
  for (const [i, { name: there, travel, hold }] of travels.entries()) {
    const way: number | undefined = travels[i + 1]?.seconds;
    // The hand lets go where the last travel ends.
    const next: string = way === undefined ? left : `${there}Left`;
    keys.push({ time: there, travel, stop: true });
    if (hold !== undefined || way === undefined)
      keys.push({ time: next, travel, stop: true });
    if (hold !== undefined) phases.push({ name: there, length: hold });
    if (hold === undefined && way === undefined)
      phases.push({ name: there, length: props.settle });
    if (way !== undefined)
      phases.push({ name: hold === undefined ? there : next, length: way, event: hold === undefined });
  }
  phases.push({ name: left, length: withdraw });
  return {
    phases,
    operations: [{ articulation, handle, hand }, ...props.also === undefined ? [] : [props.also]].flatMap(
      (work) =>
        heldDrive({
          prop,
          articulation: work.articulation,
          handle: work.handle,
          side: work.hand,
          keys,
          start: from,
          time: held,
          release: left,
          end: after,
        }),
    ),
  };
}

/** Companion types of {@link drivenBeat}. */
export namespace drivenBeat {
  /** A handle on a joint of a prop. */
  export interface IDriven {
    /** The stem of the published instants. */
    readonly name: string;

    readonly prop: string;

    /** The joint. */
    readonly articulation: string;

    /** The gripped site, which rides the joint. */
    readonly handle: string;

    readonly hand: AutoMovieHumanSide;

    /** A joint that the other hand moves the same way at the same time; none when absent. */
    readonly also?: Pick<IDriven, "articulation" | "handle" | "hand">;

    /**
     * Seconds to the handle; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Where it is moved, in order. It starts from wherever the joint stands as the action
     * is entered.
     *
     * @minItems 1
     */
    readonly travels: readonly ITravel[];

    /**
     * Seconds the hand stays on the handle at the end of the last travel, where that
     * travel states no hold.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  export interface ITravel {
    /** The instant the joint is there. */
    readonly name: string;

    /**
     * How far the joint is from where it stood as the action was entered, in degrees or
     * metres; `rest` is its own zero.
     */
    readonly travel: number | "rest";

    /**
     * Seconds it takes.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds the joint stays there; it goes straight on when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly hold?: number;
  }
}
