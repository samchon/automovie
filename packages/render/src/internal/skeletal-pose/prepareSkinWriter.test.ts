import type { IAutoMovieSkinSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IPreparedShapePiece } from "../scene-assembly/IPreparedShapePiece";
import type { ISkinWriter } from "./ISkinWriter";
import { listSkinCopies } from "./listSkinCopies";
import { prepareSkinWriter } from "./prepareSkinWriter";

const REST: readonly number[] = [0, 0, 0, 1, 0, 0, 2, 0, 0];

/** Two pieces of three vertices. The first has the vertex 1 twice, and the second has it too. */
function pieces(): readonly IPreparedShapePiece[] {
  return [[0, 1, 1], [1, 2]].map((sources): IPreparedShapePiece => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(sources.flatMap((v) => REST.slice(3 * v, 3 * v + 3)), 3));
    geometry.userData.automovieSourceVertices = Int32Array.from(sources);
    return { mesh: new THREE.Mesh(geometry), geometry };
  });
}

function surface(more: Partial<IAutoMovieSkinSurface>): IAutoMovieSkinSurface {
  return {
    corrected: new Int16Array(3), unit: 0, shading: new Int16Array(3),
    vertices: new Int32Array(0), shifts: new Float64Array(0), shaded: new Int32Array(0), turns: new Float32Array(0),
    ...more,
  };
}

const FOLDED: IAutoMovieSkinSurface = surface({ corrected: Int16Array.of(4, 0, 0), unit: 0.5, shading: Int16Array.of(16_383, 0, 0) });
const PRESSED: IAutoMovieSkinSurface = surface({
  vertices: Int32Array.of(2), shifts: Float64Array.of(0, 1, 0), shaded: Int32Array.of(2), turns: Float32Array.of(0, 0, 1),
});

function prepare(owned?: THREE.BufferGeometry[]): {
  readonly drawn: readonly IPreparedShapePiece[];
  readonly write: ISkinWriter;
  readonly read: (name: string) => readonly (readonly number[])[];
} {
  const drawn: readonly IPreparedShapePiece[] = pieces();
  const copies = listSkinCopies(3, drawn.map(({ geometry }) => geometry));
  return {
    drawn,
    write: prepareSkinWriter({ pieces: drawn, copies: () => copies }, owned),
    read: (name) => drawn.map(({ mesh: { geometry } }) => [...geometry.getAttribute(name).array]),
  };
}

