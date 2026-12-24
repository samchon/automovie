import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartStepLocomote,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesSplit,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanWalkFacingYaw,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CRUTCH_WALK_STYLE } from "../../../internal/assistive/CRUTCH_WALK_STYLE";
import { ROLLATOR_WALK_STYLE } from "../../../internal/assistive/ROLLATOR_WALK_STYLE";
import { crutchWalk } from "../../../internal/assistive/crutchWalk";
import { rollatorWalk } from "../../../internal/assistive/rollatorWalk";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanNavigation } from "../../../primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation";

/**
 * Starts, stops, turns and changes of direction on a level floor.
 *
 * Every action enters standing on both feet and keeps the author's seconds. To
 * chain into another action without a pause:
 *
 * - Leave `wait` and `hold` at zero, and cut at `arrive` or `lastFootfall`
 *   straight into the next action instead of a neutral
 *   `AutoMovieMotionHumanEveryday.stand`.
 * - Keep a lowered body moving with {@link crouchWalk}, and lay a gaze, a gesture
 *   or a ball over the travel with `AutoMovieMotionHumanChainCore.over`.
 */
export namespace AutoMovieMotionHumanLocomotion {
  /** Declare the first grip and the exact gap between tip and floor during advance. */
  export type IAidWalk = Pick<IAutoMovieMotionHumanAidWalk.ICommon, "prop" | "origin"> & {
    reach: number;
    clearance: number;
    /** Explicit swing-foot clearance above the floor between footfalls, metres. */
    footLift?: number;
    stations: readonly [IStation, ...IStation[]];
  } & (
    | { kind: "walker"; trail: AutoMovieHumanSide }
    | { kind: "cane" | "crutch"; hand: AutoMovieHumanSide }
  );

  /** Supply a load transfer or name the unbraced step times explicitly. */
  export type IStation = IAutoMovieMotionHumanAidWalk.IStation & (
    | { brace: IAutoMovieMotionHumanAidWalk.IBrace }
    /** Seconds from lift to tip plant, leading toe-off and trailing toe-off.
     * The walker plants before toe-off. A single aid moves with the leading foot.
     */
    | { brace?: never; plantAt: number; stepAt: number; trailAt: number }
  );

