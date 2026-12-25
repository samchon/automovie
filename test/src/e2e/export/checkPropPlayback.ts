import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieExportFile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieRenderExport } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { exportProbes } from "../../internal/export/exportProbes";
import { EXPORT_BOUND } from "./EXPORT_BOUND";
import type { createExportProp } from "./createExportProp";

/**
 * Measure the handles of a prop and the turn of its parts through each change of its holder.
 * The scenarios verify the hands at the prop on the source.
 */
export async function checkPropPlayback(
  { played, place, handles }: createExportProp.IExportProp,
  format: "glb" | "gltf",
  recipient: string,
  receive: (
    files: readonly IAutoMovieExportFile[],
    keys: number[],
    probes: number[],
    pointers: string[][],
    tracks: number,
  ) => Promise<number[][][]>,
): Promise<void> {
  const { model, times } = played;
  const { files, report } = await deliverExport(
    AutoMovieRenderExport.performance({
      ...played.performance, format, recipient,
      request: { surfaceTolerance: EXPORT_BOUND },
    }),
  );
  const pointers = handles.map(({ part }) => {
    const partIds = new Set(
      model.parts
        .filter((entry) => entry.id === part || entry.name === part)
        .map((entry) => entry.id),
    );
    assert.ok(partIds.size > 0);
    const group = report.outcomes
      .filter(({ feature, source }) =>
        feature === "geometry" && source.at(-2) === "part" && partIds.has(source.at(-1)!),
      )
      .map(({ destination }) => destination?.pointer)
      .filter((pointer): pointer is string => pointer !== undefined);
    assert.equal(group.length, partIds.size);
    return group;
  });
  const probes: number[] = exportProbes(times);
  const readers = await receive(files, [...times], probes, pointers, played.tracks);
  assert.ok(readers.length);
  const rests: readonly THREE.Quaternion[] = handles.map(({ part }) => {
    const rest = model.parts.find(({ id, name }) => id === part || name === part)?.transform?.rotation;
    return rest ? new THREE.Quaternion(rest.x, rest.y, rest.z, rest.w).normalize() : new THREE.Quaternion();
  });
  for (const rows of readers) {
    assert.equal(rows.length, probes.length);
    assert.deepEqual(rows[0], rows.at(-1));
  }
  for (const [i, t] of probes.entries()) {
    const placed: IAutoMovieRigidTransform = place(t);
    const { x, y, z, w } = placed.rotation;
    const rotation = new THREE.Quaternion(x, y, z, w).normalize();
    const compose = AutoMovieGeometryRigidTransform.prepareCompose(placed);
    for (const [index, { at }] of handles.entries()) {
      const { position } = compose({
        position: at,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
      const handle = new THREE.Vector3(position.x, position.y, position.z);
      for (const rows of readers) {
        const turn = new THREE.Quaternion().fromArray(rows[i]!, 7 * index).normalize();
        // A turn by so many radians moves a point one metre away by so many metres.
        assert.ok(turn.angleTo(rotation.clone().multiply(rests[index]!)) <= EXPORT_BOUND, String(t));
        const measured = new THREE.Vector3().fromArray(rows[i]!, 7 * index + 4);
        const error = measured.distanceTo(handle);
        assert.ok(error <= EXPORT_BOUND, JSON.stringify({ t, error }));
      }
    }
  }
}
