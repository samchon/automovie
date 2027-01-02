import type {
  IAutoMovieProductionReader,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderSurfaces } from "../../film/IAutoMovieRenderSurfaces";
import { createTestProduction } from "../test/engine/createTestProduction";
import { boxOfPositions } from "../test/render/boxOfPositions";
import type { ISurfaceFrames } from "./ISurfaceFrames";
import { prepareFilmSurfaces } from "./prepareFilmSurfaces";

/** What a mount has read of its film and its surfaces. */
interface IReads {
  /** Whole shots, each of which reads the performance. */
  shots: number;
  cameras: number;
  bounds: number;
  surfaces: number;
}

/** A panel that recedes at 12 m/s from 6 m before the fixed camera. */
function panel(t: number): number[] {
  const z: number = -2 - 12 * t;
  return [-0.1, -0.1, z, 0.1, -0.1, z, 0, 0.1, z];
}

/** The panel's surface, whose step names its level. */
function level(index: number, drift: number, reads: IReads, opened: () => void = () => {}): IAutoMovieRenderSurfaces.ILevel {
  return {
    id: `level-${index}`, drift,
    open: () => {
      opened();
      return (t): IAutoMovieRenderSoftPropFrame[] => {
        ++reads.surfaces;
        const positions: number[] = panel(t);
        const z: number = positions[2]!;
        return [{
          subject: "flag", status: "derived",
          surface: {
            domain: "flag", step: index,
            bounds: { min: { x: -0.1, y: -0.1, z }, max: { x: 0.1, y: 0.1, z } },
            mesh: { positions, normals: null, uvs: null, indices: [0, 1, 2], skin: null },
          },
        }];
      };
    },
  };
}

/**
 * The coarse level departs by 1 cm. At 720 px the test lens gives `1500 / depth`
 * pixels per metre, so it suffices beyond 15 m and is taken on the way out only
 * after half a second beyond 30 m.
 */
function mount(source: IAutoMovieProductionReader): {
  read: (seconds: number, placed?: { shot: string; time: number }) => { level: number; z: number };
  opened: string[];
  reads: IReads;
} {
  const opened: string[] = [];
  const reads: IReads = { shots: 0, cameras: 0, bounds: 0, surfaces: 0 };
  const production: IAutoMovieProductionReader = new Proxy(source, {
    get(target, key) {
      if (key === "layerCamera") ++reads.cameras;
      else if (["read", "frame", "present", "plan", "layer", "layerTime", "performance"].includes(String(key))) ++reads.shots;
      return Reflect.get(target, key);
    },
  });
  const surfaces: IAutoMovieRenderSurfaces = {
    detail: { pixels: 1, lookahead: 0.125, promotions: 1, demotion: { seconds: 0.5, share: 0.5 } },
    interval: 0.125,
    sources: (entryId: string) => [{
      id: "flag",
      bounds: (filmSecond) => {
        ++reads.bounds;
        return boxOfPositions([panel(filmSecond)]);
      },
      levels: [0, 0.01].map((drift: number, index: number) =>
        level(index, drift, reads, (): void => void opened.push(`${entryId}/${index}`))),
    }],
  };
  const read: ReturnType<typeof prepareFilmSurfaces> = prepareFilmSurfaces({ production, surfaces, crop: undefined, height: 720 });
  return {
    opened,
    reads,
    read: (seconds, placed) => {
      const { frames, faults }: ISurfaceFrames = read(seconds, placed);
      assert.equal(frames.length, 1);
      assert.deepEqual(faults, []);
      const { step, bounds } = frames[0]!.surface;
      return { level: step, z: bounds!.min.z };
    },
  };
}

