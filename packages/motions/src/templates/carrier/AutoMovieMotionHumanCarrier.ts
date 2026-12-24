import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHoldHandles,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { movedLoad } from "../../internal/transit/movedLoad";
import type { IWorkBeat } from "../../internal/work/IWorkBeat";
import { handledBeat } from "../../internal/work/handledBeat";
import { workPlay } from "../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody as Custody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism as Mechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";

/** Approach, grip and move a carrier with the walking body. */
export namespace AutoMovieMotionHumanCarrier {
  export interface IApproachCart {
    cart: string;
    left?: string;
    right?: string;
    /** Authored floor station from which both handles must be reachable. */
    station: IAutoMovieMotionFrameTarget;
    steps: IAutoMovieMotionHumanWalkParams.ISteps;
    /** Seconds from the closing footfall to the closed grips. */
    reach: number;
  }

  /** Close both hands at the cart after the last approach footfall. */
  export function approachCart(p: IApproachCart): IAutoMovieMotionHumanPlay {
    return {
      name: "approachCart",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "walk", operation: "travel" },
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "handlesOn" },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "approach",
              length: {
                type: "operation",
                operation: { type: "input", name: "walk" },
              },
              fixed: true,
            },
            { name: "reachHandles", length: p.reach, fixed: true },
          ],
          names: { end: "handlesOn" },
        },
        operands: {
          walk: Base.travel({
            target: p.station,
            steps: p.steps,
            start: "start",
            end: "reachHandles",
          }),
        },
        groups: {
          hands: handles(p.cart, p, { start: "reachHandles", time: "end" }),
        },
      },
    };
  }

  /** Keep the two hands on their respective moving handles between transitions. */
  export function holdHandles(
    p: IAutoMovieMotionHumanHoldHandles,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "holdHandles",
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.entered(),
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "handlesOn" },
      },
      binding: {
        timing: {
          phases: [
            { name: "reach", length: p.transition, fixed: true },
            {
              name: "held",
              length: {
                type: "split",
                lead: p.transition,
                exact: true,
                take: "rest",
                of: {
                  type: "split",
                  of: p.duration,
                  lead: p.transition,
                  exact: true,
                  take: "rest",
                },
              },
              fixed: true,
            },
            { name: "letGo", length: p.transition, fixed: true },
          ],
          names: { held: "handlesOn", letGo: "handlesOff" },
        },
        groups: {
          hands: handles(p.on, p, {
            start: "start",
            time: "held",
            release: "letGo",
            back: "end",
          }),
        },
      },
    };
  }

  /** The destination of the walker and carrier, with independent stepping and resistance inputs. */
  export interface IParams extends IAutoMovieMotionHumanCustody.IMeasurePush {
    to: IAutoMovieVector3;
    arrival: IAutoMovieRigidTransform;
    steps: IAutoMovieMotionHumanWalkParams.ISteps;
    /** Seconds remaining at the handles after the closing footfall. */
    settle?: number;
    /** Keep the grip after the stop. */
    retain?: boolean;
    /** Seconds for the transition after the last handle window. */
    blend?: number;
  }

  export type IPushCart = Omit<IParams, "direction" | "to"> & { to?: IAutoMovieVector3 };

  /** Preserve the entry offset relative to the cart unless a separate floor mark is authored. */
  export function pushCart(p: IPushCart): IAutoMovieMotionHumanPlay {
    return transport(
      "pushCart",
      { ...p, direction: "push" },
      p.to === undefined
        ? {
            type: "kept",
            of: { type: "root" },
            from: { type: "root", entity: p.carrier },
            to: { type: "world", transform: p.arrival },
          }
        : floorMark(p.to),
    );
  }

  /** Move both bodies to their paired marks on the same travel clock. */
  export function push(p: IParams): IAutoMovieMotionHumanPlay {
    return transport("push", p, floorMark(p.to));
  }

  /** The parameters of {@link pushStrollerOrCart}. */
  export type IStrollerOrCart = ISteer | IKerbMount | IParkingBrake;

  /** What the hands hold and what the wheels cost. */
  export interface IPushed extends IAutoMovieMotionHumanTemplateParams {
    /** A pram or a shopping trolley. */
    readonly carrier: string;

    /** The place on the handle for each hand that holds it; at least one hand does. */
    readonly handles: Readonly<Partial<Record<AutoMovieHumanSide, string>>>;

    readonly resistance: IAutoMovieMotionHumanCustody.IPushResistance;
  }

  /** Push it along a way with bends. */
  export interface ISteer extends IPushed {
    readonly mode: "steer";

    /** The walk. The carrier keeps its place before the walker and turns with them. */
    readonly route: IAutoMovieMotionHumanBase.IRoute;

    /** Seconds after the last footfall. @exclusiveMinimum 0 */
    readonly settle: number;

    /** Something the hand on this side takes from a shelf on the way and lays down; nothing when absent. */
    readonly pickUp?: {
      readonly prop: string;
      readonly grip: string;

      /** The hand that takes it. It is off the handle all the way, and the other one steers. */
      readonly side: AutoMovieHumanSide;

      /** Where it is laid, such as in the basket. */
      readonly to: IAutoMovieMotionHumanCustody.IDestination;

      /** Seconds since the walk began. @exclusiveMinimum 0 */
      readonly after: number;

      /** Seconds to it. @exclusiveMinimum 0 */
      readonly reach: number;

      /** Seconds to where it is laid. @exclusiveMinimum 0 */
      readonly bring: number;

      /** Seconds until the hand is back. @exclusiveMinimum 0 */
      readonly withdraw: number;
    };
  }

  /** Bring a pram up a kerb. */
  export interface IKerbMount extends IPushed {
    readonly mode: "kerbMount";

    /**
     * The poses of the carrier in order: tipped back about its rear axle, rolled on over the
     * kerb, down on its front wheels, and up with the rear ones. The author states each so
     * that the wheels clear the kerb. A foot goes with a move, such as the ball of one onto
     * the step at the rear axle as the handle is pressed down.
     *
     * @minItems 1
     */
    readonly moves: readonly movedLoad.IMove[];

    /** Metres a foot is lifted on a step. @exclusiveMinimum 0 */
    readonly lift: number;

    /** Seconds after the last pose. @exclusiveMinimum 0 */
    readonly settle: number;
  }

  /** Press or free the brake at the rear axle with one foot. */
  export interface IParkingBrake extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "parkingBrake";
    readonly carrier: string;
    readonly foot: AutoMovieHumanSide;

    /** The hands that stay on the handle; none when absent. */
    readonly handles?: IPushed["handles"];

    /** Degrees the pedal goes down from where it stands, or `rest` to free it. */
    readonly travel: number | "rest";

    readonly seconds: {
      /** Seconds to the pedal, and again back. @exclusiveMinimum 0 */
      readonly step: number;

      /** Seconds the pedal goes down. @exclusiveMinimum 0 */
      readonly press: number;

      /** Seconds the foot stays on it. @exclusiveMinimum 0 */
      readonly hold: number;
    };
  }

  /**
   * Push a pram or a trolley round bends, with one hand free for a shelf where it is asked,
   * bring a pram up a kerb, or work its brake.
   *
   * A push ends its walk at `stopped`; something taken on the way is held at `itemTaken` and
   * lies at `itemPlaced`. A kerb publishes the names of its moves. The brake is under the foot
   * at `onPedal` and set at `braked`. The hands hold on at the end, so that one follows the
   * other.
   *
   * @param props The mode, the carrier and where it goes.
   * @returns The play.
   */
  export function pushStrollerOrCart(
    props: IStrollerOrCart,
  ): IAutoMovieMotionHumanPlay {
    const { manner } = props;
    const shared = {
      name: "pushStrollerOrCart",
      ...(manner === undefined ? {} : { manner }),
    };
    switch (props.mode) {
      case "steer": {
        const { route, settle, pickUp } = props;
        return workPlay({
          ...shared,
          base: Base.travel<string>({
            ...route,
            start: "start",
            end: "stopped",
          }),
          decisive: "stopped",
          beats: [
            ...steered(pickUp),
            {
              phases: [{ name: "stopped", length: settle }],
              operations: [
                Custody.push<string>({
                  ...pushed(props, pickUp?.side),
                  start: "start",
                  end: "stopped",
                }),
              ],
            },
          ],
        });
      }
      case "kerbMount": {
        const { carrier, moves, lift, settle } = props;
        const { phases, steps, sink, path } = movedLoad(moves, "start", settle);
        const last: string = moves[moves.length - 1]!.name;
        return workPlay({
          ...shared,
          decisive: last,
          base: Base.footwork<string>({
            start: "start",
            end: "end",
            lift,
            steps,
            sink,
          }),
          beats: [
            {
              phases,
              operations: [
                Custody.push<string>({
                  ...pushed(props),
                  start: "start",
                  end: last,
                  path: [
                    { time: "start", pose: { type: "root", entity: carrier } },
                    ...path,
                  ],
                }),
              ],
            },
          ],
        });
      }
      case "parkingBrake": {
        const { carrier, foot, handles = {}, travel, seconds: { step, press, hold } } = props;
        const side: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(foot);
        return workPlay({
          ...shared, decisive: "braked",
          // The other foot carries the body while this one is on the pedal.
          base: Base.footwork<string>({ start: "start", end: "end", steps: [], weight: [
            { time: "start", side, share: 0 }, { time: "onPedal", side, share: 1 }, { time: "leaving", side, share: 1 }, { time: "end", side, share: 0 },
          ] }),
          beats: [{
            phases: [
              { name: "start", length: step }, { name: "onPedal", length: press }, { name: "braked", length: hold }, { name: "leaving", length: step },
            ],
            operations: [
              Reach.leg<string>({ side: foot, back: "end", stages: [{ type: "goal", start: "onPedal", end: "leaving", goal: {
                effector: { type: "foot", side: foot, point: "ball" }, target: { type: "site", entity: carrier, site: "brakePedal" },
                align: "contact", track: "live",
              } }] }),
              Mechanism.drive<string>({ prop: carrier, articulation: "brake", keys: [
                { time: "onPedal", travel: 0 }, { time: "braked", travel, stop: true },
              ] }),
              ...held(handles).map(({ side: hand, site }) => AutoMovieMotionHumanGrip.on<string>({
                side: hand, target: { type: "site", entity: carrier, site }, start: "start", time: "onPedal", take: false,
              })),
            ],
          }],
        });
      }
    }
  }

  function handles(
    entity: string,
    sites: { left?: string; right?: string },
    window: { start: string; time: string; release?: string; back?: string },
  ): IAutoMovieMotionHumanOperand<string>[] {
    return (["left", "right"] as const).map((side) =>
      AutoMovieMotionHumanGrip.on({
        ...window,
        side,
        take: false,
        target: { type: "site", entity, site: sites[side] ?? `${side}Handle` },
      }),
    );
  }

  function floorMark(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }

  function transport(
    name: string,
    p: Omit<IParams, "to">,
    target: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanPlay {
    const { carrier, handles, direction, resistance, arrival, steps, settle = 0, retain } = p;
    const facing = direction === "pull" ? "entry" : "path";
    const stop = settle === 0 ? "end" : "stop";
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "walk", operation: "travel" },
        parts: [{ type: "input", name: "load", operation: "custodyPush", over: ["base"] }],
        policy: { decisive: "stop" },
      },
      binding: {
        timing: {
          phases: [
            { name: "roll", length: { type: "operation", operation: { type: "input", name: "walk" } }, fixed: true },
            ...(settle === 0 ? [] : [{ name: "stop", length: settle, fixed: true }]),
          ],
          names: { end: [...(settle === 0 ? ["stop"] : []), ...(retain ? [] : ["release"])] },
        },
        ...(p.blend === undefined ? {} : {
          interrupts: retain
            ? { stand: [{ window: { start: "end", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend, keep: ["grip"] }] }
            : {
                stand: [{ window: { start: "release", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend }],
                walk: [{ window: { start: "release", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend }],
              },
        }),
        operands: {
          walk: Base.travel({ steps, target, facing, arrivalFacing: facing, start: "roll", end: stop }),
          load: Custody.push({
            carrier, handles, direction, resistance, start: "roll", end: stop,
            path: [
              { time: "roll", pose: { type: "root", entity: carrier } },
              { time: stop, pose: arrival },
            ],
            ...(retain ? {} : { release: "end" }),
          }),
        },
      },
    };
  }

  /** The hands on the handle, but for the one that is needed elsewhere. */
  function held(
    handles: IPushed["handles"],
    free?: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanCustody.IHandle[] {
    return (["left", "right"] as const).flatMap((side) => {
      const site: string | undefined = handles[side];
      return site === undefined || side === free ? [] : [{ side, site }];
    });
  }

  function pushed(
    { carrier, handles, resistance }: IPushed,
    free?: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanCustody.IMeasurePush {
    return {
      carrier,
      handles: held(handles, free),
      direction: "push",
      resistance,
    };
  }

  /** The walk, and what is taken from a shelf within it. */
  function steered(pickUp: ISteer["pickUp"]): readonly IWorkBeat[] {
    const walk = {
      type: "operation",
      operation: { type: "input", name: "support" },
    } as const;
    if (pickUp === undefined)
      return [{ phases: [{ name: "start", length: walk, fixed: true }], operations: [] }];
    const { prop, grip, side, to, after, reach, bring, withdraw } = pickUp;
    const item: IWorkBeat = handledBeat(
      {
        name: "item",
        prop,
        hand: side,
        start: { type: "taken", grip, reach },
        stops: [],
        place: { target: to, seconds: bring, withdraw },
      },
      "reaching",
      "rollingOn",
    );
    return [
      { phases: [{ name: "start", length: after, fixed: true }], operations: [] },
      // The seconds of the hand lie within the walk, so no manner stretches them apart from it.
      { ...item, phases: item.phases.map((phase) => ({ ...phase, fixed: true })) },
      {
        phases: [{
          name: "rollingOn", fixed: true,
          length: { type: "split", of: walk, lead: after + reach + bring + withdraw, exact: true, take: "rest" },
        }],
        operations: [],
      },
    ];
  }
}
