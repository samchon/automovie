import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingCoursePoints, IAutoMovieStagingGroup, IAutoMovieStagingNumber } from "@automovie/interface";

import { legsHelpers } from "../../../internal/legged/legsHelpers";
import { ZERO } from "../../../internal/statement/ZERO";
import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bounded } from "../../../internal/statement/bounded";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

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
    /** The sites of the feet, each with the share of a pass by which it is later than the pass. */
    readonly feet: Readonly<Record<string, number>>;
    readonly passes: number;
  }

  /** How a body goes. */
  export interface IGo extends IAutoMovieMotionStart, IOrder {
    /** Id of the body. */
    readonly body: string;

    /** A frame that rides its trunk, with `+Y` up and `+Z` ahead at the begin. */
    readonly trunk: IAutoMovieFrameReference;

    /** How far it comes on in a pass, to the left and ahead: lengths of its rig, or metres where they are plain numbers. */
    readonly stride: Pick<sized.IShift, "x" | "z">;

    /** Seconds of a pass, stated outright or by what they depend on, such as the time in which a leg of a length swings under the weight. */
    readonly period: IAutoMovieStagingNumber;

    /** Share of a pass for which a foot stands. */
    readonly duty: number;

    /** Metres by which a foot is lifted straight up before it swings, and comes straight down. */
    readonly lift: number;

    /** How much lower the trunk is on the way, so that a leg reaches ahead and back. 0 when absent. */
    readonly sinks?: sized.ILength;

    /** Metres or body length by which the trunk may lie off its way. The staging's tolerance when absent. */
    readonly near?: IAutoMovieStagingNumber;
  }

  /**
   * Go. A foot stays where it stood until its first swing.
   *
   * @returns The act with the moments `begin` and `end`, at which the last foot has done its last pass.
   */
  export function go(props: IGo): IAutoMovieStagingGroup {
    const { location, body } = props;
    return act(props, ({ trunk, feet, stride: { x = 0, z = 0 }, period, passes, duty, lift, sinks = 0, near }) => {
      const far: number = legsHelpers.passed({ feet, passes });
      const start: IAutoMovieInstantReference = at("begin");
      const world = { type: "world" } as const;
      // Only the displacement advances with the cycle. Its axes follow the trunk at the start.
      const axes: IAutoMovieFrameReference = { type: "aligned", place: world, attitude: trunk };
      /** So many passes after the begin. */
      const passesOn = (share: number): IAutoMovieInstantReference => ({ type: "between", from: start, to: at("end"), share: share / far });
      const point = (share: number, down: sized.ILength, when: IAutoMovieInstantReference): IAutoMovieStagingCoursePoints.IPoint =>
        ({ place: ORIGIN, shift: { x: sized.times(x, share), y: sized.times(down, -1), z: sized.times(z, share) }, at: when });
      const stands = Object.entries(feet).map(([foot, phase]) => ({ foot, phase, leaves: Math.min(phase, duty / 2) }));
      const [first, ...others] = stands.map(({ foot, phase, leaves }): AutoMovieMotionPassage.ISteps.IEnd => ({
        id: foot, phase, hangs: leaves === 0, limb: null,
        contacts: [{
          a: {
            type: "carried", frame: facing(held(onPart(body, foot), start)), from: world,
            to: {
              type: "aligned", attitude: world,
              place: held(shifted(axes, { x: sized.times(x, phase + 1 - duty / 2), z: sized.times(z, phase + 1 - duty / 2) }), start),
            },
          },
          b: onPart(body, foot), hold: STANDS,
          from: 1 - duty, to: 1, begin: { over: 0, clear: lift }, end: { over: 0, clear: lift },
        }],
      }));
      const cruise: readonly IAutoMovieStagingCoursePoints.IPoint[] = Array.from(
        { length: Math.max(0, Math.floor((far - 0.125) / 0.25)) },
        (_, index) => {
          const share: number = (index + 1) * 0.25;
          return point(share, sinks, passesOn(share));
        },
      );
      return {
        moments: [after("end", at("way/steps/end"), 0)],
        way: [
          {
            type: "path" as const, id: "goes", during: during(start, at("end")), pace: { type: "keyed" as const }, tolerance: { ...(near === undefined ? {} : { distance: near }), angle: 4 },
            course: {
              type: "points" as const, frame: trunk, in: held(trunk, start), points: [point(0, 0, start), ...cruise, point(far, sinks, at("end"))],
              attitude: { type: "keyed" as const, keys: [{ at: start, rotation: LEVEL }] },
            },
          },
          AutoMovieMotionPassage.steps({
            id: "steps", location, from: start, period: { least: period, most: period }, count: passes, carrier: null, balanced: [], ends: [first!, ...others],
            shift: { in: axes, by: { position: ORIGIN, rotation: LEVEL }, shift: { x, z } },
            beside: stands.filter(({ leaves }) => leaves > 0).map(({ foot, leaves }) => ({
              a: facing(held(onPart(body, foot), start)), b: onPart(body, foot), hold: STANDS, from: start, to: passesOn(leaves),
            })),
          }),
        ],
      };
    });
  }

  /** A foot stays on its place and rolls over its toe as the leg goes back. */
  export const STANDS: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(45), turnY: bounded(20), turnZ: bounded(20) };
}