describe("prepareFilmSurfaces", (): void => {
  test("leaves a missing surface unbounded and frames every nonempty piece", (): void => {
    assert.equal(boxOfPositions([]), null);
    assert.equal(boxOfPositions([[], []]), null);
    assert.deepEqual(boxOfPositions([[], [2, -3, 1, -1, 5, 0], [], [4, 1, -8], []]), {
      min: { x: -1, y: -3, z: -8 },
      max: { x: 4, y: 5, z: 1 },
    });
  });

  test("shows one level per second whatever was drawn before it", (): void => {
    const production: IAutoMovieProductionReader = createTestProduction([{ shot: "a", duration: 4 }]);
    const seconds: number[] = Array.from({ length: 96 }, (_, i: number): number => i / 24);
    const played: ReturnType<typeof mount> = mount(production);
    const forward: number[] = seconds.map((second: number): number => played.read(second).level);
    // The flag stays at its finest while the delay runs, although the coarse one suffices from 0.75 s on.
    assert.equal(forward[0], 0);
    assert.equal(played.read(2.2).level, 0);
    assert.equal(played.read(3.5).level, 1);
    assert.equal(forward.filter((level: number, i: number): boolean => i > 0 && level !== forward[i - 1]).length, 1);
    // Each seek starts from a mount that has drawn nothing.
    assert.deepEqual(seconds.map((second: number): number => mount(production).read(second).level), forward);
    const backward: ReturnType<typeof mount> = mount(production);
    assert.deepEqual([...seconds].reverse().map((second: number): number => backward.read(second).level).reverse(), forward);
    assert.deepEqual(played.opened, ["play-0/0", "play-0/1"]);
  });

  test("changes the level at the same second in films of different frame rates", (): void => {
    const change = (rate: number): number => {
      const { read } = mount(createTestProduction([{ shot: "a", duration: 4 }], rate));
      // Every rate shows these seconds, which lie on the clock of the choices.
      return Array.from({ length: 32 }, (_, i: number): number => i / 8).find((second: number): boolean => read(second).level === 1)!;
    };
    assert.ok(change(24) > 2);
    assert.deepEqual([change(48), change(120)], [change(24), change(24)]);
  });

  test("reads no whole shot and makes each choice once, up to the latest second shown", (): void => {
    const { read, reads } = mount(createTestProduction([{ shot: "a", duration: 4 }]));
    // One choice every eighth of a second from 0 s to the shown one, both included.
    read(0.5);
    assert.deepEqual(reads, { shots: 0, cameras: 5, bounds: 5, surfaces: 1 });
    read(3.5);
    assert.deepEqual(reads, { shots: 0, cameras: 29, bounds: 29, surfaces: 2 });
    // A check of the motion goes one frame back and returns, which reads nothing again.
    read(0.5);
    read(3.5);
    assert.deepEqual(reads, { shots: 0, cameras: 29, bounds: 29, surfaces: 2 });
    read(1);
    read(0.5);
    assert.deepEqual(reads, { shots: 0, cameras: 29, bounds: 29, surfaces: 4 });
  });

  test("reads the surface at the exact second within its choice's level, and at the film's end", (): void => {
    const { read } = mount(createTestProduction([{ shot: "a", duration: 4 }]));
    assert.deepEqual(read(0.515625), { level: 0, z: -2 - 12 * 0.515625 });
    assert.deepEqual(read(4), { level: 1, z: -50 });
  });

  test("starts each play anew at a cut and finds the play of a placed shot", (): void => {
    const production: IAutoMovieProductionReader = createTestProduction([
      { shot: "a", duration: 2, dissolve: 0.5 },
      { shot: "b", start: 2.5, duration: 1.5 },
    ]);
    const { read } = mount(production);
    const time: number = production.layerTime("play-0", 2.25).value!;
    assert.deepEqual(read(2.25), { level: 1, z: -2 - 12 * 2.75 });
    assert.deepEqual(read(2.25, { shot: "a", time }), { level: 0, z: -2 - 12 * time });
    assert.throws(() => read(2.25, { shot: "a", time: 7 }), /No play of shot "a"/u);
  });

  test("draws the sources that have a level and names the others and an interval it cannot keep", (): void => {
    const reads: IReads = { shots: 0, cameras: 0, bounds: 0, surfaces: 0 };
    const source = (id: string, levels: number): IAutoMovieRenderSurfaces.ISource => ({
      id,
      bounds: () => boxOfPositions([panel(0)]),
      levels: Array.from({ length: levels }, () => level(0, 0, reads)),
    });
    const drawn = (interval: number, sources: IAutoMovieRenderSurfaces.ISource[]): [number, (string | undefined)[][]] => {
      const { frames, faults } = prepareFilmSurfaces({
        production: createTestProduction([{ shot: "a", duration: 1 }]), crop: undefined, height: 720,
        surfaces: {
          detail: { pixels: 1, lookahead: 0.5, promotions: 1, demotion: { seconds: 1, share: 1 } },
          interval, sources: () => sources,
        },
      })(0.75);
      return [frames.length, faults.map(({ code, about }) => [code, about])];
    };
    assert.deepEqual(drawn(0.5, [source("bare", 0), source("flag", 1), source("flag", 1)]),
      [1, [["surface-undrawn", "bare"], ["surface-undrawn", "flag"]]]);
    assert.deepEqual(drawn(0.5, [source("bare", 0)]), [0, [["surface-undrawn", "bare"]]]);
    for (const interval of [0, 0.625])
      assert.deepEqual(drawn(interval, [source("flag", 1)]), [1, [["surface-interval", undefined]]]);
  });
});
