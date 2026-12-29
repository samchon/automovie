import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { compileActs } from "./compileActs";
import { readPlayed } from "./readPlayed";
import { stageWork } from "./stageWork";

/** What is drawn of a staging, and what is wrong with it. */
interface IDrawnActs {
  readonly played: Required<IPlayedActs>;

  /** What is not as it was declared. Empty for a staging without a fault. */
  readonly errors: Extract<ReturnType<typeof compileActs>, { readonly success: false }>["errors"];

  /** What is told beside, although nothing declared is missed. */
  readonly warnings: NonNullable<ReturnType<typeof compileActs>["warnings"]>;
}

/** Compile acts as {@link compileActs} does and read what is drawn, also when something is wrong with it. */
export function drawActs(props: Parameters<typeof compileActs>[0]): IDrawnActs {
  const compiled = compileActs(props);
  if (compiled.value === null) assert.fail(JSON.stringify(compiled));
  const { motion, report }: { readonly motion: IAutoMovieStagedMotion; readonly report: IPlayedActs["report"] } = compiled.value;
  // Only an invalid body selection can refuse preparation. We always ask for
  // the complete, checked motion, even when the caller only needs its clock.
  const played = readPlayed({
    motion, report,
    get reader() {
      const work = stageWork.current();
      work?.mark("prepare reader");
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      if (!player.success) assert.fail(JSON.stringify(player.errors));
      return work?.reader(player.value) ?? player.value;
    },
  });
  return { played, errors: compiled.success ? [] : compiled.errors, warnings: compiled.warnings ?? [] };
}
