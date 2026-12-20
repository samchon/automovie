import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieExport,
  AutoMovieIngestExternalModel,
} from "@automovie/exchange";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportOutcome,
  IAutoMovieExportPrepared,
  IAutoMovieExportSource,
  IAutoMovieExternalModelInspection,
  IAutoMovieCompilerFinding,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Deliver an asymmetric box through the installed SDK. Decode the binary
 * positions independently of the exporter's layout and accessor bounds.
 */
export async function test_sdk_export_static(): Promise<void> {
  const width: number = 0.1;
  const height: number = 0.25;
  const depth: number = 0.5;
  const asset: Omit<IAutoMovieModel, "id"> = {
    name: null,
    origin: "generated",
    skeleton: null,
    body: null,
    asset: null,
    materials: [],
    parts: [
      {
        id: "solid",
        name: null,
        material: null,
        attachedBone: null,
        transform: null,
        geometry: {
          type: "primitive",
          shape: { type: "box", width, height, depth },
        },
      },
    ],
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const scene: IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerFinding, null> = compiler.model.product({
    type: "supplied-model",
    id: "box",
    location: { file: "test_sdk_export_static.ts", line: 26, column: 3 },
    source: { type: "asset", model: asset },
  }, { type: "scene" });
  compiler.close();
  assert.ok(scene.success);
  const model: IAutoMovieModel = scene.value;
  let releases: number = 0;
  const admission: ReturnType<typeof AutoMovieExport.admit> =
    AutoMovieExport.admit({
      request: {
        type: "model",
        model: model.id,
        revision: "box-v1",
        evaluation: { type: "rest" },
        target: {
          format: "glb",
          recipient: "glTF 2.0",
          extensions: [],
          influences: 4,
        },
        limits: { captureBytes: 1024, outputBytes: 1024 * 1024, samples: 1024 },
        required: ["geometry"],
        budgets: [
          {
            feature: "geometry",
            metric: "position-m",
            maximum: 1e-6,
            coverage: "sampled",
          },
        ],
        allow: [
          {
            feature: "geometry",
            loss: "approximated",
            source: ["model", model.id, "part", "solid"],
          },
        ],
      },
      source: {
        acquire: (): IAutoMovieExportSource.IGeneration => ({
          revision: "box-v1",
          basis: "right-handed-y-up",
          metersPerUnit: 1,
          captureBytes: 0,
          models: [model],
          scenes: [],
          production: null,
          clips: [],
          resources: [],
          outcomes: [],
          release: (): void => {
            ++releases;
          },
        }),
      },
    });
  assert.ok(admission.success);
  const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> =
    await admission.value.prepare();
  assert.ok(prepared.success);
  const planned: number = prepared.value.bytes;
  const written: ReturnType<IAutoMovieExportPrepared["write"]> =
    prepared.value.write();
  assert.equal(releases, 1);
  assert.ok(written.success);
  assert.equal(written.value.files.length, 1);
  const bytes: Uint8Array = written.value.files[0].bytes;
  assert.equal(bytes.byteLength, planned);
  const inspected: IAutoMovieExternalModelInspection =
    AutoMovieIngestExternalModel.inspectBytes({
      path: written.value.files[0].name,
      bytes,
      profile: "gltf-static-v1",
    });
  assert.equal(inspected.format, "glb");
  assert.equal(inspected.counts.meshes, 1);
  assert.equal(inspected.counts.animations, 0);
  const outcome: IAutoMovieExportOutcome | undefined =
    written.value.report.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "geometry",
    );
  assert.ok(outcome);
  assert.equal(outcome.status, "approximated");
  assert.deepEqual(outcome.source, ["model", model.id, "part", "solid"]);
  const evidence: IAutoMovieExportOutcome["evidence"][number] | undefined =
    outcome.evidence.find(
      (entry: IAutoMovieExportOutcome["evidence"][number]): boolean =>
        entry.metric === "position-m",
    );
  assert.ok(evidence?.type === "measured");
  // Only X requires rounding. Every corner has the same absolute residual.
  assert.equal(evidence.maximum, Math.abs(Math.fround(width / 2) - width / 2));
  checkCorners(bytes, [width, height, depth]);
}

