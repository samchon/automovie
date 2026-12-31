import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { ZERO } from "../../../internal/statement/ZERO";
import { after } from "../../../internal/statement/after";
import { bounded } from "../../../internal/statement/bounded";
import { labelled } from "../../../internal/statement/labelled";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";

const { on: onPart, beside: shifted, facing, held } = AutoMovieMotionFrame;
const { act, at } = labelled("Legs");

/**
 * A body with any number of feet goes at one speed.
 *
 * Every foot stands for the share `duty` of a pass, and half way through its stand the trunk is over
 * it as it was at rest. So the order of the feet, that share and the way of a pass say the whole
 * gait: walk, trot, pace, canter and gallop, the waves of a centipede and the side way of a crab.
 */
export namespace AutoMovieMotionLegs {
  /** The order of the feet and the number of passes. */
  export interface IOrder {
    /**
     * The sites of the feet, each with the share of a pass by which it is later than the pass. A foot
     * meets the ground in the one point of its site, such as a hoof or a claw. One that rolls over a
     * flat sole walks by `AutoMovieMotionWalk`.
     *
     * @minProperties 1
     */
    readonly feet: Readonly<Record<string, IAutoMovieStagingNumber>>;
    readonly passes: number;
  }

  /** How a body goes. */
  export interface IGo extends IAutoMovieMotionStart, IOrder {
    /** Id of the body. */
    readonly body: string;

    /** A frame that rides its trunk, with `+Y` up and `+Z` ahead at the begin. */
    readonly trunk: IAutoMovieFrameReference;

    /** How far it comes on in a pass, to the left and ahead: lengths of its rig, or metres where they are plain numbers. */
    readonly stride: Required<Pick<sized.IShift, "x" | "z">>;

    /** Seconds of a pass, stated outright or by what they depend on, such as the time in which a leg of a length swings under the weight. */
    readonly period: IAutoMovieStagingNumber;

    /** Share of a pass for which a foot stands. */
    readonly duty: IAutoMovieStagingNumber;

    /**
     * Passes after which a foot leaves its first place at the latest, for a body that goes further
     * before the first swing of that foot than its leg reaches back. After half of `duty` the trunk
     * is as far past it as in every later stand. Until it lands again it bears nothing. Absent, it
     * leaves with its first swing.
     *
     * @exclusiveMinimum 0
     */
    readonly leaves?: IAutoMovieStagingNumber;

    /** Metres of clearance at both edges of each foot contact. Each member draws once per pass. */
    readonly lift: IAutoMovieStagingNumber;

    /** How much lower the trunk is on the way, so that a leg reaches ahead and back. */
    readonly sinks: sized.ILength;

    /** Metres or body length by which the trunk may lie off its way. The staging's tolerance when absent. */
    readonly near?: IAutoMovieStagingNumber;
  }

