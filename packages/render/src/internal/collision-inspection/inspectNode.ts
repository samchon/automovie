import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { Object3D } from "three";

import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { INativeField } from "./INativeField";
import { NATIVE_CHECK } from "./NATIVE_CHECK";
import { NATIVE_ISSUES } from "./NATIVE_ISSUES";
import { PLACED_FRAME_TOLERANCE } from "./PLACED_FRAME_TOLERANCE";
import { drawable } from "./drawable";

/**
 * Append the findings of one node's failed placement fields.
 */
export function inspectNode(
  scene: Object3D,
  object: Object3D,
  isCamera: boolean,
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
): void {
  const authority: "matrixWorld" | "matrix" | undefined =
    !object.matrixWorldAutoUpdate
      ? "matrixWorld"
      : !object.matrixAutoUpdate
        ? "matrix"
        : undefined;
  const fields: INativeField[] = [];
  if (authority !== undefined) {
    if (!drawable(object[authority], isCamera)) fields.push(authority);
  } else {
    if (
      Math.abs(object.quaternion.length() - 1) >
      PLACED_FRAME_TOLERANCE
    )
      fields.push("quaternion");
    const scale: IAutoMovieVector3 = object.scale;
    if (isCamera && (scale.x === 0 || scale.y === 0 || scale.z === 0))
      fields.push("scale");
  }
  // Valid local authority can still compose a corrupt displayed matrix through
  // an ancestor, so the drawn world matrix is checked on its own.
  if (
    fields.length === 0 &&
    authority !== "matrixWorld" &&
    !drawable(object.matrixWorld, isCamera)
  )
    fields.push("matrixWorld");
  if (fields.length === 0) return;
  const path: string = isCamera
    ? "camera"
    : readRenderInspectionEntityPath({ root: scene, object });
  const owner: string = isCamera
    ? path
    : readRenderInspectionPath({ root: scene, object });
  for (const field of fields)
    findings.push({
      check: NATIVE_CHECK,
      key: "scene",
      code: "invalid-native-transform",
      paths: [`${path}.${field}`],
      subjects: [{ path: owner, part: { name: field } }],
      category: "error",
      confidence: "confirmed",
      message: NATIVE_ISSUES[field],
      witness: {},
    });
}
