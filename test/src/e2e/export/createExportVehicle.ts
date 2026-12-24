import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration, IAutoMovieModelProducts } from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import assert from "node:assert/strict";
import type * as THREE from "three";

import type { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import { deliverPlayed } from "../../internal/export/deliverPlayed";
import { playEntity } from "../../internal/export/playEntity";
import { playedClip } from "../../internal/export/playedClip";
import { playedFrames } from "../../internal/export/playedFrames";
import { playedNodes } from "../../internal/export/playedNodes";

/** Seconds at which the readers are asked. Each is a key, so no way of joining keys matters. */
const SECONDS: readonly number[] = [0, 0.5, 1];

/** Metres of any point between two keys. */
const BOUND: number = 1e-5;

/**
 * Drive any vehicle straight on, as far as its smallest wheel rolls in a
 * quarter turn.
 *
 * The wheels, their radii and the parts that turn come from the running gear and
 * the joints that the model publishes.
 */
export function createExportVehicle(
  compiler: AutoMovieCompiler,
  declaration: IAutoMovieModelDeclaration,
  recipient: string,
): IExportVehicle {
  const gear = compiler.model.product(declaration, { type: "runningGear" });
  if (!gear.success) assert.fail(JSON.stringify(gear.errors));
  const chassis: IAutoMovieModelProducts["runningGear"] = gear.value;
  assert.ok("wheels" in chassis, `${declaration.id} has no wheels.`);
  const { wheels } = chassis;
  const speed: number = Math.min(...wheels.map(({ radius }): number => radius)) * Math.PI / 2;
  const drive: playEntity.IPlayed = playEntity(compiler, declaration, AutoMovieMotionVehicle.drive({
    model: { type: "reference", target: declaration.type, id: declaration.id, location: declaration.location },
    trajectory: {
      start: { x: 0, z: 0, heading: 0 },
      // Twice the way shown, so the drive goes on beyond the clip.
      legs: [{ kind: "straight", length: 2 * speed }],
      cruise: speed, startSpeed: speed, endSpeed: speed,
    },
  }), SECONDS.at(-1)!);
  const played: playEntity.IPlayed = {
    ...drive,
    times: [...new Set([...drive.times, ...SECONDS])].sort((a: number, b: number): number => a - b),
  };
  const clip: modelExport.IMeasuredClip = playedClip(played, BOUND);
  return {
    name: declaration.id,
    seconds: SECONDS,
    parts: playedFrames(played.model),
    nodes: SECONDS.map((seconds: number): number[][] =>
      playedNodes(played, played.read(seconds)).slice(1).map((world: THREE.Matrix4): number[] => world.toArray())),
    wheels: wheels.map(({ spin, radius }): IExportVehicle.IWheel => {
      const parts: readonly string[] | undefined = played.built.affordances.find(({ id }): boolean => id === spin)?.parts;
      assert.ok(parts?.length, `${declaration.id}: ${spin} turns no part.`);
      return { radius, parts };
    }),
    deliver: (format: "glb" | "gltf"): ReturnType<IExportVehicle["deliver"]> =>
      deliverPlayed(played, clip, format, recipient),
  };
}

/** A driven vehicle, where its parts are, and its files. */
export interface IExportVehicle {
  readonly name: string;

  /** Seconds of `nodes`. */
  readonly seconds: readonly number[];

  /** Ids of the parts. */
  readonly parts: readonly string[];

  /** World matrix of each part at each second, column by column. */
  readonly nodes: readonly (readonly number[])[][];

  readonly wheels: readonly IExportVehicle.IWheel[];

  /** Write the files, with the node of each part in the order of `parts`. */
  deliver(format: "glb" | "gltf"): ReturnType<typeof deliverPlayed>;
}

export declare namespace IExportVehicle {
  export interface IWheel {
    /** Metres from its axle to the ground. */
    readonly radius: number;

    /** Ids of the parts that turn with it. */
    readonly parts: readonly string[];
  }
}
