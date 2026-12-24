import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachCourseStage,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanReachTraceStage,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { IWorkBeat } from "./IWorkBeat";
import { handWay } from "./handWay";

/**
 * Take a prop with one hand, bring it through a row of stops and set it down.
 *
 * It is taken at `<name>Taken` and let go at `<name>Placed`. A stop publishes its own
 * name as the prop arrives, and leaves at `<stop>Left` where it is held for a while.
 *
 * @param props The prop, the hand and where the prop goes.
 * @param from The instant the hand sets out.
 * @param after The instant the hand is back, or the last stop of a prop that is kept ends.
 */
export function handledBeat(
  props: handledBeat.IHandled,
  from: string,
  after: string,
): IWorkBeat {
  const { name, prop, hand, start, stops, place, back } = props;
  const placed: string = `${name}Placed`;
  /** Seconds of the way that follows each stop; none after the last stop of a kept prop. */
  const ways: readonly (number | undefined)[] = [
    ...stops.slice(1).map((stop) => stop.seconds),
    place?.seconds ?? back,
  ];
  const first: number | undefined = stops[0]?.seconds ?? place?.seconds ?? back;
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
  const taken: string = first === undefined ? after : `${name}Taken`;
  if (start.type === "taken") {
    phases.push({
      ...handWay({ name: from, side: hand, to: gripped(prop, start.grip), ...(start.reach === undefined ? {} : { seconds: start.reach }) }),
      event: true,
    });
    if (first !== undefined) phases.push({ name: taken, length: first });
  } else if (first !== undefined) phases.push({ name: from, length: first });
  const stages: IAutoMovieMotionHumanReach.IStage<string>[] = stops.flatMap((
    stop,
    i,
  ) => {
    const way: number | undefined = ways[i];
    if (stop.hold === undefined) {
      // A kept prop arrives at its last stop as the beat ends.
      if (way !== undefined) phases.push({ name: stop.name, length: way });
      return staged(prop, stop, way === undefined ? after : stop.name, undefined);
    }
    phases.push({ name: stop.name, length: stop.hold }, ...stop.within ?? []);
    if (way !== undefined)
      phases.push({ name: `${stop.name}Left`, length: way, event: false });
    return staged(prop, stop, stop.name, way === undefined ? after : `${stop.name}Left`);
  });
  if (place !== undefined)
    phases.push({ name: placed, length: place.withdraw });
  const via = place?.via === undefined ? {} : { via: place.via };
  if (start.type === "taken") {
    const { grip, along, digits, kind } = start;
    return { phases, operations: [AutoMovieMotionHumanGrip.on<string>({
      target: gripped(prop, grip), side: hand, start: from, time: taken,
      ...(along === undefined ? {} : { along }), ...(digits === undefined ? {} : { digits: { close: digits } }),
      ...(kind === undefined ? {} : { grip: kind }), ...(stages.length === 0 ? {} : { stages }),
      ...(place === undefined ? { take: true } : {
        release: placed, ...(place.stays === undefined ? { back: after } : {}), place: { target: place.target, ...via },
      }),
    })] };
  }
  const operations: readonly IAutoMovieMotionHumanOperand<string>[] = place === undefined
    ? [
        AutoMovieMotionHumanReach.arm<string>({
          side: hand,
          start: from,
          stages,
          ...(back === undefined ? {} : { back: after }),
        }),
      ]
    : [
        AutoMovieMotionHumanCustody.place<string>({
          prop,
          side: hand,
          target: place.target,
          ...via,
          setback: place.setback ?? 0,
          ...(stages.length === 0 ? {} : { stages }),
          start: from,
          time: placed,
          end: after,
        }),
      ];
  return { phases, operations };
}

function gripped(
  entity: string,
  site: string,
): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site };
}

/** One stop as the stages of the hand, from its arrival until the prop leaves. */
function staged(
  prop: string, { move }: handledBeat.IStop, start: string, end: string | undefined,
): readonly IAutoMovieMotionHumanReach.IStage<string>[] {
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop,
    ...(move.site === undefined ? {} : { site: move.site }),
  };
  switch (move.type) {
    case "at":
      // A stop without a hold is left as it is reached. Without an end the prop would wait there for the next one.
      return [
        {
          type: "goal",
          start,
          end: end ?? start,
          goal: { effector, target: move.target, align: move.align ?? "frame" },
        },
      ];
    case "trace":
      return [
        {
          type: "trace",
          effector,
          frame: move.frame,
          start,
          end: end!,
          path: {
            type: "polyline",
            points: Array.from({ length: move.rounds ?? 1 }, () => move.points).flat(),
          },
          ...(move.align === undefined ? {} : { align: move.align }),
          ...(move.contact === undefined ? {} : { contact: move.contact }),
        },
      ];
    case "strokes": {
      const { from, to, count, align = "frame", events } = move;
      const near = { effector, target: from, align };
      return [
        { type: "goal", start, goal: near },
        {
          type: "stroke",
          start,
          end: end!,
          count,
          stroke: {
            type: "between",
            from: near,
            to: { effector, target: to, align },
          },
          ...(events === undefined ? {} : { events }),
        },
      ];
    }
    case "course": {
      const { type, site, ...course } = move;
      return [{ type, effector, ...course, start, end: end! }];
    }
  }
}