  /**
   * Go. A foot stays where it stood until its first swing, or until `leaves` where that comes sooner.
   *
   * @returns The act with the moments `begin` and `end`, at which the last foot has done its last pass.
   */
  export function go(props: IGo): IAutoMovieStagingGroup {
    const { location, body } = props;
    return act(props, (
      { trunk: carrier, feet, stride, period: seconds, passes, duty: support, leaves: limit, lift: height, sinks: depth, near },
    ) => {
      const entries = Object.entries(feet).map(([foot, phase]) =>
        [foot, sharedNumber(`@Legs/phase-${foot}`, phase)] as const);
      const start = at("begin");
      const period = sharedNumber("@Legs/period", seconds);
      const window = { least: period, most: period };
      // Without feet the steps repeat nothing, which the compiler reports as the missing member.
      const none: readonly AutoMovieMotionPassage.ISteps.IEnd[] = [];
      if (entries.length === 0) return {
        moments: [after("end", at("way/steps/end"), 0)],
        way: [AutoMovieMotionPassage.steps({
          id: "steps", location, from: start, period: window, count: passes, balanced: [],
          ends: none as AutoMovieMotionPassage.ISteps["ends"], carrier: null, shift: null, beside: [],
        })],
      };
      // The trunk path, cycle and contacts read the same gait in this occurrence.
      const trunk = sharedFrame("@Legs/trunk", carrier);
      const x = sharedNumber("@Legs/strideX", stride.x);
      const z = sharedNumber("@Legs/strideZ", stride.z);
      const sinks = sharedNumber("@Legs/sinks", depth);
      const duty = sharedNumber("@Legs/duty", support);
      const lift = sharedNumber("@Passage/lift", height, true);
      const leaves = limit === undefined ? undefined : sharedNumber("@Legs/leaves", limit);
      const [phase0, ...phases] = entries.map(([, value]) => ({ value }));
      /** The share of a pass by which the last foot is later than the pass. */
      const latest: IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber> = { value: { type: "greatest", terms: [phase0!, ...phases] } };
      /** Passes until it has done its last one. */
      const far = sum(passes, latest);
      const world = { type: "world" } as const;
      // Only the displacement advances with the cycle. Its axes follow the trunk at the start.
      const axes: IAutoMovieFrameReference = { type: "aligned", place: world, attitude: trunk };
      // The cycle and every offset use the same period, regardless of member order.
      const passesOn = (share: IAutoMovieStagingNumber): IAutoMovieInstantReference =>
        at("begin", sum({ value: period, factor: share }));
      const point = (
        share: IAutoMovieStagingNumber,
        down: sized.ILength,
        when: IAutoMovieInstantReference,
      ): IAutoMovieStagingCoursePoints.IPoint =>
        ({ place: ORIGIN, shift: { x: sized.times(x, share), y: sized.times(down, -1), z: sized.times(z, share) }, at: when });
      /** Passes until a foot is half way through its first stand after a swing. */
      const half = (phase: IAutoMovieStagingNumber): IAutoMovieNumberSum<IAutoMovieStagingNumber> => sum(phase, 1, { value: duty, factor: -0.5 });
      /** Where a foot stands so many passes after the begin. */
      const placed = (
        foot: string,
        share: IAutoMovieNumberSum<IAutoMovieStagingNumber>,
      ): IAutoMovieFrameReference => ({
        type: "carried", frame: facing(held(onPart(body, foot), start)), from: world,
        to: { type: "aligned", attitude: world, place: held(shifted(axes, { x: sized.times(x, share), z: sized.times(z, share) }), start) },
      });
      const [first, ...others] = entries.map((
        [foot, phase],
      ): AutoMovieMotionPassage.ISteps.IEnd => {
        const stands = { b: onPart(body, foot), hold: STANDS } as const;
        const place: IAutoMovieFrameReference = placed(foot, half(phase));
        return {
          id: foot, phase, hangs: "pass", limb: null,
          contacts: [{
            ...stands, a: place,
            from: sum(1, { value: duty, factor: -1 }), to: 1, begin: { over: 0, clear: lift }, end: { over: 0, clear: lift },
          }],
          // The cycle runs `before` only when `phase > 0`, and `after` only while this member ends before the cycle.
          // `after` is already shifted by `(passes - 1) * stride`, matching the foot's last pass place.
          before: [{
            ...stands, a: facing(held(onPart(body, foot), start)),
            ...(leaves === undefined ? {} : {
              to: passesOn(sum({ value: { type: "least", terms: [{ value: phase }, { value: leaves }] } })),
            }),
          }],
          after: [{ ...stands, a: place }],
        };
      });
      return {
        moments: [after("end", at("way/steps/end"), 0)],
        way: [
          AutoMovieMotionPassage.steps({
            id: "steps", location, from: start, period: window, count: passes, balanced: [], ends: [first!, ...others],
            carrier: {
              pace: { type: "keyed" },
              tolerance: { ...(near === undefined ? {} : { distance: near }), angle: STEADY },
              course: {
                type: "points", frame: trunk, in: held(trunk, start),
                points: [
                  point(0, 0, start),
                  ...SUNK.map((share) => point(share, sinks, passesOn(share))),
                  point(far, sinks, at("end")),
                ],
                attitude: { type: "keyed", keys: [{ at: start, rotation: LEVEL }] },
              },
            },
            shift: { in: axes, by: { position: ORIGIN, rotation: LEVEL }, shift: { x, z } },
            beside: [],
          }),
        ],
      };
    });
  }

  /** A foot stays on the one point in which it meets the ground, and its leg tips over that point as it goes back. */
  export const STANDS: IAutoMovieDirections = {
    x: ZERO,
    y: ZERO,
    z: ZERO,
    turnX: bounded(45),
    turnY: bounded(20),
    turnZ: bounded(20),
  };
}

/** Degrees by which the trunk may tilt off the attitude in which it set out. */
const STEADY: number = 4;

/** Shares of the first pass at which the trunk is as low as it goes, and still so at an even speed. The end is its only other point. */
const SUNK: readonly number[] = [0.25, 0.5];
