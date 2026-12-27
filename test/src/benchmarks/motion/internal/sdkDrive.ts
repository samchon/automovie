import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionContact } from "@automovie/motions";

import { sdkFrames } from "./sdkFrames";

/**
 * Every wheel of a vehicle rolls on the floor from the moment `start` to the end of the staging.
 * `sdkCruise` leads its body.
 *
 * Its wheels are the joints of the model that state a rolling radius.
 *
 * @param body Id of the body. The act of a wheel is `<body> <wheel> rolls`.
 * @throws An error for a model without wheels.
 */
export function sdkDrive(
  compiler: AutoMovieCompiler,
  model: IAutoMovieModelDeclaration,
  body: string,
): sdkDrive.IDrive {
  const joints = compiler.model.product(model, { type: "affordances" });
  if (!joints.success) throw new Error(JSON.stringify(joints.errors));
  const wheels: sdkDrive.IWheel[] = joints.value.flatMap(
    ({ id, rollingRadius: radius }) =>
      radius === undefined ? [] : [{ spin: id, radius }],
  );
  if (wheels.length === 0) throw new Error(`${model.id} has no wheels.`);
  return {
    wheels,
    rolls: wheels.map(({ spin }) =>
      AutoMovieMotionContact.roll({
        id: `${body} ${spin} rolls`,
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

  /** One wheel. */
  export interface IWheel {
    /** The joint that it turns on. */
    readonly spin: string;

    /** Metres from its axle to the ground. */
    readonly radius: number;
  }
}
