import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ISettledCollisionInstances } from "./ISettledCollisionInstances";
import { STOCK_GET_MATRIX_AT } from "./STOCK_GET_MATRIX_AT";
import { collectCollisionParts } from "./collectCollisionParts";
import { readCollisionInstances } from "./readCollisionInstances";

/**
 * Shares rigid instance parts between readers of one settled stock placement.
 *
 * Replay each admitted part through the receiving reader's budget and leave
 * live surfaces and later placements to their normal readers.
 */
export function prepareSettledCollisionPartsReader(): typeof AutoMovieRenderInspectionGeometry.collectCollisionParts {
  // Receipts and readings live as long as this reader, which serves one
  // settled instant.
  const receipts: Map<THREE.InstancedMesh, ISettledCollisionInstances> =
    new Map();
  const readings: ICollisionGeometryReadings = {
    boxes: new Map(),
    rigid: new Map(),
  };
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
      return readCollisionInstances(mesh, identity, budget, add, readings);
    const allowance: number | undefined = budget.parts;
    const receipt: ISettledCollisionInstances | undefined = receipts.get(mesh);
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
      readings,
    );
    if (parts !== null)
      receipts.set(mesh, {
        identity,
        allowance,
        parts,
        truncated,
      });
    return truncated;
  };
  return (layer, budget) =>
    collectCollisionParts(layer, budget, readInstances, readings);
}
