import type * as Archetypes from "@automovie/archetypes";
import type * as Compiler from "@automovie/compiler";
import type { IAutoMovieHumanInput, IAutoMovieModelDeclaration } from "@automovie/interface";
import type * as Kinematics from "@automovie/kinematics";
import type * as Motions from "@automovie/motions";

import type { sdkFrames } from "../../../fixtures/e2e-template-sdk/internal/sdkFrames.ts";
import type { sdkStage } from "../../../fixtures/e2e-template-sdk/internal/sdkStage.ts";
import type { sdkWalk } from "../../../fixtures/e2e-template-sdk/internal/sdkWalk.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { createCast } from "./createCast.ts";
import type { measureStaging } from "./measureStaging.ts";

/** Read what {@link createCast} declares its subjects with, and the compiler that prepares them. */
export function loadCast(read: IMotionWorkload.IRead): loadCast.ISource {
  const { sdkBody } = read<{ sdkBody(id: string): IAutoMovieHumanInput }>(
    "../../fixtures/e2e-template-sdk/internal/sdkBody.ts",
  );
  const { exportSedan } = read<{ exportSedan(): IAutoMovieModelDeclaration }>(
    "../../fixtures/e2e-template-sdk/internal/exportSedan.ts",
  );
  return {
    compiler: read<typeof Compiler>("@automovie/compiler"),
    kinematics: read<typeof Kinematics>("@automovie/kinematics"),
    archetypes: read<typeof Archetypes>("@automovie/archetypes"),
    motions: read<typeof Motions>("@automovie/motions"),
    ...read<{ sdkFrames: typeof sdkFrames }>("../../fixtures/e2e-template-sdk/internal/sdkFrames.ts"),
    ...read<{ sdkStage: typeof sdkStage }>("../../fixtures/e2e-template-sdk/internal/sdkStage.ts"),
    ...read<{ sdkWalk: typeof sdkWalk }>("../../fixtures/e2e-template-sdk/internal/sdkWalk.ts"),
    person: sdkBody("person"),
    car: (id: string): IAutoMovieModelDeclaration => ({ ...exportSedan(), id }),
  };
}

/** The result of {@link loadCast}. */
export declare namespace loadCast {
  /** Everything a cast is declared and prepared with. */
  export interface ISource extends createCast.IModules, measureStaging.ISource {}
}
