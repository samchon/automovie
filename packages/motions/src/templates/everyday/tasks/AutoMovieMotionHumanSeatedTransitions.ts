import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSeatedHeelBounce,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Changes of support on a seat and foot movements from a stationary seat. */
export namespace AutoMovieMotionHumanSeatedTransitions {
  export interface IRise {
    /** Seconds from entry until the seat stops bearing. */
    seatOff: number;
    /** Seconds from entry until standing. */
    standing: number;
    /** Total duration including the standing hold. */
    seconds: number;
    push?: "thighs" | "armrests";
  }

  export interface IShift extends Omit<
    IAutoMovieMotionHumanBase.IScoot,
    "phases" | "times"
  > {
    /** Seconds from entry until the hips lift. */
    seatOff?: number;
    /** Seconds from entry until the hips return to the seat. */
    seatContact?: number;
    /** Total duration including the seated hold. */
    seconds?: number;
  }

  export interface ICross {
    side: AutoMovieHumanSide;
    /** The contact frame on the opposite thigh at the knee. */
    knee: IAutoMovieMotionFrameTarget;
    /** Travel time in seconds in each direction. */
    travel: number;
    /** Seconds resting on the other leg. */
    hold: number;
  }

  /** Transfer weight to the seat before settling. */
  export function sit(
    props: Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0],
  ): IAutoMovieMotionHumanPlay {
    return seat("sit", props);
  }

  /** Follow the seat's named carrier from first contact, transferring feet to its footrests when requested. */
  export function sitCarried(
    props: Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0],
  ): IAutoMovieMotionHumanPlay {
    return seat("sitCarried", props);
  }

  /** Release the seat at seatOff and permit walking from standing. */
  export function rise(
    { push, seatOff, standing, seconds }: IRise,
  ): IAutoMovieMotionHumanPlay {
    return change(
      "rise",
      AutoMovieMotionHumanBase.standUp({
        times: { seatOff: "seatOff", standing: "standing" },
        ...(push === undefined ? {} : { push }),
      }),
      [
        { name: "prepare", length: { type: "at", time: seatOff }, event: false },
        { name: "seatOff", length: { type: "at", time: standing } },
        { name: "standing", length: { type: "at", time: seconds } },
      ],
      {
        decisive: "standing",
        interrupts: { stand: cut("standing"), walk: cut("standing") },
      },
    );
  }

  /** Leave unspecified intervals to the compiler's measurement of this shift. */
  export function shift(
    { seatOff, seatContact, seconds, ...move }: IShift,
  ): IAutoMovieMotionHumanPlay {
    const operation = AutoMovieMotionHumanBase.scoot({
      ...move,
      times: { seatOff: "seatOff", seatContact: "seatContact" },
    });
    return change(
      "shift",
      operation,
      [
        {
          name: "prepare",
          event: false,
          length: seatOff === undefined
            ? AutoMovieMotionHumanBase.measureScoot(operation, {
                end: "seatOff",
              })
            : { type: "at", time: seatOff },
        },
        {
          name: "seatOff",
          length: seatContact === undefined
            ? AutoMovieMotionHumanBase.measureScoot(operation, {
                start: "seatOff",
                end: "seatContact",
              })
            : { type: "at", time: seatContact },
        },
        {
          name: "seatContact",
          length: seconds === undefined
            ? AutoMovieMotionHumanBase.measureScoot(operation, {
                start: "seatContact",
              })
            : { type: "at", time: seconds },
        },
      ],
      {
        family: "shift",
        decisive: "seatContact",
        interrupts: { rise: cut("seatContact"), shift: cut("seatContact") },
      },
    );
  }

  /** Rest the ankle end of the shin on the other knee and return to entry. */
  export function crossAnkleOverKnee(p: ICross): IAutoMovieMotionHumanPlay {
    return seated(
      "crossAnkleOverKnee",
      {
        phases: [
          { name: "lift", length: p.travel, event: false },
          { name: "ankleContact", length: p.hold, fixed: true },
          { name: "ankleRelease", length: p.travel },
        ],
        names: { end: "footDown" },
      },
      AutoMovieMotionHumanReach.leg({
        side: p.side,
        back: "footDown",
        stages: [
          {
            type: "goal",
            start: "ankleContact",
            end: "ankleRelease",
            goal: {
              effector: { type: "shin", side: p.side, at: 1 },
              target: p.knee,
              align: "contact",
            },
          },
        ],
      }),
      "ankleContact",
      "footDown",
      { sit: cut("seated") },
    );
  }

  /** Keep the ball planted and mark the first peak half a beat after entry. */
  export function seatedHeelBounce(
    p: IAutoMovieMotionHumanSeatedHeelBounce,
  ): IAutoMovieMotionHumanPlay {
    const pace = { amount: p.cadence, seconds: 1 };
    const lift = { type: "paced", amount: 0.5, pace } as const;
    return seated(
      "seatedHeelBounce",
      {
        phases: [
          { name: "lift", length: lift, fixed: true, event: false },
          {
            name: "heelPeak",
            fixed: true,
            length: {
              type: "split",
              of: { type: "paced", amount: p.count, pace },
              lead: lift,
              exact: true,
              take: "rest",
            },
          },
        ],
        names: { end: "heelDown" },
      },
      AutoMovieMotionHumanFoot.bounce({
        side: p.side,
        start: "start",
        end: "heelDown",
        count: p.count,
        angle: p.amplitude,
      }),
      "heelDown",
      "heelDown",
    );
  }

  function cut(start: string): IAutoMovieMotionHumanInterruptRow[] {
    return [{ window: { start, end: 1 }, kind: "inertialize", entry: 0 }];
  }

  function seat(
    name: string,
    props: Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0],
  ): IAutoMovieMotionHumanPlay {
    const play = AutoMovieMotionHumanEveryday.sit(props);
    return {
      ...play,
      name,
      law: {
        ...play.law,
        policy: {
          ...play.law.policy,
          interrupts: {
            stand: [
              {
                window: { start: 0, end: "seatContact" },
                kind: "inertialize",
                entry: 0,
              },
            ],
            rise: cut("seatContact"),
            shift: cut("seated"),
            crossAnkleOverKnee: cut("seated"),
          },
        },
      },
    };
  }

  function change(
    name: string,
    operation: IAutoMovieMotionHumanOperand,
    phases: IAutoMovieMotionHumanPhases.IPhase[],
    policy: IAutoMovieMotionHumanPlay["law"]["policy"],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: operation.type, name: "support" },
        parts: [],
        policy,
      },
      binding: { timing: { phases }, operands: { support: operation } },
    };
  }

  function seated(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    movement: IAutoMovieMotionHumanOperand,
    decisive: string,
    down: string,
    accepts?: IAutoMovieMotionHumanPlay["law"]["policy"]["accepts"],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.requireStationarySeatAndFeet(),
        parts: [{ type: "inputs", name: "leg", over: ["base"] }],
        policy: {
          decisive,
          interrupts: { rise: cut(down), [name]: cut(down) },
          ...(accepts === undefined ? {} : { accepts }),
        },
      },
      binding: { timing, groups: { leg: [movement] } },
    };
  }
}