  /** Keep the tip planted during weight transfer and each station pause. */
  export function aidWalk(params: IAidWalk): IAutoMovieMotionHumanPlay {
    const { prop, origin, stations } = params;
    const holding: AutoMovieHumanSide =
      params.kind === "walker" ? params.trail : params.hand;
    const trail: AutoMovieHumanSide = holding;
    const lead: AutoMovieHumanSide = holding === "left" ? "right" : "left";
    const route: readonly IAidStation[] = stations.map((station, index) =>
      declareAidStation(params.kind, station, index + 1),
    );
    const about: IAutoMovieMotionFrameTarget =
      origin === undefined
        ? { type: "root" }
        : {
            type: "world",
            transform: {
              position: origin,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          };

    return {
      name: "aidWalk",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "support", name: "plants" },
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "aidPlant1", yields: ["head"] },
      },
      binding: {
      timing: {
        phases: [
          {
            name: "reach",
            length: params.reach,
            fixed: true,
            event: false,
          },
          ...route.flatMap(({ phases }) => phases),
        ],
        names: {
          [route[0]!.lift]: "aidReady",
          ...Object.fromEntries(
            route.flatMap(({ rest }, index) => [
              ...(stations[index]!.brace === undefined
                ? []
                : [[rest ?? next(index), `aidUnload${index + 1}`]]),
              ...(rest === undefined
                ? []
                : [[next(index), `aidResume${index + 1}`]]),
            ]),
          ),
        },
      },
      operands: {
        plants: AutoMovieMotionHumanBase.support<string>({
          contacts: [
            ...foot(lead, ({ lead: leave }) => leave, ({ trail: land }) => land),
            ...foot(
              trail,
              ({ trail: leave }) => leave,
              ({ rest }, index) => rest ?? next(index),
            ),
            ...windows(
              {
                effector: { type: "held", prop, site: "tip" },
                lift: params.clearance,
              },
              { type: "site", entity: prop, site: "tip" },
              ({ lift }) => lift,
              ({ plant }) => plant,
            ),
          ],
          ends: "standing",
        }),
      },
      groups: {
        hands: params.kind === "walker"
          ? [grip("left", "leftGrip"), grip("right", "rightGrip")]
          : [grip(holding, "grip")],
      },
      },
    };

    /** The instant after a station and its pause. */
    function next(index: number): string {
      return route[index + 1]?.lift ?? "end";
    }

    /** A hand that closes on the standing aid before it moves. */
    function grip(
      side: AutoMovieHumanSide,
      site: string,
    ): ReturnType<typeof AutoMovieMotionHumanGrip.on<string>> {
      return AutoMovieMotionHumanGrip.on<string>({
        target: { type: "site", entity: prop, site },
        side,
        time: route[0]!.lift,
      });
    }

    /** A foot's plants, one at the entry and one at each station. */
    function foot(
      side: AutoMovieHumanSide,
      leave: (station: IAidStation, index: number) => string,
      land: (station: IAidStation, index: number) => string,
    ): IAutoMovieMotionHumanBase.ISupportContact<string>[] {
      return windows(
        {
          effector: { type: "foot", side },
          ...(params.footLift === undefined ? {} : { lift: params.footLift }),
        },
        { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
        leave,
        land,
      );
    }

    /** Plants that carry one entered place from station to station. */
    function windows(
      contact: Pick<
        IAutoMovieMotionHumanBase.ISupportContact<string>,
        "effector" | "lift"
      >,
      entered: IAutoMovieMotionFrameTarget,
      leave: (station: IAidStation, index: number) => string,
      land: (station: IAidStation, index: number) => string,
    ): IAutoMovieMotionHumanBase.ISupportContact<string>[] {
      return [
        { effector: contact.effector, end: leave(route[0]!, 0) },
        ...route.map((station, index) => ({
          ...contact,
          target: placed(entered, stations[index]!),
          start: land(station, index),
          ...(route[index + 1] === undefined
            ? {}
            : { end: leave(route[index + 1]!, index + 1) }),
          ...(contact.effector.type === "held" ? loaded(station, index) : {}),
        })),
      ];
    }

    /** The aid's stated share of the weight over both steps of a braced station. */
    function loaded(
      { lead: start, rest }: IAidStation,
      index: number,
    ): Pick<IAutoMovieMotionHumanBase.ISupportContact<string>, "load"> {
      const { brace }: IAutoMovieMotionHumanAidWalk.IStation = stations[index]!;
      return brace === undefined
        ? {}
        : { load: { share: brace.load, start, end: rest ?? next(index) } };
    }

    /** An entered place turned about the walk's origin and moved to a station. */
    function placed(
      of: IAutoMovieMotionFrameTarget,
      { x, z, turn }: IAutoMovieMotionHumanAidWalk.IStation,
    ): IAutoMovieMotionFrameTarget {
      return {
        type: "offset",
        of: {
          type: "turn",
          of,
          from: about,
          to: {
            type: "offset",
            of: about,
            axes: "world",
            transform: {
              position: { x: 0, y: 1, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          degrees: turn ?? 0,
        },
        axes: "world",
        transform: {
          position: { x, y: 0, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      };
    }
  }

  /** A walk between two crutches or behind a frame on wheels. */
  export type IAidedWalk = ICrutchWalk | IRollatorWalk;

  /** A walk with a crutch in each hand. Both stand on their tips beside the walker as the play begins. */
  export interface ICrutchWalk extends IAutoMovieMotionHumanTemplateParams {
    /**
     * How the crutches and the feet go on:
     *
     * - `swingTo`: both crutches, then the healthy foot up to them.
     * - `swingThrough`: both crutches, then the healthy foot past them.
     * - `fourPoint`: one crutch, the other side's foot, the other crutch, the other foot.
     */
    readonly mode: "swingTo" | "swingThrough" | "fourPoint";

    /** The left hand's crutch and the right hand's, each with the sites `grip` and `tip`. */
    readonly props: readonly [left: string, right: string];

    /** The leg that is spared. It leaves the floor for the whole walk in a swing, and steps first in `fourPoint`. */
    readonly injuredLeg: AutoMovieHumanSide;

    /**
     * Where the walker is after each round: the floor between the feet, +Y up and +Z the
     * way walked. The feet and the crutches stand there as they stood to the walker at the
     * beginning.
     *
     * @minItems 1
     */
    readonly stations: readonly IAutoMovieMotionFrameTarget[];

    /** The lifts, the lean, the spared leg and the weight; `CRUTCHES` when absent. */
    readonly style?: crutchWalk.IStyle;

    readonly seconds: {
      /** Seconds to close the hands on both crutches. @exclusiveMinimum 0 */
      readonly reach: number;

      /** Seconds a crutch is in the air. @exclusiveMinimum 0 */
      readonly tip: number;

      /** Seconds a foot is in the air. @exclusiveMinimum 0 */
      readonly foot: number;

      /** Seconds from one landing to the next departure. @exclusiveMinimum 0 */
      readonly shift: number;

      /** Seconds after the last landing. @exclusiveMinimum 0 */
      readonly settle: number;
    };
  }

  /** A walk behind a rollator, whose open back is toward the walker. */
  export interface IRollatorWalk extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "wheeledRollator";

    /** The rollator, with the grips `leftGrip` and `rightGrip` and the hinges `leftBrakeLever` and `rightBrakeLever`. */
    readonly props: readonly [rollator: string];

    /** Where the walker goes and by which steps. The walk takes its seconds from it. */
    readonly route: IAutoMovieMotionHumanBase.IRoute;

    /** The weight on the handles and the squeeze of the brakes; `ROLLATOR` when absent. */
    readonly style?: rollatorWalk.IStyle;

    /** Whether the hands stay on the handles at the end; they let go when absent. */
    readonly retain?: boolean;

    readonly seconds: {
      /** Seconds to take the handles. @exclusiveMinimum 0 */
      readonly reach: number;

      /** The last seconds of the walk, under the brakes; shorter than the walk. @exclusiveMinimum 0 */
      readonly brake: number;

      /** Seconds the rollator stands before the levers are let go. @exclusiveMinimum 0 */
      readonly settle: number;
    };
  }

  /** How the crutches of `crutchAndWalkerNuances` go. */
  export const CRUTCHES = CRUTCH_WALK_STYLE;

  /** How the rollator of `crutchAndWalkerNuances` goes. */
  export const ROLLATOR = ROLLATOR_WALK_STYLE;

  /**
   * Walk with a crutch in each hand, or push a rollator. For one cane, one crutch or a
   * frame that is picked up, use {@link aidWalk}.
   *
   * The hands have the crutches at `held`. In round `k` of a swing the crutches go from
   * `tipsUp<k>` to `tipsDown<k>` and the foot from `footUp<k>` over `footPass<k>` to
   * `footDown<k>`. In `fourPoint` the names begin with `leftTip`, `rightFoot`, `rightTip`
   * and `leftFoot` instead. The rollator publishes `roll`, `brake` and `stop`.
   *
   * To rest on the seat of the rollator, follow it with {@link turnInPlace} and
   * `AutoMovieMotionHumanEveryday.sit` on its site `seat`.
   *
   * The compiler still refuses both swings: a support on two crutches with a foot that
   * never lands waits for it. `fourPoint` and the rollator do not.
   *
   * @param props The aids, the way and the seconds.
   * @returns The play. The crutches stay in the hands at its end.
   */
  export function crutchAndWalkerNuances(
    props: IAidedWalk,
  ): IAutoMovieMotionHumanPlay {
    if (props.mode === "wheeledRollator") {
      const { props: [rollator], mode: _mode, style = ROLLATOR_WALK_STYLE, retain = false, ...walk } = props;
      return rollatorWalk({ ...walk, rollator, style, retain });
    }
    const { props: [left, right], injuredLeg, style = CRUTCH_WALK_STYLE, ...walk } = props;
    return crutchWalk({
      ...walk,
      crutches: { left, right },
      injured: injuredLeg,
      style,
    });
  }

  export interface IWindow {
    /**
     * Seconds allowed for the motion to settle, positive.
     * @exclusiveMinimum 0
     */
    seconds: number;

    /**
     * Seconds at the entry before movement, 0 when omitted.
     * @minimum 0
     */
    wait?: number;

    /**
     * Extra seconds after the deadline, 0 when omitted.
     * @minimum 0
     */
    hold?: number;
  }

  /**
   * Level travel from the standing entry to the last supplied ground point.
   *
   * @todo The compiler refuses a stated `speed` beside a window and every `profile`. Until
   *   it plays them, the seconds of the window set the speed, and a walk of age, of
   *   pregnancy or on a prosthesis is a style of `AutoMovieMotionHumanGait`.
   */
  export interface ITravel
    extends IWindow,
      Pick<
        IAutoMovieMotionHumanStep.IMeasureLocomote,
        "speed" | "face" | "stride" | "armSwing" | "elbows" | "profile"
      > {
    /** Walk, run forward or move backward facing independently of travel. */
    mode: "walk" | "run" | "backpedal";

    /** Ordered ground points after the entry, in world metres. */
    path: readonly [IAutoMovieVector3, ...IAutoMovieVector3[]];

    /**
     * Heading during travel. Omission selects path facing. For backpedal,
     * path facing keeps the entry yaw.
     */
    facing?:
      | "path"
      | IAutoMovieMotionHumanWalkFacingYaw
      | IAutoMovieMotionFrameTargetWorld;
  }

  /** A walk across a floor with gaps and solids. */
  export interface INavigate
    extends
      Omit<ITravel, "mode" | "path">,
      Pick<AutoMovieMotionHumanNavigation.IWalkPath, "floor"> {
    /** The destination on the floor, in world metres, as the path of a locomotion takes it. */
    to: IAutoMovieVector3;
  }

  /** A stepped turn about the entry stance. */
  export interface ITurnInPlace extends IWindow {
    /**
     * Final heading, in degrees about world +Y from +Z, or a fixed world
     * point whose position sets the bearing from the entry root.
     */
    facing:
      | IAutoMovieMotionHumanWalkFacingYaw
      | IAutoMovieMotionFrameTargetWorld;
  }

  /** One sideways step and follow at an authored cadence. */
  export interface ISideShuffle {
    /** Lateral stance displacement in world metres, with zero vertical component. */
    travel: IAutoMovieVector3;

    /**
     * Seconds from the nearer foot's lift to its plant, positive.
     * @exclusiveMinimum 0
     */
    leadSeconds: number;

    /**
     * Seconds from that plant to the following foot's plant, positive.
     * @exclusiveMinimum 0
     */
    followSeconds: number;

    /**
     * Seconds to hold the final stance, 0 when omitted.
     * @minimum 0
     */
    hold?: number;
  }

  /** A walk with an authored pelvis lowering during travel. */
  export interface ICrouchWalk
    extends
      IWindow,
      Pick<IAutoMovieMotionHumanBase.IRoute, "target" | "via" | "arrivalFacing" | "pace"> {
    /**
     * Mean pelvis displacement during the gait, negative, in hip heights.
     * @exclusiveMaximum 0
     */
    pelvis: number;
  }

  /** A route with one timed intermediate stop before the final destination. */
  export interface IRouteWithStop
    extends Pick<
      IAutoMovieMotionHumanBase.IRoute,
      "target" | "via" | "arrivalFacing" | "pace"
    > {
    /** Floor frame reached and held before departure on the second leg. */
    stop: IAutoMovieMotionFrameTarget;

    /**
     * Seconds allowed for the first leg and its stop, positive.
     * @exclusiveMinimum 0
     */
    firstSeconds: number;

    /**
     * Seconds allowed for the second leg and its final stance, positive.
     * @exclusiveMinimum 0
     */
    secondSeconds: number;
  }

  /** Keep the exact movement window on a declared path. */
  export function travel(props: ITravel): IAutoMovieMotionHumanPlay {
    const { seconds, wait, hold, ...route } = props;
    return windowed(
      "travel",
      { seconds, wait, hold },
      AutoMovieMotionHumanStep.locomote({
        ...route,
        start: "move",
        end: "hold",
      }),
    );
  }

  /** Find a route on the named floor, including its holes and obstacles. */
  export function navigate(props: INavigate): IAutoMovieMotionHumanPlay {
    const { seconds, wait, hold, floor, to, ...gait } = props;
    return windowed(
      "navigate",
      { seconds, wait, hold },
      AutoMovieMotionHumanStep.locomote({
        ...gait,
        mode: "walk",
        path: [to],
        within: floor,
        start: "move",
        end: "hold",
      }),
    );
  }

  /** Step to the requested heading with no destination translation. */
  export function turnInPlace(props: ITurnInPlace): IAutoMovieMotionHumanPlay {
    return windowed(
      "turnInPlace",
      props,
      AutoMovieMotionHumanStep.locomote({
        mode: "walk",
        facing: props.facing,
        turn: "step",
        start: "move",
        end: "hold",
      }),
    );
  }

  /** Lead sideways and bring the other foot across only after the lead lands. */
  export function sideShuffle(props: ISideShuffle): IAutoMovieMotionHumanPlay {
    return {
      name: "sideShuffle",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({
          require: { base: "standing", planted: ["left", "right"] },
        }),
        parts: [{ type: "input", name: "feet", operation: "stepShuffle" }],
        policy: { decisive: "step1", interrupts: settled },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "lead",
              length: props.leadSeconds,
              fixed: true,
              event: false,
            },
            { name: "follow", length: props.followSeconds, fixed: true },
            { name: "hold", length: props.hold ?? 0, fixed: true, event: false },
          ],
        },
        operands: {
          feet: AutoMovieMotionHumanStep.shuffle({
            travel: props.travel,
            start: "start",
            end: "follow",
            follow: { type: "step", start: "follow", end: "hold" },
          }),
        },
      },
    };
  }

  /** Hold the requested pelvis height throughout a lowered walk. */
  export function crouchWalk(props: ICrouchWalk): IAutoMovieMotionHumanPlay {
    const { seconds, wait, hold, pelvis, ...route } = props;
    return windowed(
      "crouchWalk",
      { seconds, wait, hold },
      AutoMovieMotionHumanBase.travel({
        ...route,
        gait: { bob: { mean: pelvis, amplitude: 0 } },
        start: "move",
        end: "hold",
      }),
    );
  }

  /** Reach a named stop and resume the same route on the second leg's clock. */
  export function routeWithStop(
    props: IRouteWithStop,
  ): IAutoMovieMotionHumanPlay {
    const { stop, firstSeconds, secondSeconds, ...route } = props;
    return move(
      "routeWithStop",
      {
        phases: [
          { name: "first", length: firstSeconds, fixed: true, event: false },
          { name: "resume", length: secondSeconds, fixed: true },
        ],
        names: { end: "arrive" },
      },
      AutoMovieMotionHumanBase.travel({
        ...route,
        start: "start",
        end: "end",
        pass: { target: stop, time: "resume" },
      }),
    );
  }

  const settled = {
    any: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
  } as const;

  type Travel = IAutoMovieMotionHumanPartStepLocomote<string> | IAutoMovieMotionHumanPartTravel<string>;

  function windowed(
    name: string,
    window: IWindow,
    operation: Travel,
  ): IAutoMovieMotionHumanPlay {
    return move(
      name,
      {
        phases: [
          { name: "wait", length: window.wait ?? 0, fixed: true, event: false },
          { name: "move", length: window.seconds, fixed: true },
          { name: "hold", length: window.hold ?? 0, fixed: true },
        ],
        names: { hold: "arrive" },
      },
      operation,
    );
  }

  function move(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    operation: Travel,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: operation.type, name: "route" },
        parts: [],
        policy: { decisive: "arrive", interrupts: settled },
      },
      binding: { timing, operands: { route: operation } },
    };
  }
}

