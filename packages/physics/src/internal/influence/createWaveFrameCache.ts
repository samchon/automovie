import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";
import type {
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { prepareWaveFrame } from "./prepareWaveFrame";

/**
 * Create a request-scoped wave-frame cache keyed by `(statement, waves)` so one fluid
 * law shared across multiple rigid bodies and loose point matter prepares its sea and
 * surfaces its warnings strictly once per `prepareLoose` call.
 */
export function createWaveFrameCache(): {
  readonly read: (
    statement: number,
    waves: NonNullable<IAutoMovieStagingInfluenceFluid["waves"]>,
    gravity: IAutoMovieVector3,
    onWarnings?: (
      warnings: readonly IAutoMovieGeometryKernelError<AutoMoviePhysicsFluidWaves.RefusalKind>[],
    ) => void,
  ) => ReturnType<typeof prepareWaveFrame>;
} {
  type Entry = {
    readonly waves: NonNullable<IAutoMovieStagingInfluenceFluid["waves"]>;
    readonly wave: ReturnType<typeof prepareWaveFrame>;
  };
  const byStatement = new Map<number, Entry>();

  return {
    read(statement, waves, gravity, onWarnings) {
      const cached: Entry | undefined = byStatement.get(statement);
      if (cached !== undefined && cached.waves === waves) return cached.wave;
      const wave = prepareWaveFrame(waves, gravity, onWarnings);
      byStatement.set(statement, { waves, wave });
      return wave;
    },
  };
}
