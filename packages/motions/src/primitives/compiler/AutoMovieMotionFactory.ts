import type {
  IAutoMovieMotionDefinition,
  IAutoMovieMotionLaw,
  IAutoMovieMotionOutput,
  IAutoMovieMotionParameter,
} from "@automovie/interface";

import { createMotionScope } from "../../internal/motion-factory/createMotionScope";

declare const slotScope: unique symbol;

/** Build a motion definition using references to earlier solves. */
export namespace AutoMovieMotionFactory {
  /** Map each local name to its binding category. */
  export type IParameters = Readonly<Record<string, IAutoMovieMotionParameter["type"]>>;
  /** The scope name is checked statically. The issuing scope checks object identity. */
  export interface ISlot<
    Kind extends IAutoMovieMotionLaw["type"],
    Scope extends string = string,
  > extends IProducer<Kind> {
    readonly [slotScope]: Scope;
  }

  /** Parameter names that can supply this input. */
  export type Name<P extends IParameters, Kind extends IAutoMovieMotionParameter["type"]> = {
    [K in keyof P]: P[K] extends Kind ? K : never;
  }[keyof P] & string;

  /** Preserve the law's shape and replace local ordinals with references. */
  export type ILaw<
    P extends IParameters,
    Scope extends string = string,
    L extends IAutoMovieMotionLaw = IAutoMovieMotionLaw,
  > =
    L extends IAutoMovieMotionLaw ? {
      [K in keyof L]: `${L["type"]}.${K & string}` extends infer Key extends keyof IOperands<P, Scope>
        ? IOperands<P, Scope>[Key]
        : L[K];
    } : never;

  /** Commands in one local declaration order. */
  export interface IScope<
    P extends IParameters,
    Scope extends string = string,
  > {
    /**
     * Read each declared operand once and append a solve without running it.
     * Extra metadata stays on the caller's object and is never read.
     * A wrong local operand kind remains available for compiler diagnostics.
     *
     * @throws TypeError for an unknown law or a foreign or copied reference.
     */
    solve<Kind extends IAutoMovieMotionLaw["type"]>(
      source: string,
      law: ILaw<P, Scope> & IProducer<Kind>,
    ): ISlot<Kind, Scope>;

    /**
     * Create a fresh frozen definition with results in argument order.
     * Reuse that definition object to share its structure across calls.
     *
     * For gait timing, select a footfall or movement projection.
     * @throws TypeError for a foreign or copied reference.
     */
    define(
      ...outputs: ISlot<(IAutoMovieMotionLaw["type"] & IAutoMovieMotionOutput["type"]) | "pickUp", Scope>[]
    ): IAutoMovieMotionDefinition;
  }

  /**
   * Start a local scope with its own result references.
   *
   * Supply an ordinary record of enumerable string keys. The factory reads
   * each parameter at creation and each law at append time, invoking getters.
   * The raw compiler accepts data declarations without accessors. Pass the resulting
   * definition to AutoMovieMotionCompiler.compile for structural findings.
   */
  export function scope<const P extends IParameters, const Scope extends string>(
    name: Scope,
    parameters: P,
  ): IScope<P, Scope> {
    return createMotionScope(name, parameters);
  }

  /** Require a decision for each field, including future numeric literals. */
  type OperandKey<L extends IAutoMovieMotionLaw = IAutoMovieMotionLaw> =
    L extends IAutoMovieMotionLaw ? `${L["type"]}.${Exclude<keyof L, "type"> & string}` : never;

  type Operands<T extends Record<OperandKey, unknown>> = T;

  interface IProducer<Kind extends IAutoMovieMotionLaw["type"]> {
    /** The producing law determines which operations can use the result. */
    readonly type: Kind;
  }

  /** A field such as timing can name an input in one law and a producer in another. */
  type IOperands<P extends IParameters, Scope extends string> = Operands<{
    readonly "pickUpLift.action": Name<P, "pickUp">;
    readonly "pickUp.lift": ISlot<"pickUpLift", Scope>;
    readonly "ackermannDrive.vehicle": Name<P, "ackermannVehicle">;
    readonly "ackermannDrive.course": Name<P, "vehicleCourse">;
    readonly "flightLaunch.launch": Name<P, "flightLaunch">;
    readonly "flightImpact.flight": ISlot<"flightLaunch", Scope>;
    readonly "flightImpact.plane": Name<P, "flightPlane">;
    readonly "flightContinuation.impact": ISlot<"flightImpact", Scope>;
    readonly "flightContinuation.bounce": Name<P, "flightBounce">;
    readonly "leggedTiming.timing": Name<P, "leggedTiming">;
    readonly "leggedFootfalls.timing": ISlot<"leggedTiming", Scope>;
    readonly "leggedMove.timing": ISlot<"leggedTiming", Scope>;
    readonly "leggedMove.support": Name<P, "leggedSupport">;
    readonly "animalDraft.movement": ISlot<"leggedMove", Scope>;
    readonly "animalDraft.cart": Name<P, "draftCart">;
    readonly "movement.movement": Name<P, "movement">;
  }>;
}
