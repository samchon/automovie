import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPlatformDive,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSalto,
} from "@automovie/interface";

import { AutoMovieMotionHumanFlight as Flight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanWater as Water } from "../../../primitives/human/perform/AutoMovieMotionHumanWater";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Actions in the air: jumps, saltos, dives, canopy descents and landings. */
export namespace AutoMovieMotionHumanAerial {
  /** The named posture keys used during a canopy descent. */
  export type CanopyInstant = "start" | "deploy" | "full" | "end";

  /** A free fall and canopy descent from an airborne entry. */
  export interface ICanopyDescent
    extends Omit<
      IAutoMovieMotionHumanFlight.IFall<CanopyInstant>,
      "start" | "open" | "end"
    > {
    /** The height trigger, inflation time and inflated drag area. */
    canopy: IAutoMovieMotionHumanFlight.ICanopy;
  }

  /** A two-foot jump from standing, straight up or to a spot. */
  export interface IJump {
    /**
     * The root's rise above its take-off height, metres; positive.
     * @exclusiveMinimum 0
     */
    apex: number;

    /**
     * The spot on the landing surface the jump comes down on, read at the
     * start. The root lands over it as it stood over the floor beneath it,
     * and as high above it. Straight up when absent.
     */
    to?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the crouch and push before the feet leave; positive.
     * @exclusiveMinimum 0
     */
    push: number;

    /**
     * Knee flexion at the deepest of the crouch, degrees in [0, 130].
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /** Whether the arms swing up with the push. */
    arms?: boolean;
  }

  /**
   * A somersaulting or twisting jump from standing, in place or to a spot
   * (`IAutoMovieMotionHumanSalto.IParams`).
   */
  export type ISalto = Omit<IAutoMovieMotionHumanSalto.IParams, "shape"> & {
    shape: "straight" | IAutoMovieMotionHumanExerciseKey.IShape;
  };

  /** A landing from an airborne entry. */
  export interface ILand {
    /** A fixed fixture and optional site under the landing feet. */
    on?: IAutoMovieMotionHumanFlight.ILand["on"];

    /** The feet that touch; both together when absent. */
    feet?: "both" | AutoMovieHumanSide;

    /**
     * Seconds from touchdown until standing again; positive.
     * @exclusiveMinimum 0
     */
    recover: number;

    /**
     * Knee flexion at the deepest, degrees in [0, 130].
     * @minimum 0
     * @maximum 130
     */
    depth?: number;
  }

  /** Free fall, canopy inflation and descent to first contact. Play land next. */
  export function canopyDescent(props: ICanopyDescent): IAutoMovieMotionHumanPlay {
    const fall = Flight.fall<CanopyInstant>({ ...props, start: "start", open: "deploy", end: "end" });
    const operation = { type: "input", name: "fall" } as const;
    return {
      name: "canopyDescent",
      law: {
        type: "human", timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({ require: { base: "airborne" } }),
        parts: [{ type: "input", name: "fall", operation: "flightFall", over: ["base"] }],
        policy: { decisive: "touchdown" },
      },
      binding: {
        timing: {
          phases: [
            { name: "fall", length: { type: "operation", operation, end: "deploy" }, fixed: true, event: false },
            { name: "deploy", length: props.canopy.inflation, fixed: true },
            { name: "full", length: { type: "operation", operation, start: "full" }, fixed: true },
          ],
          names: { end: "touchdown" },
        },
        operands: { fall },
      },
    };
  }

  /** Leave both feet and travel to the selected spot. Play land at touchdown. */
  export function jump(props: IJump): IAutoMovieMotionHumanPlay {
    return launchJump(props);
  }

  /** Close into the authored flight shape and open to land on the feet. */
  export function salto(props: ISalto): IAutoMovieMotionHumanPlay {
    return launchJump(props);
  }

  function launchJump(props: IJump | ISalto): IAutoMovieMotionHumanPlay {
    const { apex, to, push, depth, arms } = props;
    const launch: IAutoMovieMotionHumanFlightCourse = {
      type: "course", start: "support", apex, ...(to === undefined ? {} : { end: to }),
    };
    const arc = {
      start: "takeoff", end: "end", launch, landing: "feet",
      ...(to === undefined ? {} : { land: to }),
    } as const;
    const flight = "somersaults" in props
      ? Flight.rotate({
          ...arc, shape: props.shape,
          turns: {
            somersaults: props.somersaults,
            ...(props.twists === undefined ? {} : { twists: props.twists }),
            ...(props.axis === undefined ? {} : { axis: props.axis }),
          },
        })
      : Flight.arc(arc);
    return {
      name: "somersaults" in props ? "salto" : "jump",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "push", operation: "flightTakeoff" },
        parts: [{ type: "input", name: "flight", operation: "flight", over: ["base"] }],
        policy: { decisive: "takeoff" },
      },
      binding: {
        timing: {
          phases: [
            { name: "push", length: push, event: false, fixed: true },
            { name: "takeoff", length: { type: "operation", operation: { type: "input", name: "flight" } }, fixed: true },
          ],
          names: { end: "touchdown" },
        },
        operands: {
          push: Flight.takeoff({
            start: "start", time: "takeoff", feet: "both", launch,
            ...(depth === undefined ? {} : { depth }),
            ...(arms === undefined ? {} : { arms }),
          }),
          flight,
        },
      },
    };
  }

  /** Line up for a hands-first entry and decelerate under the surface. */
  export function dive(props: IAutoMovieMotionHumanPlatformDive.IParams): IAutoMovieMotionHumanPlay {
    const { to, apex, support, depth, lineup, shape, water } = props;
    const launch: IAutoMovieMotionHumanFlightCourse = {
      type: "course", start: "support", end: to, apex,
    };
    const flight = Flight.arc({
      launch, start: "takeoff", end: "waterEntry", land: to, landing: "hands",
      arrival: { shape, held: lineup },
    });
    const duration: IAutoMovieMotionHumanOperationLength = { type: "operation", operation: flight };
    return {
      name: "dive",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "push", operation: "flightTakeoff" },
        parts: [{ type: "inputs", name: "descent", over: ["base"], chained: true }],
        policy: { decisive: "waterEntry" },
      },
      binding: {
        timing: {
          phases: [
            { name: "push", length: props.push, event: false, fixed: true },
            { name: "takeoff", length: { type: "split", of: duration, lead: lineup, take: "rest", exact: true }, fixed: true },
            { name: "lined", length: lineup, fixed: true },
            { name: "waterEntry", length: props.stop, fixed: true },
          ],
        },
        operands: {
          push: Flight.takeoff({
            start: "start", time: "takeoff", feet: "both", launch, support,
            ...(depth === undefined ? {} : { depth }),
          }),
        },
        groups: {
          descent: [
            flight,
            Water.immersed({ start: "waterEntry", end: "end", water: { surface: water }, stop: true }),
          ],
        },
      },
    };
  }

  /** Absorb the incoming velocity on the selected feet and return to standing. */
  export function land({ recover, ...contact }: ILand): IAutoMovieMotionHumanPlay {
    return {
      name: "land",
      law: {
        type: "human", timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({ require: { base: "airborne" } }),
        parts: [{ type: "input", name: "landing", operation: "flightLand", over: ["base"] }],
        policy: { decisive: "touchdown" },
      },
      binding: {
        timing: {
          phases: [{ name: "touchdown", length: recover, fixed: true }],
          names: { end: "settled" },
        },
        operands: { landing: Flight.land({ ...contact, time: "touchdown", end: "end" }) },
      },
    };
  }
}
