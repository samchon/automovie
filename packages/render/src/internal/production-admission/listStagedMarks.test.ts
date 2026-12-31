import type {
  IAutoMovieFilmView,
  IAutoMovieMark,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import type { IStagedMarkProps } from "./IStagedMarkProps";
import { listStagedMarks } from "./listStagedMarks";

const NONE = { x: 0, y: 0, z: 0, w: 1 };

/** A frame of a link, or of the world for the body -1. */
function fixed(body: number, link: number, x: number, rotation: typeof NONE = NONE): IAutoMovieResolvedFrame {
  return { type: "fixed", body, link, site: -1, transform: { position: { x, y: 0, z: 0 }, rotation } };
}

/** A relation from the hook of the crane. */
function relation(props: Partial<IAutoMovieStagedRelation>): IAutoMovieStagedRelation {
  return {
    statement: { statement: "hold", pass: 0 }, interval: { start: 0, end: 2 },
    a: fixed(0, 1, 0), b: fixed(-1, -1, 7), lead: -1, ...props,
  } as unknown as IAutoMovieStagedRelation;
}

/** A crane of two links, whose arm stands 2 m above its foot, and a stone of one link. */
function staged(relations: readonly IAutoMovieStagedRelation[]): IAutoMovieFilmView.IStaged {
  return {
    motion: {
      relations,
      bodies: [
        { id: "crane", rig: { links: [{ id: "foot", parent: -1 }, { id: "arm", parent: 0 }] } },
        { id: "stone", rig: { links: [{ id: "stone", parent: -1 }] } },
      ],
    } as unknown as IAutoMovieStagedMotion,
    sample: {
      second: 0.5, side: "right", relations: Int32Array.from(relations.keys()),
      bodies: [Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 1), Float64Array.of(4, 0, 0, 0, 0, 0, 1)].map((frames) => ({
        type: "present", frames, values: new Float64Array(0), velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
      })),
    },
  };
}

function list(
  state: IAutoMovieFilmView.IStaged,
  kinds: IStagedMarkProps["kinds"],
  props: Partial<IStagedMarkProps> = {},
): IAutoMovieMark[] {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
  camera.position.z = 10;
  camera.updateMatrixWorld();
  return listStagedMarks({
    ...state, kinds, loads: () => [], objectOf: () => undefined,
    scene: new THREE.Scene(), camera, ...props,
  });
}

describe("listStagedMarks", (): void => {
  test("marks the joints and links of any rig where its drawn model stands, and none of a body in one piece", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const yard: THREE.Group = new THREE.Group();
    const model: THREE.Group = new THREE.Group();
    yard.name = "yard";
    model.name = "crane";
    yard.position.x = 1;
    scene.add(yard.add(model));
    const marks: IAutoMovieMark[] = list(staged([]), new Set(["joint", "bone"]), {
      scene, objectOf: (id) => id === "crane" ? model : undefined,
    });
    assert.deepEqual(marks.map(({ kind, path, shape }) => [kind, path, shape]), [
      ["joint", "yard/crane/joint", { type: "points", points: [1, 2, 0] }],
      ["bone", "yard/crane/bone", { type: "segments", points: [1, 0, 0, 1, 2, 0] }],
    ]);
  });

  test("marks a relation at the frame that something rigid carries", (): void => {
    const loose: IAutoMovieResolvedFrame = { type: "loose", body: 1, site: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation: NONE } };
    const marks: IAutoMovieMark[] = list(
      staged([relation({}), relation({ b: loose }), relation({ a: loose, b: loose })]),
      new Set(["contact"]),
    );
    assert.deepEqual(marks.map(({ path, shape }) => [path, shape]), [
      ["crane/contact", { type: "points", points: [7, 0, 0] }],
      ["stone/contact", { type: "points", points: [0, 2, 0] }],
    ]);
  });

  test("formats the common force scale only for visible arrows", (): void => {
    const costs: number[] = [];
    for (const count of [8, 16]) {
      const state = staged(Array.from({ length: count }, () => relation({})));
      const none = { x: 0, y: 0, z: 0 };
      for (const magnitude of [0, null, 10]) {
        const format = vi.spyOn(Number.prototype, "toPrecision");
        try {
          const marks = list(state, new Set(["force"]), {
            loads: () => Array.from({ length: count }, () => magnitude === null
              ? { type: "unknown" as const, missing: "mass" }
              : { type: "loaded" as const, moment: none, force: { ...none, x: magnitude }, point: none }),
          });
          costs.push(format.mock.calls.length);
          assert.deepEqual(marks.map(({ label }) => label),
            magnitude === 0 ? [] : new Array<string>(count).fill(
              magnitude === null ? "force unknown, missing mass" : "force, longest arrow 10.0 N",
            ));
        } finally {
          format.mockRestore();
        }
      }
    }
    assert.deepEqual(costs, [0, 0, 1, 0, 0, 1]);
  });

  test("draws each force that is told, a quarter of the picture high for the greatest, and names the unknown one", (): void => {
    const state: IAutoMovieFilmView.IStaged = staged([relation({}), relation({}), relation({}), relation({})]);
    const none = { x: 0, y: 0, z: 0 };
    const loads: IStagedMarkProps["loads"] = () => [
      { type: "loaded", moment: none, force: { x: 0, y: 5, z: 0 }, point: { x: 7, y: 0, z: 0 } },
      { type: "loaded", moment: none, force: { x: 10, y: 0, z: 0 }, point: none },
      { type: "unknown", missing: "the mass of the stone" },
      null,
    ];
    const marks: IAutoMovieMark[] = list(state, new Set(["force"]), { loads });
    // At 10 m the picture of 90 degrees is 20 m high, and 5 N are half of the greatest force.
    for (const [i, [origin, vector]] of ([[[7, 0, 0], [0, 2.5, 0]], [[0, 0, 0], [5, 0, 0]]] as const).entries()) {
      const { label, shape } = marks[i]!;
      assert.equal(label, "force, longest arrow 10.0 N");
      assert.ok(shape.type === "arrows");
      assert.deepEqual(shape.origins, origin);
      vector.forEach((value, k) => assert.ok(Math.abs(shape.vectors[k]! - value) < 1e-9));
    }
    assert.equal(marks.length, 3);
    assert.equal(marks[2]!.label, "force unknown, missing the mass of the stone");
    assert.equal(marks[2]!.flagged, true);
    list(state, new Set(["contact"]), { loads: () => assert.fail("no force is asked") });
  });
});