interface IAidStation {
  /** The station's phases, in order. */
  phases: readonly IAutoMovieMotionHumanPhases.IPhase[];

  /** The aid leaves the floor, which opens the station. */
  lift: string;

  /** The aid lands. */
  plant: string;

  /** The leading foot leaves. */
  lead: string;

  /** The leading foot lands and the trailing one leaves. */
  trail: string;

  /** The trailing foot lands and the walker rests; none without a pause. */
  rest: string | undefined;
}

/** Give each foot and the aid one explicit window on a shared station clock. */
function declareAidStation(
  kind: IAutoMovieMotionHumanAidWalk["kind"],
  station: AutoMovieMotionHumanLocomotion.IStation,
  n: number,
): IAidStation {
  const lift = `lift${n}`;
  const step = `step${n}`;
  const plant = `aidPlant${n}`;
  const load = `aidLoad${n}`;
  const trail = `trail${n}`;
  const rest = station.pause ? `aidPause${n}` : undefined;
  const lead = station.brace === undefined ? step : load;
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
  const { brace, duration } = station;
  if (brace !== undefined) {
    phases.push(
      { name: lift, length: brace.advance, fixed: true, event: false },
      { name: plant, length: brace.settle, fixed: true },
      { name: load, length: brace.lead, fixed: true },
      {
        name: trail,
        fixed: true,
        event: false,
        length: after(
          after(after(duration, brace.advance), brace.settle),
          brace.lead,
        ),
      },
    );
  } else {
    const { plantAt, stepAt, trailAt } = station;
    const walker = kind === "walker";
    const first = walker ? plantAt : stepAt;
    const second = walker ? stepAt : plantAt;
    phases.push(
      { name: lift, length: first, fixed: true, event: false },
      {
        name: walker ? plant : step,
        length: after(second, first),
        fixed: true,
        event: walker,
      },
      {
        name: walker ? step : plant,
        length: after(trailAt, second),
        fixed: true,
        event: !walker,
      },
      {
        name: trail,
        length: after(duration, trailAt),
        fixed: true,
        event: false,
      },
    );
  }
  if (rest !== undefined && station.pause !== undefined)
    phases.push({ name: rest, length: station.pause, fixed: true });
  return { lift, lead, plant, trail, rest, phases };

  /** What is left of a stretch once its leading part has passed. */
  function after(
    of: IAutoMovieMotionHumanPhasesSplit["of"],
    passed: number,
  ): IAutoMovieMotionHumanPhasesSplit {
    return { type: "split", of, lead: passed, exact: true, take: "rest" };
  }
}
