import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { collectCollisionParts } from "./collectCollisionParts";
import { readCollisionInstances } from "./readCollisionInstances";

/**
 * Shares rigid instance parts between readers of one settled stock placement.
 *
 * Replay each admitted part through the receiving reader's budget and leave
 * live surfaces and later placements to their normal readers.
 */
export function prepareSettledCollisionPartsReader(): typeof AutoMovieRenderInspectionGeometry.collectCollisionParts {
  let receipts:
    | WeakMap<THREE.InstancedMesh, ISettledCollisionInstances>
    | undefined;
  const readInstances: typeof readCollisionInstances = (
    mesh,
    identity,
    budget,
    add,
  ): boolean => {
    if (
      mesh.constructor !== THREE.InstancedMesh ||
      Object.getOwnPropertyDescriptor(mesh, "getMatrixAt") !== undefined ||
      mesh.getMatrixAt !== STOCK_GET_MATRIX_AT ||
      mesh.userData.automovieFormationCycle !== undefined
    )
      return readCollisionInstances(mesh, identity, budget, add);
    const allowance: number | undefined = budget.parts;
    const receipt: ISettledCollisionInstances | undefined = receipts?.get(mesh);
    if (receipt?.identity === identity && receipt.allowance === allowance) {
      for (const part of receipt.parts) add(part);
      return receipt.truncated;
    }
    let parts: IAutoMovieSceneCollision.IPart[] | null = [];
    const truncated: boolean = readCollisionInstances(
      mesh,
      identity,
      budget,
      (part, surface, reason): void => {
        if (
          part.geometry?.kind === "shape" &&
          part.geometry.basis === "displayed" &&
          surface === undefined &&
          reason === undefined
        )
          parts?.push(part);
        else parts = null;
        add(part, surface, reason);
      },
    );
    if (parts !== null)
      (receipts ??= new WeakMap()).set(mesh, {
        identity,
        allowance,
        parts,
        truncated,
      });
    return truncated;
  };
  return (layer, budget) => collectCollisionParts(layer, budget, readInstances);
}

const STOCK_GET_MATRIX_AT: THREE.InstancedMesh["getMatrixAt"] =
  THREE.InstancedMesh.prototype.getMatrixAt;

interface ISettledCollisionInstances {
  readonly identity: string;
  readonly allowance: number | undefined;
  readonly parts: readonly IAutoMovieSceneCollision.IPart[];
  readonly truncated: boolean;
}
