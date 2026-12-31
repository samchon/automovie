import type { IAutoMovieCompiledFormationLod, IAutoMovieFormationSlotMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { WebGLAttributes } from "three/src/renderers/webgl/WebGLAttributes.js";
import { test } from "vitest";

import { AutoMovieRenderPopulation, type IAutoMovieRenderBuildPopulationProps } from "../../index";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createFormationShadowInputs } from "../test/render/createFormationShadowInputs";
import type { ISlotException } from "./ISlotException";
import { placeSlotExceptions } from "./placeSlotExceptions";
import { preparePopulationMatrix } from "./preparePopulationMatrix";

test("bounds deferred slot uploads when two members reuse the same queue position", (): void => {
  for (const count of [8, 16]) {
    const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(count, false);
    const tier: IAutoMovieCompiledFormationLod = input.population.lod[0]!;
    input.population.prototypes[0]!.lod = [
      { ...tier, tier: "near", minimumPixels: 100 },
      { ...tier, tier: "far", runtimeModel: "missing" },
    ];
    const a: number = 1;
    const b: number = count - 2;
    const id: string = input.population.id;
    input.slotMotions = [lift(id, a, 0, 0, 4), lift(id, b, 1, 0, -4), lift(id, a, 2, 4, 8)];
    const built: ReturnType<typeof AutoMovieRenderPopulation.preparePopulation> =
      AutoMovieRenderPopulation.preparePopulation(input);
    const { object, update, stats } = built.value;
    try {
      assert.ok(!built.success);
      const path: string = "$input.population.prototypes[0].lod[1].runtimeModel";
      assert.deepEqual(built.errors.map(({ kind, path, value }) => [kind, path, value]), [
        ["type", path, "missing"],
      ]);
      const [near, far] = object.children;
      assert.ok(near instanceof THREE.InstancedMesh && far instanceof THREE.InstancedMesh);
      const matrices: THREE.InstancedBufferAttribute = near.instanceMatrix;
      assert.equal(far.instanceMatrix, matrices);
      const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
      camera.position.z = 20;
      update(camera, 720, 0);
      assert.equal(stats.visible.near, count);
      const host: THREE.TypedArray = matrices.array;
      assert.ok(host instanceof Float32Array);
      assert.equal(host.length, count * 16);
      const expected: Float32Array = host.slice();
      const received: Float32Array = new Float32Array(host.length);
      let sent: number = 0;
      const attributes: WebGLAttributes = new WebGLAttributes({
        createBuffer: () => ({}),
        bindBuffer: () => {},
        deleteBuffer: () => {},
        bufferData(_type: number, data: Float32Array): void {
          received.set(data);
          sent += data.length;
        },
        bufferSubData(_type: number, offset: number, data: Float32Array, start = 0, size = data.length): void {
          received.set(data.subarray(start, start + size), offset / data.BYTES_PER_ELEMENT);
          sent += size;
        },
      } as unknown as WebGL2RenderingContext);
      const upload = (mesh: THREE.InstancedMesh, slots: number): void => {
        sent = 0;
        attributes.update(mesh.instanceMatrix, 0);
        assert.ok(sent <= 16 * slots);
        assert.deepEqual(received, expected);
        assert.deepEqual(matrices.updateRanges, []);
      };
      const place = (second: number, yA: number, yB: number, pending: number): void => {
        const changed: number[] = [];
        for (const [slot, y] of [[a, yA], [b, yB]] as const) {
          const index: number = slot * 16 + 13;
          if (expected[index] !== y) changed.push(slot);
          expected[index] = y;
        }
        const writes: number[] = [];
        const version: number = matrices.version;
        matrices.array = new Proxy(host, {
          get(array, key) {
            if (typeof key === "string" && /^\d+$/u.test(key))
              assert.ok(changed.includes(Math.floor(Number(key) / 16)));
            return Reflect.get(array, key, array);
          },
          set(array, key, value): boolean {
            writes.push(Math.floor(Number(key) / 16));
            return Reflect.set(array, key, value);
          },
        });
        try {
          update(camera, 720, second);
        } finally {
          matrices.array = host;
        }
        assert.deepEqual(new Set(writes), new Set(changed));
        assert.ok(writes.length <= 16 * changed.length);
        if (!changed.length) assert.equal(matrices.version, version);
        assert.deepEqual(host, expected);
        assert.ok(matrices.updateRanges.length <= pending);
        assert.equal(stats.culled, camera.position.x === 0 ? 0 : count);
      };
      try {
        upload(near, count);
        place(1, 4, 0, 1);
        upload(near, 1);
        // B takes A's old queue position before A moves again off screen.
        camera.position.x = 100;
        place(2, 4, -4, 1);
        place(2.5, 6, -4, 2);
        place(2.25, 5, -4, 2);
        place(2.75, 7, -4, 2);
        camera.position.x = 0;
        camera.zoom = 0.125;
        place(2.75, 7, -4, 2);
        assert.equal(stats.visible.far, count);
        upload(far, 2);
        place(2.75, 7, -4, 0);
        upload(far, 0);
        place(0.5, 2, 0, 2);
        upload(far, 2);
        assert.deepEqual(readDrawFaults(object), [
          { code: "population-fault", about: path, message: built.errors[0]!.reason },
        ]);
      } finally {
        attributes.remove(matrices);
      }
    } finally {
      built.value.dispose();
    }
  }
});

