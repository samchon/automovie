import type { deliverPlayed } from "../../internal/export/deliverPlayed";

/** A driven vehicle, where its parts are, and its files. */
export interface IExportVehicle {
  /** Id of the vehicle's declaration. */
  readonly name: string;

  /** Seconds of `nodes`. */
  readonly seconds: readonly number[];

  /** Ids of the parts. */
  readonly parts: readonly string[];

  /** World matrix of each part at each second, column by column. */
  readonly nodes: readonly (readonly number[])[][];

  /** The wheels, in the order of the model's joints. */
  readonly wheels: readonly IExportVehicle.IWheel[];

  /** Write the files, with the node of each part in the order of `parts`. */
  deliver(format: "glb" | "gltf"): ReturnType<typeof deliverPlayed>;
}

/** The parts of {@link IExportVehicle}. */
export declare namespace IExportVehicle {
  /** One wheel that rolls on the ground. */
  export interface IWheel {
    /** Metres from its axle to the ground. */
    readonly radius: number;

    /** Ids of the parts that turn with it. */
    readonly parts: readonly string[];
  }
}
