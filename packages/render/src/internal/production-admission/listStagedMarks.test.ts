import type {
  IAutoMovieFilmView,
  IAutoMovieMark,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IStagedMarkProps } from "./IStagedMarkProps";
import { greatestStagedForce } from "./greatestStagedForce";
import { listStagedMarks } from "./listStagedMarks";

const NONE = { x: 0, y: 0, z: 0, w: 1 };

/** A frame of a link, or of the world for the body -1. */
function fixed(body: number, link: number, x: number, rotation: typeof NONE = NONE): IAutoMovieResolvedFrame {
  return { type: "fixed", body, link, site: -1, transform: { position: { x, y: 0, z: 0 }, rotation } };
}

/** A relation from the hook of the crane, whose curve 0 is a force of 5 N and then 10 N. */
function relation(props: Partial<IAutoMovieStagedRelation>): IAutoMovieStagedRelation {
  return {
    statement: { statement: "hold", pass: 0 }, interval: { start: 0, end: 2 },
    a: fixed(0, 1, 0), b: fixed(-1, -1, 7), lead: -1, point: -1, force: -1, moment: -1, ...props,
  } as unknown as IAutoMovieStagedRelation;
}

/** A crane of two links, whose arm stands 2 m above its foot, and a stone of one link. */
function staged(relations: readonly IAutoMovieStagedRelation[]): IAutoMovieFilmView.IStaged {
  return {
    motion: {
      relations,
      curves: [
        { kind: "place", width: 3, times: Float64Array.of(0, 1, 2), coefficients: Float64Array.of(
          5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(1, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0) },
      ],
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
    ...state, kinds, full: greatestStagedForce(state.motion), objectOf: () => undefined,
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

  test("marks a relation at its point of touch, or else at the frame that something rigid carries", (): void => {
    const loose: IAutoMovieResolvedFrame = { type: "loose", body: 1, site: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation: NONE } };
    const marks: IAutoMovieMark[] = list(
      staged([relation({ point: 1 }), relation({}), relation({ b: loose }), relation({ a: loose, b: loose })]),
      new Set(["contact"]),
    );
    assert.deepEqual(marks.map(({ path, shape }) => [path, shape]), [
      ["crane/contact", { type: "points", points: [1, 2, 3] }],
      ["crane/contact", { type: "points", points: [7, 0, 0] }],
      ["stone/contact", { type: "points", points: [0, 2, 0] }],
    ]);
  });

  test("draws a force in the axes of the first frame, a quarter of the picture high for the greatest", (): void => {
    // The hook is turned by 90 degrees about z, so its x axis is the y axis of the world.
    const turned: IAutoMovieResolvedFrame = fixed(0, 1, 0, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    const state: IAutoMovieFilmView.IStaged = staged([relation({ a: turned, force: 0 }), relation({})]);
    assert.equal(greatestStagedForce(state.motion), 10);
    const marks: IAutoMovieMark[] = list(state, new Set(["force"]));
    assert.equal(marks.length, 1);
    const { label, shape } = marks[0]!;
    assert.equal(label, "force, longest arrow 10.0 N");
    assert.ok(shape.type === "arrows");
    assert.deepEqual(shape.origins, [7, 0, 0]);
    // At 10 m the picture of 90 degrees is 20 m high, and 5 N are half of the greatest force.
    [0, 2.5, 0].forEach((value, i) => assert.ok(Math.abs(shape.vectors[i]! - value) < 1e-9));
    assert.equal(greatestStagedForce(staged([relation({})]).motion), 0);
  });
});
