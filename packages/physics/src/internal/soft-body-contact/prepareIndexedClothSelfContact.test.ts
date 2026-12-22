import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieProjectSoftClothSelfContact as Cloth } from "@automovie/interface";

import { prepareIndexedClothSelfContact } from "./prepareIndexedClothSelfContact";

type Project = ReturnType<ReturnType<typeof prepareIndexedClothSelfContact>>;
type Moment = Parameters<Project>[0];

describe("prepareIndexedClothSelfContact", () => {
  it("refits padded face bounds on every run and preserves face order", () => {
    const open: ReturnType<typeof prepareIndexedClothSelfContact> =
      prepareIndexedClothSelfContact({
        count: 10,
        triangles: [[0, 1, 2], [3, 4, 5], [6, 7, 8]],
        edges: [],
        thickness: 1 / 16,
        friction: 0,
      });
    const first: Project = open();
    const second: Project = open();

    for (const [project, crossing] of [
      [first, true],
      [second, false],
      [first, false],
      [second, true],
      [first, true],
    ] as const) {
      const position: Float64Array = Float64Array.of(
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        0, 0, 1 / 2, 1, 0, 1 / 2, 0, 1, 1 / 2,
        8, 0, 0, 9, 0, 0, 8, 1, 0,
        1 / 4, 1 / 4, 1,
      );
      const predicted: Float64Array = position.slice();
      predicted[29] = crossing ? -1 : 2;
      const inverseMass: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 1);
      let positionReads: number = 0;
      let stencils: number = 0;
      const output: Cloth.IResult = project({
        get position(): Float64Array {
          ++positionReads;
          return position;
        },
        predicted,
        get inverseMass(): Float64Array {
          ++stencils;
          return inverseMass;
        },
      });
      const contacts: number = crossing ? 2 : 0;
      assert.deepEqual(output, { faces: contacts, edges: 0, swept: contacts });
      // The lower face projects first. Reversing the leaf order drops that contact.
      assert.equal(predicted[29], crossing ? 5 / 8 : 2);
      assert.deepEqual(predicted.subarray(0, 29), position.subarray(0, 29));
      assert.equal(stencils, contacts);
      // The search takes the positions once per run, each contact once more.
      assert.equal(positionReads, 1 + contacts);
    }
  });

  it("reads the corrected edge query against the original tree snapshot", () => {
    const crossing: [number, number] = [3, 4];
    const held: [number, number] = [5, 6];
    for (const [edges, stencils] of [
      [[crossing, held], 1],
      [[held, crossing], 2],
    ] as const) {
      const project: Project = prepareIndexedClothSelfContact({
        count: 7,
        triangles: [[0, 1, 2]],
        edges,
        thickness: 1 / 16,
        friction: 0,
      })();
      const position: Float64Array = Float64Array.of(
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        1 / 4, 1 / 4, 1, 3 / 4, 1 / 4, 1,
        1 / 2, 0, -1 / 2, 1 / 2, 1 / 2, -1 / 2,
      );
      const predicted: Float64Array = position.slice();
      predicted[11] = -1;
      const inverseMass: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0);
      let visits: number = 0;
      const result: Cloth.IResult = project({
        position,
        predicted,
        get inverseMass(): Float64Array {
          ++visits;
          return inverseMass;
        },
      });

      assert.deepEqual(result, { faces: 1, edges: 0, swept: 1 });
      const expected: Float64Array = position.slice();
      expected[11] = 1 / 8;
      assert.deepEqual(predicted, expected);
      assert.equal(visits, stencils);
    }
  });

  it("projects nonincident edge interiors by their held gap", () => {
    const project: Project = prepareIndexedClothSelfContact({
      count: 4,
      triangles: [],
      edges: [[0, 1], [2, 3]],
      thickness: 1 / 16,
      friction: 0,
    })();
    const position: Float64Array = Float64Array.of(
      -1, 0, 0, 1, 0, 0, 0, -1, 1 / 16, 0, 1, 1 / 16,
    );
    const predicted: Float64Array = position.slice();
    assert.deepEqual(
      project({ position, predicted, inverseMass: Float64Array.of(1, 1, 0, 0) }),
      { faces: 0, edges: 1, swept: 0 },
    );
    const expected: Float64Array = position.slice();
    expected[2] = expected[5] = -1 / 16;
    assert.deepEqual(predicted, expected);
  });

  it("keeps the outer bounds during nested and throwing moment reads", () => {
    const project: Project = prepareIndexedClothSelfContact({
      count: 8,
      triangles: [[0, 1, 2], [3, 4, 5]],
      edges: [],
      thickness: 1 / 16,
      friction: 0,
    })();
    const outer: Moment = pairOfFolds(0, true);
    const nested: Moment = pairOfFolds(16, false);
    const error: Error = new Error("failed particle mass read");
    let entered: boolean = false;
    assert.deepEqual(
      project({
        position: outer.position,
        predicted: outer.predicted,
        get inverseMass(): Float64Array {
          if (!entered) {
            entered = true;
            assert.deepEqual(project(nested), { faces: 0, edges: 0, swept: 0 });
          }
          return outer.inverseMass;
        },
      }),
      { faces: 2, edges: 0, swept: 2 },
    );
    assert.equal(entered, true);
    assert.equal(outer.predicted[20], 1 / 8);
    assert.equal(outer.predicted[23], 1 / 8);

    const interrupted: Moment = pairOfFolds(0, true);
    assert.throws(
      (): void => {
        project({
          position: interrupted.position,
          predicted: interrupted.predicted,
          get inverseMass(): Float64Array {
            throw error;
          },
        });
      },
      (reason: unknown): boolean => reason === error,
    );
    assert.equal(interrupted.predicted[20], -1);
    assert.equal(interrupted.predicted[23], -1);
    assert.deepEqual(project(interrupted), { faces: 2, edges: 0, swept: 2 });
    assert.equal(interrupted.predicted[20], 1 / 8);
    assert.equal(interrupted.predicted[23], 1 / 8);
  });
});

function pairOfFolds(height: number, crossing: boolean): Moment {
  const position: Float64Array = Float64Array.of(
    0, 0, height, 1, 0, height, 0, 1, height,
    4, 0, height, 5, 0, height, 4, 1, height,
    1 / 4, 1 / 4, height + 1, 4 + 1 / 4, 1 / 4, height + 1,
  );
  const predicted: Float64Array = position.slice();
  predicted[20] = predicted[23] = height + (crossing ? -1 : 2);
  return {
    position,
    predicted,
    inverseMass: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1),
  };
}