test("writes a carried member once until what carries it moves or lets go", (): void => {
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1);
  const chunk = { center: new THREE.Vector3(), exceptionRadius: 0 };
  const exception = {
    chunk, batch: { removed: 0, mirrored: false, tiers: new Map([["near", mesh]]) }, index: 0,
    member: {
      slot: { slot: 4, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale3: { x: 1, y: 1, z: 1 } },
      standing: { position: { x: 1, y: 0, z: 0 }, turn: null },
    },
    sample: () => ({ present: true, offset: { x: 0, y: 2, z: 0 }, facingOffsetDeg: 0 }),
    placement: null,
  } as unknown as ISlotException;
  const matrix = preparePopulationMatrix();
  /** The place of the member and whether it was written. */
  const place = (carries?: ReadonlyMap<number, THREE.Matrix4>): readonly [number[], boolean] => {
    const { version } = mesh.instanceMatrix;
    placeSlotExceptions([exception], 0, false, ({ x, y, z }, out = new THREE.Vector3()) => out.set(x, y, z), (offset) => offset, matrix, carries);
    return [new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(mesh.instanceMatrix.array)).toArray(),
      mesh.instanceMatrix.version !== version];
  };
  const moved = (x: number, slot: number = 4) => new Map([[slot, new THREE.Matrix4().makeTranslation(x, 0, 0)]]);
  try {
    assert.deepEqual(place(moved(3)), [[4, 2, 0], true]);
    // The reach of the chunk follows the carried place.
    assert.equal(chunk.exceptionRadius, Math.sqrt(20));
    // Each picture brings a matrix of its own, which is compared by value.
    assert.deepEqual(place(moved(3)), [[4, 2, 0], false]);
    assert.deepEqual(place(moved(5)), [[6, 2, 0], true]);
    assert.deepEqual(place(moved(5, 9)), [[1, 2, 0], true]);
    assert.deepEqual(place(), [[1, 2, 0], false]);
  } finally {
    mesh.dispose();
  }
});

function lift(formation: string, slot: number, start: number, from: number, to: number): IAutoMovieFormationSlotMotion {
  return {
    id: "lift-" + start, formation, slots: [slot],
    start, end: start + 1, easing: "linear",
    from: { present: true, offset: { x: 0, y: from, z: 0 }, facingOffsetDeg: 0 },
    to: { present: true, offset: { x: 0, y: to, z: 0 }, facingOffsetDeg: 0 },
  };
}
