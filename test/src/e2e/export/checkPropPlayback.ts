import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieExportFile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import type { IPlayedModel } from "../../internal/export/IPlayedModel";
import { exportProbes } from "../../internal/export/exportProbes";
import { playedClip } from "../../internal/export/playedClip";
import { stagedTimes } from "../../internal/export/stagedTimes";
import type { createExportProp } from "./createExportProp";

/**
 * Measure handle geometry and prop rotation through each change of its holder.
 * The scenarios verify the hands at the prop on the source.
 */
export async function checkPropPlayback(
  { model, played, handles }: createExportProp.IExportProp,
  format: "glb" | "gltf",
  recipient: string,
  receive: (
    files: readonly IAutoMovieExportFile[],
    keys: number[],
    probes: number[],
    pointers: string[][],
  ) => Promise<number[][][]>,
): Promise<void> {
  const frame = (second: number): IAutoMovieRigidTransform => played.place(
    model.id,
    null,
    second,
  );
  const duration: number = played.motion.interval.end;
  const times: number[] = stagedTimes(played.motion, duration);
  const clip: modelExport.IMeasuredClip = playedClip({
    model, duration, times,
    // The pose is continuous when the holder changes, including opposite quaternion signs.
    read(seconds: number): IPlayedModel.IFrame {
      const { position, rotation } = frame(seconds);
      return { root: { translation: position, rotation } };
    },
  }, BOUND);
  const { files, report } = await deliverExport(
    modelExport({ model, clip, format, recipient }),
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
        feature === "geometry" && source[3] !== undefined && partIds.has(source[3]),
      )
      .map(({ destination }) => destination?.pointer)
      .filter((pointer): pointer is string => pointer !== undefined);
    assert.equal(group.length, partIds.size);
    return group;
  });
  const probes: number[] = exportProbes(times);
  const readers = await receive(files, times, probes, pointers);
  assert.ok(readers.length);
  for (const rows of readers) {
    assert.equal(rows.length, probes.length);
    assert.deepEqual(rows[0], rows.at(-1));
  }
  for (const [i, t] of probes.entries()) {
    const placed: IAutoMovieRigidTransform = frame(t);
    const { x, y, z, w } = placed.rotation;
    const rotation = new THREE.Quaternion(x, y, z, w).normalize();
    for (const rows of readers) {
      const turn = new THREE.Quaternion().fromArray(rows[i]!).normalize();
      assert.ok(turn.angleTo(rotation) <= 0.0005, String(t));
    }
    const compose = AutoMovieGeometryRigidTransform.prepareCompose(placed);
    for (const [index, { at }] of handles.entries()) {
      const { position } = compose({
        position: at,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
      const handle = new THREE.Vector3(position.x, position.y, position.z);
      for (const rows of readers) {
        const measured = new THREE.Vector3().fromArray(rows[i]!, 4 + index * 3);
        const error = measured.distanceTo(handle);
        assert.ok(error <= BOUND, JSON.stringify({ t, error }));
      }
    }
  }
}

/** Half a millimetre between any point of the delivered prop and its source. */
const BOUND: number = 0.0005;
