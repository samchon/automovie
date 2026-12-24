import type {
  IAutoMovieExportFile,
  IAutoMovieModel,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import type { IPlayedModel } from "../../internal/export/IPlayedModel";
import { exportProbes } from "../../internal/export/exportProbes";
import { performanceTimes } from "../../internal/export/performanceTimes";
import { playedClip } from "../../internal/export/playedClip";

/** Half a millimetre between any point of the delivered prop and its source. */
const BOUND: number = 0.0005;

/**
 * Measure handle geometry and prop rotation through each change of custody.
 * Motion tests separately verify hand contact and opposition on the source.
 */
export async function checkPropPlayback(
  model: IAutoMovieModel,
  performance: IAutoMoviePerformanceReader,
  sites: readonly { id: string; part: string }[],
  format: "glb" | "gltf",
  recipient: string,
  receive: (
    files: readonly IAutoMovieExportFile[],
    keys: number[],
    probes: number[],
    pointers: string[][],
  ) => Promise<number[][][]>,
): Promise<void> {
  const frame = (filmSecond: number): IAutoMovieRigidTransform => {
    const result = performance.prop(model.id, { filmSecond });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  const duration: number = performance.interval.end;
  const times: number[] = performanceTimes(performance);
  const clip: modelExport.IMeasuredClip = playedClip({
    model, duration, times,
    // The pose is continuous across custody changes, including opposite quaternion signs.
    read(seconds: number): IPlayedModel.IFrame {
      const { position, rotation } = frame(seconds);
      return { root: { translation: position, rotation } };
    },
  }, BOUND);
  const { files, report } = await deliverExport(modelExport({ model, clip, format, recipient }));
  const pointers = sites.map(({ part }) => {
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
  const actor: string = performance.actions[0]!.performer;
  const probes: number[] = exportProbes(times);
  const readers = await receive(files, times, probes, pointers);
  assert.ok(readers.length);
  for (const rows of readers) {
    assert.equal(rows.length, probes.length);
    assert.deepEqual(rows[0], rows.at(-1));
  }
  for (const [i, t] of probes.entries()) {
    const { x, y, z, w } = frame(t).rotation;
    const rotation = new THREE.Quaternion(x, y, z, w).normalize();
    for (const rows of readers) {
      const turn = new THREE.Quaternion().fromArray(rows[i]!).normalize();
      assert.ok(turn.angleTo(rotation) <= 0.0005, String(t));
    }
    for (const [index, site] of sites.entries()) {
      const expected = performance.aim(actor, {
        kind: "prop", subject: model.id, point: site.id,
      }, { filmSecond: t });
      if (!expected.success) assert.fail(JSON.stringify(expected.errors));
      const { x, y, z } = expected.value.point;
      const handle = new THREE.Vector3(x, y, z);
      for (const rows of readers) {
        const measured = new THREE.Vector3().fromArray(rows[i]!, 4 + index * 3);
        const error = measured.distanceTo(handle);
        assert.ok(error <= BOUND, JSON.stringify({ t, error }));
      }
    }
  }
}
