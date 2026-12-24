import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import type { IWorkBeat } from "./IWorkBeat";
import { handWay } from "./handWay";

/**
 * Take a mouse, work with it and leave it where it is.
 *
 * The thumb and the last two fingers hold its body, which leaves the index and the
 * middle finger to the buttons and the wheel.
 *
 * @param props The mouse and the acts with it.
 * @param from The instant the hand leaves for the mouse.
 * @param after The instant the hand is back.
 */
export function mouseBeat(
  props: mouseBeat.IMouse,
  from: string,
  after: string,
): IWorkBeat {
  const { name, mouse, hand, at, reach, grip, clickTravel, acts, withdraw } = props;
  const left: string = `${name}Left`;
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
    handWay({
      name: from,
      side: hand,
      to: { type: "site", entity: mouse, site: "bodyGrip" },
      ...(reach === undefined ? {} : { seconds: reach }),
    }),
    { name: `${name}Held`, length: grip, fixed: true },
  ];
  const operations: IAutoMovieMotionHumanOperand<string>[] = [];
  const glides: readonly mouseBeat.IStand[] = acts.flatMap((act, i) =>
    act.type === "glide"
      ? [{ on: act.to, from: acts[i + 1]?.name ?? left, leaves: act.name }]
      : [],
  );
  // The mouse stands where it was found until the first glide and where each glide took it until the next one.
  const stands: readonly Omit<mouseBeat.IStand, "leaves">[] = glides.length === 0
    ? []
    : [{ on: at, from: acts[0]!.name }, ...glides];
  const stages: readonly IAutoMovieMotionHumanReach.IStage<string>[] = stands.flatMap(
    ({ on, from: start }, i) => {
      const end: string = glides[i]?.leaves ?? left;
      return start === end
        ? []
        : [
            {
              type: "goal" as const,
              start,
              end,
              goal: {
                effector: {
                  type: "held" as const,
                  prop: mouse,
                  site: "baseSlide",
                },
                target: on,
                align: "contact" as const,
              },
            },
          ];
    },
  );
  for (const [i, act] of acts.entries()) {
    const next: string = acts[i + 1]?.name ?? left;
    switch (act.type) {
      case "glide":
        phases.push({ name: act.name, length: act.seconds });
        break;
      case "click": {
        const { button, times, press, hold, gap } = act;
        phases.push({ name: act.name, length: press, fixed: true });
        const contacts = Array.from({ length: times }, (_, k) => {
          const down: string = `${act.name}${k + 1}`;
          const up: string = `${down}Up`;
          phases.push(
            { name: down, length: hold, fixed: true },
            {
              name: up,
              length: k === times - 1 ? press : gap,
              fixed: true,
              event: false,
            },
          );
          return {
            digit: button === "leftButton"
              ? "indexTip" as const
              : "middleTip" as const,
            target: { type: "site" as const, entity: mouse, site: button },
            travel: clickTravel,
            drive: button,
            time: down,
            hold: up,
          };
        });
        operations.push(
          AutoMovieMotionHumanHand.pressSites<string>({
            side: hand,
            arms: "kept",
            start: act.name,
            end: next,
            contacts,
          }),
        );
        break;
      }
      case "scroll": {
        const touch = {
          type: "contact",
          digit: "indexPad",
          target: act.on,
        } as const;
        phases.push({ name: act.name, length: act.seconds });
        operations.push(
          AutoMovieMotionHumanMechanism.drive<string>({
            prop: mouse,
            articulation: "scrollWheel",
            keys: [
              { time: act.name, travel: 0 },
              { time: next, travel: act.degrees, stop: true },
            ],
          }),
          AutoMovieMotionHumanHand.sequence<string>({
            side: hand,
            keys: [
              { time: act.name, digits: [touch], stop: true },
              { time: next, digits: [{ ...touch, hold: false }], stop: true },
            ],
            back: after,
          }),
        );
        break;
      }
    }
  }
  phases.push({ name: left, length: withdraw, fixed: true });
  return {
    phases,
    operations: [
      AutoMovieMotionHumanGrip.on<string>({
        target: { type: "site", entity: mouse, site: "bodyGrip" },
        side: hand,
        digits: { close: ["Thumb", "Ring", "Little"] },
        start: from,
        time: `${name}Held`,
        release: left,
        back: after,
        ...(stages.length === 0 ? {} : { stages }),
      }),
      ...operations,
    ],
  };
}

/** Companion types of {@link mouseBeat}. */
export namespace mouseBeat {
  /** Work with a mouse. The hand holds it from `<name>Held` to `<name>Left`. */
  export interface IMouse {
    readonly type: "mouse";

    /** The stem of the published instants, unique in the work. */
    readonly name: string;

    /** The mouse, which lies free on the desk or the pad. */
    readonly mouse: string;

    readonly hand: AutoMovieHumanSide;

    /** Where the mouse stands before, +Y out of the desk and +Z the way it points. */
    readonly at: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to reach the mouse; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds the hand settles on the mouse before the first act.
     *
     * @exclusiveMinimum 0
     */
    readonly grip: number;

    /**
     * Metres a button goes down.
     *
     * @exclusiveMinimum 0
     */
    readonly clickTravel: number;

    /**
     * What is done with it, in order.
     *
     * @minItems 1
     */
    readonly acts: readonly IAct[];

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  export type IAct = IGlide | IClick | IScroll;

  /** A place where the mouse stands between two glides. */
  export interface IStand {
    readonly on: IAutoMovieMotionFrameTarget;

    /** The instant it comes to stand there. */
    readonly from: string;

    /** The instant the glide that brought it set off. */
    readonly leaves: string;
  }

  /** Slide the mouse over the desk. */
  export interface IGlide {
    readonly type: "glide";

    /** The instant it sets off. */
    readonly name: string;

    /** Where it comes to stand, read like {@link IMouse.at}. */
    readonly to: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the glide.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** Press a button. It is down from `<name>1` to `<name>1Up`, and so on. */
  export interface IClick {
    readonly type: "click";

    /** The instant the finger starts down. */
    readonly name: string;

    /** The left one is pressed by the index finger and the right one by the middle finger. */
    readonly button: "leftButton" | "rightButton";

    /**
     * 1 for a click and 2 for a double click.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly times: number;

    /**
     * Seconds down, and again up at the end.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /**
     * Seconds the button stays down.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds from one release to the next time the button is down.
     *
     * @exclusiveMinimum 0
     */
    readonly gap: number;
  }

  /** Roll the wheel under the index finger. */
  export interface IScroll {
    readonly type: "scroll";

    /** The instant the wheel starts to turn. */
    readonly name: string;

    /** The top of the wheel, +Y out of it. */
    readonly on: IAutoMovieMotionFrameTarget;

    /** Degrees the wheel turns, positive about its axis to the mouse's left. */
    readonly degrees: number;

    /**
     * Seconds of the turn.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }
}