interface IBoxDocument {
  asset: { version: string };
  /** @minItems 1 */
  meshes: {
    /** @minItems 1 */
    primitives: {
      attributes: {
        /**
         * @minimum 0
         * @multipleOf 1
         */
        POSITION: number;
      };
    }[];
  }[];
  /** @minItems 1 */
  accessors: {
    /**
     * @minimum 0
     * @multipleOf 1
     */
    bufferView: number;
    /**
     * @minimum 0
     * @multipleOf 1
     */
    byteOffset?: number;
    componentType: number;
    type: string;
    /**
     * @minimum 1
     * @multipleOf 1
     */
    count: number;
  }[];
  /** @minItems 1 */
  bufferViews: {
    /**
     * @minimum 0
     * @multipleOf 1
     */
    buffer: number;
    /**
     * @minimum 0
     * @multipleOf 1
     */
    byteOffset?: number;
    /**
     * @minimum 1
     * @multipleOf 1
     */
    byteLength: number;
    /**
     * @minimum 4
     * @maximum 252
     * @multipleOf 4
     */
    byteStride?: number;
  }[];
}

/** Read raw GLB 2.0 chunks, following the mesh's actual POSITION reference. */
function checkCorners(bytes: Uint8Array, size: readonly number[]): void {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  assert.equal(view.getUint32(0, true), 0x46546c67);
  assert.equal(view.getUint32(4, true), 2);
  assert.equal(view.getUint32(8, true), bytes.byteLength);
  assert.equal(view.getUint32(16, true), 0x4e4f534a);
  const bin: number = 20 + view.getUint32(12, true);
  assert.equal(bin % 4, 0);
  assert.equal(view.getUint32(bin + 4, true), 0x004e4942);
  const length: number = view.getUint32(bin, true);
  assert.equal(bin + 8 + length, bytes.byteLength);
  const doc: IBoxDocument = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(20, bin)),
  );
  assert.equal(doc.asset.version, "2.0");
  const index: number = doc.meshes[0].primitives[0].attributes.POSITION;
  assert.ok(
    Number.isSafeInteger(index) && index >= 0 && index < doc.accessors.length,
  );
  const accessor: IBoxDocument["accessors"][number] = doc.accessors[index];
  assert.equal(accessor.componentType, 5126);
  assert.equal(accessor.type, "VEC3");
  assert.ok(
    Number.isSafeInteger(accessor.bufferView) &&
      accessor.bufferView >= 0 &&
      accessor.bufferView < doc.bufferViews.length,
  );
  const stream: IBoxDocument["bufferViews"][number] =
    doc.bufferViews[accessor.bufferView];
  assert.equal(stream.buffer, 0);
  const { byteOffset: offset = 0, byteStride: stride = 12 } = stream;
  const { byteOffset: start = 0 } = accessor;
  assert.ok(Number.isSafeInteger(accessor.count) && accessor.count >= 8);
  assert.ok(Number.isSafeInteger(stream.byteLength) && stream.byteLength > 0);
  assert.ok(Number.isSafeInteger(offset) && offset >= 0 && offset % 4 === 0);
  assert.ok(Number.isSafeInteger(start) && start >= 0 && start % 4 === 0);
  assert.ok(Number.isSafeInteger(stride));
  assert.ok(stride >= 12 && stride <= 252 && stride % 4 === 0);
  assert.ok(offset + stream.byteLength <= length);
  assert.ok(start + (accessor.count - 1) * stride + 12 <= stream.byteLength);
  const corners: Set<number> = new Set();
  for (let i: number = 0; i < accessor.count; ++i) {
    const base: number = bin + 8 + offset + start + i * stride;
    let corner: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const coordinate: number = view.getFloat32(base + 4 * axis, true);
      assert.equal(Math.abs(coordinate), Math.fround(size[axis] / 2));
      if (coordinate > 0) corner |= 1 << axis;
    }
    corners.add(corner);
  }
  assert.equal(corners.size, 8);
}
