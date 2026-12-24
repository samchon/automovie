import type * as Archetypes from "@automovie/archetypes";
import type * as Compiler from "@automovie/compiler";
import type { IAutoMovieHumanInput, IAutoMovieModelDeclaration } from "@automovie/interface";
import type * as Motions from "@automovie/motions";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { createCast } from "./createCast.ts";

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
    archetypes: read<typeof Archetypes>("@automovie/archetypes"),
    motions: read<typeof Motions>("@automovie/motions"),
    person: sdkBody("person"),
    car: (id: string): IAutoMovieModelDeclaration => ({ ...exportSedan(), id }),
  };
}

/** The result of {@link loadCast}. */
export declare namespace loadCast {
  /** Everything a cast is declared and prepared with. */
  export interface ISource extends createCast.IModules {
    /** The compiler of the version under test. */
    readonly compiler: typeof Compiler;
  }
}
