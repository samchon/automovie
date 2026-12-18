import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHoldHandles,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CARRIED_HANDS } from "../../internal/carrier/CARRIED_HANDS";
import { approachCarrier } from "../../internal/carrier/approachCarrier";
import { crossDock } from "../../internal/carrier/crossDock";
import { handleGrip } from "../../internal/carrier/handleGrip";
import { pushCarrier } from "../../internal/carrier/pushCarrier";
import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";

/** Actions for a performer working with or crossing between carriers. */
export namespace AutoMovieMotionHumanCarrier {
  /** A cart at rest with two distinct handle affordances. */
  export interface IApproachCart {
    /** The cart's subject id. */
    cart: string;
    /** The left hand's handle, `leftHandle` when absent. */
    left?: string;
    /** The right hand's handle, `rightHandle` when absent. */
    right?: string;
  }

  /**
   * Walk to a stationary cart and close both hands on its handles.
   *
   * The walk stops where the performer reaches both handles. The hands leave at
   * `reachHandles` and close at the decisive `handlesOn`.
   *
   * @param context The standing performer, cart and its handle sites.
   * @returns The walk, paired grasp and settled `handlesOn` event.
   * @mechanics delegated
   */
  export function approachCart(
    context: IAutoMovieMotionHumanActionContext<IApproachCart>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return approachCarrier(context);
  }

  /**
   * Take a carrier's handles over a walk and keep them through the hold.
   *
   * The walk underneath owns the steps and the trunk. The hands close at
   * `handlesOn`, open at `handlesOff` and are back on the walk's arm swing at the
   * end.
   *
   * @param context The carrier, named handles and hold.
   * @returns The prepared bilateral reach and grip windows.
   * @mechanics delegated
   */
  export function holdHandles(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHoldHandles>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      on,
      left = "leftHandle",
      right = "rightHandle",
      duration,
      transition,
    }: IAutoMovieMotionHumanHoldHandles = context.params;
    const times = { time: "held", release: "letGo", back: "end" };
    return CARRIED_HANDS(context, {
      timing: {
        phases: [
          { name: "reach", length: transition, fixed: true },
          { name: "held", length: AutoMovieMotionCompiler.measure({ kind: "plateau", duration, transition }), still: true },
          { name: "letGo", length: transition, fixed: true },
        ],
        names: { held: "handlesOn", letGo: "handlesOff" },
      },
      groups: [
        [
          handleGrip(on, left, "left", times),
          handleGrip(on, right, "right", times),
        ],
      ],
    });
  }

  /**
   * Take two short steps between named, level carrier surfaces.
   *
   * Both feet enter planted on `from`. The lead sole lands on `to` while
   * the trailing sole still bears on `from`. The trailing landing is decisive.
   * Both soles and the root then hold their marks in the destination frame.
   * Cuts to standing or walking open at the decisive `trailContact`.
   *
   * @param context The entered stance, named rectangular surfaces and film offset.
   * @returns The prepared transfer and contact cues.
   * @mechanics delegated
   */
  export function supportTransfer(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return crossDock(context);
  }

  /** One level leg with the carrier already in its travelling attitude. */
  export interface IParams extends IAutoMovieMotionHumanCustody.IMeasurePush {
    /** The walker's destination on the floor, in world metres. */
    to: IAutoMovieVector3;

    /** The carrier's world pose at the stop, with its wheels on the floor. */
    arrival: IAutoMovieRigidTransform;

    /** Seconds at rest on the handles after stopping. Zero when absent. */
    settle?: number;

    /** Keep the first hand's grip past the act. Release at the end when absent. */
    retain?: boolean;
  }

  /** The carrier, handles and paired destinations of a forward push. */
  export type IPushCart = Omit<IParams, "direction" | "to"> & IPushCartDestination;

  /**
   * Push a cart or trolley ahead and stop on its handles.
   *
   * @param context The loaded cart, handles and forward travel marks.
   * @returns The pushing row of {@link push}, with its authored exit.
   * @mechanics delegated
   */
  export function pushCart(
    context: IAutoMovieMotionHumanActionContext<IPushCart>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const { to, ...params }: IPushCart = context.params;
    return pushCarrier(
      { ...context, params: { ...params, direction: "push" } },
      to === undefined
        ? {
            type: "kept",
            of: { type: "root" },
            from: { type: "root", entity: params.carrier },
            to: { type: "world", transform: params.arrival },
          }
        : floorMark(to),
    );
  }

  /**
   * Walk a loaded carrier along one level leg and stop.
   *
   * Enter on both feet with the hands at the handles and the carrier in its
   * rolling attitude. Use one hand for a suitcase's extended pull bar
   * or a stroller's single handle. Give distinct sites for a cart, wheelchair,
   * bed or raised wheelbarrow steered with both hands. Include cargo or the
   * passenger's mass in weight-based resistance. Bind a visible passenger to
   * the carrier separately.
   *
   * For a push, place the floor mark ahead on the entry heading. For a pull,
   * place it behind the walker, who keeps facing the carrier. Give the
   * walker's floor mark and the
   * carrier's arrival pose together, keeping the handles in reach. The
   * carrier starts in its scene pose and follows the world-space keys
   * supplied to `Custody.push`. Wheel articulation, a wheelbarrow's initial
   * lift and forward towing of a trailing suitcase require separate motion.
   *
   * `roll` starts the walk and the handle windows. The closing footfall
   * sets the decisive `stop`. The grip continues through the authored
   * `settle` time. `release` at the end permits a cut to stand or walk.
   * With `retain` the release is omitted and a cut to stand keeps the grip.
   * The measured resistance sets the walking pace and the trunk effort.
   *
   * @param context The standing occurrence, loaded carrier and paired marks.
   * @returns The prepared walk, carrier path, grip windows and cuts.
   * @see https://doi.org/10.1007/BF00242278
   * @see https://doi.org/10.1080/00140130600665869
   * @mechanics delegated
   */
  export function push(
    context: IAutoMovieMotionHumanActionContext<IParams>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return pushCarrier(context, floorMark(context.params.to));
  }

  /** State a floor point as the place the walk ends. */
  function floorMark(
    position: IAutoMovieVector3,
  ): IAutoMovieMotionFrameTargetWorld {
    return {
      type: "world",
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }

  /** The optional floor destination of a cart push. */
  interface IPushCartDestination {
    /** Optional floor mark. Without it, preserve the entered offset from the cart. */
    to?: IAutoMovieVector3;
  }
}
