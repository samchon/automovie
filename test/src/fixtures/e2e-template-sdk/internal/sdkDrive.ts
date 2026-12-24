import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelProducts,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionContact } from "@automovie/motions";

import { sdkFrames } from "./sdkFrames";

/**
 * Every wheel of a vehicle rolls on the floor from the moment `start` to the end of the staging.
 * `sdkCruise` leads its body.
 *
 * The wheels are those of the running gear that the model publishes.
 *
 * @param body Id of the body. The act of a wheel is `<body> <wheel> rolls`.
 * @throws An error for a model without wheels.
 */
export function sdkDrive(
  compiler: AutoMovieCompiler,
  model: IAutoMovieModelDeclaration,
  body: string,
  location: IAutoMovieCompilerLocation,
): sdkDrive.IDrive {
  const gear = compiler.model.product(model, { type: "runningGear" });
  if (!gear.success) throw new Error(JSON.stringify(gear.errors));
  if (gear.value === null || !("wheels" in
    gear.value))
    throw new Error(`${model.id} has no wheels.`);
  const { wheels } = gear.value;
  return {
    wheels,
    rolls: wheels.map(({ spin }) =>
      AutoMovieMotionContact.roll({
        id: `${body} ${spin} rolls`,
        location,
        from: sdkFrames.moment("start"),
        a: sdkFrames.on("floor", "top"),
        b: sdkFrames.on(body, `${spin}#tread`),
        way: null,
        lasts: null,
      }),
    ),
  };
}
/** What a drive is told. */
export declare namespace sdkDrive {
  /** The wheels and what they do. */
  export interface IDrive {
    readonly wheels: readonly IWheel[];
    readonly rolls: readonly IAutoMovieStagingGroup[];
  }
}

type IWheel = Extract<NonNullable<IAutoMovieModelProducts["runningGear"]>, { readonly wheels: unknown }>["wheels"][number];
