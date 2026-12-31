import type * as Archetypes from "@automovie/archetypes";
import type * as Compiler from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMoviePartModel,
} from "@automovie/interface";
import type * as Kinematics from "@automovie/kinematics";
import type * as Motions from "@automovie/motions";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { createCast } from "./createCast.ts";
import type { measureStaging } from "./measureStaging.ts";
import type { sdkCruise } from "./sdkCruise.ts";
import type { sdkDrive } from "./sdkDrive.ts";
import type { sdkFrames } from "./sdkFrames.ts";
import type { sdkStage } from "./sdkStage.ts";
import type { sdkTrot } from "./sdkTrot.ts";
import type { sdkWalk } from "./sdkWalk.ts";

/** Read what {@link createCast} declares its subjects with, and the compiler that prepares them. */
export function loadCast(read: IMotionWorkload.IRead): loadCast.ISource {
  const { sdkBody } = read<{ sdkBody(id: string): IAutoMovieHumanInput }>(
    "./internal/sdkBody.ts",
  );
  const { exportSedan } = read<{ exportSedan(): IAutoMovieModelDeclaration | IAutoMoviePartModel }>(
    "./internal/exportSedan.ts",
  );
  return {
    compiler: read<typeof Compiler>("@automovie/compiler"),
    kinematics: read<typeof Kinematics>("@automovie/kinematics"),
    archetypes: read<typeof Archetypes>("@automovie/archetypes"),
    motions: read<typeof Motions>("@automovie/motions"),
    ...read<{ sdkCruise: typeof sdkCruise }>("./internal/sdkCruise.ts"),
    ...read<{ sdkDrive: typeof sdkDrive }>("./internal/sdkDrive.ts"),
    ...read<{ sdkFrames: typeof sdkFrames }>("./internal/sdkFrames.ts"),
    ...read<{ sdkStage: typeof sdkStage }>("./internal/sdkStage.ts"),
    ...read<{ sdkTrot: typeof sdkTrot }>("./internal/sdkTrot.ts"),
    ...read<{ sdkWalk: typeof sdkWalk }>("./internal/sdkWalk.ts"),
    person: sdkBody("person"),
    car: (id: string): IAutoMovieModelDeclaration | IAutoMoviePartModel => ({ ...exportSedan(), id }),
  };
}

/** The result of {@link loadCast}. */
export declare namespace loadCast {
  /** Everything a cast is declared and prepared with. */
  export interface ISource extends createCast.IModules, measureStaging.ISource {
    /** The movements that a workload states by itself. */
    readonly motions: typeof Motions;
  }
}
