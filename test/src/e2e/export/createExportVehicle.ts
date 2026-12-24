import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import type * as THREE from "three";

import type { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import { sdkCruise } from "../../fixtures/e2e-template-sdk/internal/sdkCruise";
import { sdkDrive } from "../../fixtures/e2e-template-sdk/internal/sdkDrive";
import { sdkFrames } from "../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import { sdkStage } from "../../fixtures/e2e-template-sdk/internal/sdkStage";
import { deliverPlayed } from "../../internal/export/deliverPlayed";
import { drawnModel } from "../../internal/export/drawnModel";
import { playStaged } from "../../internal/export/playStaged";
import { playedFrames } from "../../internal/export/playedFrames";
import { playedNodes } from "../../internal/export/playedNodes";
import type { IExportVehicle } from "./IExportVehicle";

/** Seconds at which the readers are asked. Each is a key, so no way of joining keys matters. */
const SECONDS: readonly number[] = [0, 0.5, 1];

/** Metres of any point between two keys. */
const BOUND: number = 1e-5;

/** Below what the readers are compared at, so that the staging adds nothing to it. */
const TOLERANCE = { distance: 1e-6, angle: 1e-4, time: 0.001 } as const;

/**
 * Drive any vehicle straight on, as far as its smallest wheel rolls in a
 * quarter turn.
 *
 * The wheels, their radii and the parts that turn come from the running gear and
 * the driven parts that the model publishes.
 */
export function createExportVehicle(
  compiler: AutoMovieCompiler,
  declaration: IAutoMovieModelDeclaration,
  recipient: string,
): IExportVehicle {
  const { id, location } = declaration;
  const { wheels, rolls }: sdkDrive.IDrive = sdkDrive(
    compiler,
    declaration,
    id,
    location,
  );
  const driven = compiler.model.product(declaration, { type: "drivenParts" });
  if (!driven.success) assert.fail(JSON.stringify(driven.errors));
  const seconds: number = SECONDS.at(-1)!;
  const speed: number = Math.min(...wheels.map(({ radius }): number => radius)) * Math.PI /
    2;
  const played: playStaged.IPlayed = playStaged({
    ...drawnModel(compiler, declaration), body: id, times: SECONDS,
    played: sdkPlay(`${id} drives`, compiler, sdkCruise({
      ...sdkStage(compiler, {
        id: "export-vehicle", location, end: sdkFrames.moment("start", seconds),
        things: [{ model: declaration, at: { x: 0, y: 0, z: 0 } }], statements: rolls,
      }),
      tolerance: TOLERANCE,
    }, [{ body: id, speed, seconds }])),
  });
  const clip: modelExport.IMeasuredClip = played.clip(BOUND);
  return {
    name: id,
    seconds: SECONDS,
    parts: playedFrames(played.model),
    nodes: SECONDS.map((second: number): number[][] =>
      playedNodes(played, played.read(second)).slice(1).map(
        (world: THREE.Matrix4): number[] => world.toArray(),
      ),
    ),
    wheels: wheels.map(({ spin, radius }): IExportVehicle.IWheel => {
      const parts: readonly string[] | undefined = driven.value[spin];
      assert.ok(parts?.length, `${id}: ${spin} turns no part.`);
      return { radius, parts };
    }),
    deliver: (format: "glb" | "gltf"): ReturnType<IExportVehicle["deliver"]> =>
      deliverPlayed(played, clip, format, recipient),
  };
}