describe("prepareSkinWriter", (): void => {
  test("adds the shares of the surfaces to every copy of a vertex, and puts back what the call before moved", (): void => {
    const owned: THREE.BufferGeometry[] = [];
    const { drawn, write, read } = prepare(owned);
    const reach: Int32Array = Int32Array.of(1);
    write(REST, reach, []);
    assert.equal(owned.length, 0);
    write(REST, reach, [{ surface: FOLDED, weight: 0.75 }, { surface: PRESSED, weight: 0.25 }]);
    assert.deepEqual(read("position"), [[0, 0, 0, 2.5, 0, 0, 2.5, 0, 0], [2.5, 0, 0, 2, 0.25, 0]]);
    assert.deepEqual(read("skinTurn"), [[0, 0, 0, 0.75, 0, 0, 0.75, 0, 0], [0.75, 0, 0, 0, 0, 0.25]]);
    // Other copies of the model keep the shape of the template.
    assert.equal(owned.length, 2);
    for (const { mesh, geometry } of drawn) {
      assert.ok(owned.includes(mesh.geometry));
      assert.ok(!geometry.hasAttribute("skinTurn"));
    }
    assert.deepEqual([...drawn[1]!.geometry.getAttribute("position").array], [1, 0, 0, 2, 0, 0]);

    write(REST, reach, [{ surface: PRESSED, weight: 1 }]);
    assert.deepEqual(read("position"), [[0, 0, 0, 1, 0, 0, 1, 0, 0], [1, 0, 0, 2, 1, 0]]);
    assert.deepEqual(read("skinTurn"), [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1]]);
    write(REST.map((x) => 2 * x), reach, []);
    // Only what was displaced is laid anew.
    assert.deepEqual(read("position"), [[0, 0, 0, 1, 0, 0, 1, 0, 0], [1, 0, 0, 4, 0, 0]]);
  });

  test("gives a model that is drawn once the new attributes in its own geometries", (): void => {
    const { drawn, write, read } = prepare();
    const shared = drawn[0]!.geometry.getAttribute("position");
    write(REST, Int32Array.of(1), [{ surface: FOLDED, weight: 1 }]);
    assert.equal(drawn[0]!.mesh.geometry, drawn[0]!.geometry);
    assert.deepEqual(read("position")[0], [0, 0, 0, 3, 0, 0, 3, 0, 0]);
    assert.deepEqual([...shared.array], [0, 0, 0, 1, 0, 0, 1, 0, 0]);
  });

  test("uploads a surface again only for another share, surface or rest shape", (): void => {
    const { drawn, write } = prepare([]);
    const reach: Int32Array = Int32Array.of(1);
    const uploads = (rest: readonly number[], surface: IAutoMovieSkinSurface, weight: number): number => {
      // A held key comes with a neighbour of no weight, in a new list each time.
      write(rest, reach, [{ surface: FOLDED, weight: 0 }, { surface, weight }]);
      return (drawn[1]!.mesh.geometry.getAttribute("position") as THREE.BufferAttribute).version;
    };
    assert.equal(uploads(REST, PRESSED, 1), 1);
    for (let frame: number = 0; frame < 60; ++frame) assert.equal(uploads(REST, PRESSED, 1), 1);
    assert.equal(uploads(REST, PRESSED, 0.5), 2);
    assert.equal(uploads(REST, FOLDED, 0.5), 3);
    assert.equal(uploads([...REST], FOLDED, 0.5), 4);
  });

  test("queues only the changed spans as two skin keys trade weight", (): void => {
    const { drawn, write, read } = prepare([]);
    const reach: Int32Array = Int32Array.of(1);
    function queued(): number {
      let bytes: number = 0;
      for (const { mesh } of drawn) {
        for (const name of ["position", "skinTurn"]) {
          const attribute = mesh.geometry.getAttribute(name) as THREE.BufferAttribute;
          for (const { count } of attribute.updateRanges)
            bytes += count * attribute.array.BYTES_PER_ELEMENT;
          attribute.clearUpdateRanges();
        }
      }
      return bytes;
    }
    let total: number = 0;
    for (let step: number = 1; step <= 10; ++step) {
      const weight: number = step / 16;
      const fold: number = 1 - weight;
      const shares: ISkinWriter.IShare[] = [
        { surface: FOLDED, weight: fold },
        { surface: PRESSED, weight },
      ];
      write(REST, reach, shares);
      const x: number = 1 + 2 * fold;
      assert.deepEqual(read("position"), [[0, 0, 0, x, 0, 0, x, 0, 0], [x, 0, 0, 2, weight, 0]]);
      assert.deepEqual(read("skinTurn"), [[0, 0, 0, fold, 0, 0, fold, 0, 0], [fold, 0, 0, 0, 0, weight]]);
      total += queued();
      write(REST, reach, shares);
      assert.equal(queued(), 0);
    }
    // Four copies, two triples apiece, in 32-bit floats.
    assert.equal(total, 10 * 4 * 2 * 3 * 4);
  });

  test("joins the spans that wait for an upload", (): void => {
    const { drawn, write } = prepare([]);
    write(REST, Int32Array.of(1), [{ surface: FOLDED, weight: 1 }]);
    const position = drawn[1]!.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    assert.deepEqual(position.updateRanges, [{ start: 0, count: 3 }]);
    write(REST, Int32Array.of(1), [{ surface: PRESSED, weight: 1 }]);
    assert.deepEqual(position.updateRanges, [{ start: 0, count: 6 }]);
  });

  test("keeps a waiting upload of the whole buffer", (): void => {
    const { drawn, write } = prepare([]);
    write(REST, Int32Array.of(1), [{ surface: FOLDED, weight: 1 }]);
    // The first piece has three vertices, and the fold moves the last two of them.
    const position = drawn[0]!.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    position.clearUpdateRanges();
    position.addUpdateRange(0, 9);
    write(REST, Int32Array.of(1), [{ surface: FOLDED, weight: 0.5 }]);
    assert.deepEqual(position.updateRanges, [{ start: 0, count: 9 }]);
  });
});