/** Companion types of {@link handledBeat}. */
export namespace handledBeat {
  /** A prop in one hand. */
  export interface IHandled {
    /** The stem of the published instants. */
    readonly name: string;

    readonly prop: string;

    readonly hand: AutoMovieHumanSide;

    /** Whether the hand takes the prop first or holds it as the beat opens. */
    readonly start: ITaken | IHeld;

    /** Where it is brought, in order. */
    readonly stops: readonly IStop[];

    /** Where it is set down; the hand keeps it when absent. */
    readonly place?: IPlace;

    /**
     * Seconds the arm goes back with a prop that is kept; it stays at the last stop when
     * absent.
     *
     * @exclusiveMinimum 0
     */
    readonly back?: number;
  }

  export interface IHeld {
    readonly type: "held";
  }

  /** The hand goes for the prop. */
  export interface ITaken {
    readonly type: "taken";

    /** The site it is gripped by. */
    readonly grip: string;

    /** How it is gripped; the site's own grip when absent. */
    readonly kind?: IAutoMovieMotionHumanGrip.IOn["grip"];

    /** Where along the site, a share from 0 to 1; its middle when absent. */
    readonly along?: number;

    /** The digits that close; all that the grip closes when absent. */
    readonly digits?: readonly IAutoMovieMotionHumanGrip.Digit[];

    /**
     * Seconds to it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;
  }

  export interface IStop {
    /** The instant the prop is there. */
    readonly name: string;

    /**
     * Seconds of the way to it.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds it stays, or of the path; it goes straight on when absent. A path needs
     * them.
     */
    readonly hold?: IAutoMovieMotionHumanPhases.Length;

    /** Phases of other work after `hold`, during which the prop stays as well; none when absent. */
    readonly within?: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];

    readonly move: IAt | ITrace | IStrokes | ICourse;
  }

  /** A site of the prop goes from a place to another one and back, over and over. */
  export interface IStrokes extends Pick<IAt, "align"> {
    readonly type: "strokes";

    readonly site?: string;

    /** Where every stroke starts and ends. */
    readonly from: IAutoMovieMotionFrameTarget;

    /** Where every stroke turns back. */
    readonly to: IAutoMovieMotionFrameTarget;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** The stem that names the turning points, 1 and on; they have no names when absent. */
    readonly events?: string;
  }

  /** A site of the prop comes to a place. */
  export interface IAt {
    readonly type: "at";

    /** The site; the prop's origin when absent. */
    readonly site?: string;

    readonly target: IAutoMovieMotionFrameTarget;

    /** How the two frames meet; `frame` when absent. */
    readonly align?: IAutoMovieMotionHumanReachGoalStage["goal"]["align"];
  }

  /** A site of the prop is drawn along a line. */
  export interface ITrace extends Pick<
    IAutoMovieMotionHumanReachTraceStage,
    "align" | "contact" | "frame"
  > {
    readonly type: "trace";

    readonly site?: string;

    /** Its points in `frame`. */
    readonly points: Extract<IAutoMovieMotionHumanReachTraceStage["path"], { type: "polyline" }>["points"];

    /**
     * How often the points are gone through in a row; once when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly rounds?: number;
  }

  /** The prop goes to and fro or around. */
  export interface ICourse extends Omit<
    IAutoMovieMotionHumanReachCourseStage,
    "effector" | "start" | "end"
  > {
    readonly site?: string;
  }

  export interface IPlace {
    readonly target: IAutoMovieMotionHumanCustody.IDestination;

    /** The site laid there; the prop's origin when absent. */
    readonly via?: string;

    /**
     * Seconds of the last way.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Metres of a straight end of the way of a prop that is held as the beat opens; the
     * way ends as it comes when absent.
     *
     * @minimum 0
     */
    readonly setback?: number;

    /**
     * Seconds until the hand is back, or open where it `stays`.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;

    /** A hand that took the prop stays there for the beat that follows; it goes back when absent. */
    readonly stays?: true;
  }
}
