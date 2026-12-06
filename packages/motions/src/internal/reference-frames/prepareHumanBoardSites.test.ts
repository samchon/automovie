import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBoardSites } from "./prepareHumanBoardSites";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const rest = {
  position: { x: 0, y: 0, z: 0 },
  rotation: identity,
};
const sites: readonly IAutoMovieAffordance[] = [
  {
    id: "front",
    kind: "surface",
    frame: {
      translation: { x: 2, y: 0, z: 0 },
      rotation: identity,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  },
  {
    id: "rear",
    kind: "surface",
    frame: {
      translation: { x: 0, y: 0, z: -3 },
      rotation: identity,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  },
];
const prop = { subject: "deck", frame: rest, points: {}, affordances: sites };

function samePosition(actual: IAutoMovieVector3, target: IAutoMovieVector3): void {
  assert(
    Math.hypot(actual.x - target.x, actual.y - target.y, actual.z - target.z) <
      1e-12,
  );
}

test("uses one root read for both rigid sites and admits reads in any order", (): void => {
  const calls: number[] = [];
  const board: IAutoMovieMotionHumanPropReader = {
    prop,
    frame(film): IAutoMovieRigidTransform {
      calls.push(film);
      return {
        position: { x: film, y: 1, z: 5 },
        rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      };
    },
  };

  const read = prepareHumanBoardSites(board, "front", "rear");
  assert(read);
  assert.deepEqual(calls, []);

  // A quarter-turn about +Y sends front's +X to -Z and rear's -Z to -X.
  for (const film of [4, 0, 4]) {
    const [front, rear] = read(film);
    samePosition(front.position, { x: film, y: 1, z: 3 });
    samePosition(rear.position, { x: film - 3, y: 1, z: 5 });
    front.position.x = -100;
  }
  assert.deepEqual(calls, [4, 0, 4]);
});

test("binds each live site once and refuses a missing declaration before binding", (): void => {
  const bindings: string[] = [];
  const sampled: [string, number][] = [];
  const board: IAutoMovieMotionHumanPropReader = {
    prop,
    frame(): never {
      throw Error("A live site provides its own world frame");
    },
    prepareSite(name) {
      bindings.push(name);
      return (film) => {
        sampled.push([name, film]);
        return {
          position: { x: name === "front" ? film + 2 : film - 3, y: 0, z: 0 },
          rotation: identity,
        };
      };
    },
  };

  assert.equal(prepareHumanBoardSites(board, "front", "missing"), undefined);
  assert.deepEqual(bindings, []);
  const read = prepareHumanBoardSites(board, "front", "rear");
  assert(read);
  assert.deepEqual(bindings, ["front", "rear"]);
  assert.deepEqual(sampled, []);
  assert.deepEqual(read(6).map((site) => site.position.x), [8, 3]);
  assert.deepEqual(read(1).map((site) => site.position.x), [3, -2]);
  assert.deepEqual(sampled, [
    ["front", 6],
    ["rear", 6],
    ["front", 1],
    ["rear", 1],
  ]);
});

test("reads both sites through one batched read when the board offers one", (): void => {
  const bindings: (readonly string[])[] = [];
  const sampled: number[] = [];
  const board: IAutoMovieMotionHumanPropReader = {
    prop,
    frame(): never {
      throw Error("A batched read provides its own world frames");
    },
    prepareSite(): never {
      throw Error("A batched read replaces the single-site reads");
    },
    prepareSites(ids) {
      bindings.push(ids);
      return (film) => {
        sampled.push(film);
        return ids.map((id) => ({
          position: { x: id === "front" ? film + 2 : film - 3, y: 0, z: 0 },
          rotation: identity,
        }));
      };
    },
  };

  assert.equal(prepareHumanBoardSites(board, "missing", "rear"), undefined);
  assert.deepEqual(bindings, []);
  const read = prepareHumanBoardSites(board, "front", "rear");
  assert(read);
  assert.deepEqual(bindings, [["front", "rear"]]);
  assert.deepEqual(read(6).map((site) => site.position.x), [8, 3]);
  assert.deepEqual(read(1).map((site) => site.position.x), [3, -2]);
  assert.deepEqual(sampled, [6, 1]);
});
