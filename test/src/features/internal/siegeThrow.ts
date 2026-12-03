import {
  AutoMovieArchetypeSiegeEngine,
  type AutoMovieArchetype,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionProfile,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";

/**
 * A siege engine's throw from a pin pulled at a second, as a scene plays it:
 * the arm's swing track played by the prop law over the engine's own entity,
 * the second it publishes `launch:arm`, and the stone's launch from the pouch
 * at the arm's rate then.
 */
export namespace siegeThrow {
  /** A played throw. */
  export interface IThrow {
    /** The arm's played swing. */
    plan: IAutoMovieMotionEntityPlan<string>;

    /** The arm's travel at a film second, degrees. */
    arm(seconds: number): number;

    /** The film second the stone leaves. */
    second: number;

    /** The stone's launch from the pouch. */
    launch: AutoMovieArchetypeSiegeEngine.ILaunch;
  }

  /**
   * Play a throw, failing the case on a refusal.
   *
   * @param engine The siege engine.
   * @param start The film second the pin is pulled.
   * @returns The played throw.
   */
  export function play(
    engine: AutoMovieArchetype<
      AutoMovieArchetypeSiegeEngine.Affordance,
      AutoMovieArchetypeSiegeEngine.Dimension
    >,
    start: number,
  ): IThrow {
    const track: IAutoMovieMotionProp.ITrack<AutoMovieArchetypeSiegeEngine.Affordance> =
      AutoMovieArchetypeSiegeEngine.swing(engine, start);
    const result:
      | IAutoMovieMotionProp.ISuccess<string>
      | IAutoMovieMotionProp.IFailure = AutoMovieMotionProp.articulate<string>({
        entity: AutoMovieEngineEntity.fromModel(engine),
        placement: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        tracks: [track],
      });
    if (!result.success) throw new Error(result.reason);
    const plan: IAutoMovieMotionEntityPlan<string> = result.plan;
    const released: IAutoMovieMotionEntityPlan.IInstant | undefined =
      plan.instants.find(
        (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
          instant.name === "launch:arm",
      );
    if (released === undefined)
      throw new Error("the swing never reaches its release");
    const rate: number = AutoMovieEngineMotionProfile.prepare(track.profile).at(
      released.time,
    ).rate;
    return {
      plan,
      arm: (seconds: number): number => plan.pose(seconds).travels.arm ?? 0,
      second: released.time,
      launch: AutoMovieArchetypeSiegeEngine.launch(engine, rate),
    };
  }
}
