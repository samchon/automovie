import type {
  IAutoMovieFilmOptics,
  IAutoMovieProductionReader,
} from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  type AutoMovieRenderDrawFilm,
  AutoMovieRenderPass,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { createCutRecording } from "../test/viewer/createCutRecording";
import { filmResponseRendererFields } from "../test/viewer/filmResponseRendererFields";
import type { IInspectorPicture } from "./IInspectorPicture";
import { createInspectorPicture } from "./createInspectorPicture";
import { isInspectorPictureByShot } from "./isInspectorPictureByShot";
import { placeInspectorPictures } from "./placeInspectorPictures";
import { readInspectorAddress } from "./readInspectorAddress";

describe("placeInspectorPictures", (): void => {
  type IPlaced = Parameters<typeof placeInspectorPictures>[0][number];

  /** A picture of an address, which records in `steps` what it draws and holds. */
  function pictured(
    steps: string[],
    address: string,
    paint: () => void = (): void => {
      steps.push("paint");
    },
  ): IPlaced {
    const request: IPlaced["request"] = readInspectorAddress(address).inspection;
    const pass: IAutoMovieRenderPass = AutoMovieRenderPass.list().find(
      ({ id }): boolean => id === (request.shade ?? "beauty"),
    )!;
    const beauty: AutoMovieRenderDrawFilm.IHeldBeauty = {
      overlay: new THREE.Scene(),
      sample: async (layer): Promise<IAutoMovieFilmOptics | undefined> => {
        await layer.seek(layer.seconds);
        steps.push("sample");
        return layer.scene.optics?.(layer.seconds);
      },
      draw: paint,
      plate: paint,
      hold: (slot: number): void => {
        steps.push(`hold ${slot}`);
      },
      composite: (layers): void => {
        steps.push(
          `composite ${layers.map((layer) => `${"slot" in layer ? layer.slot : "colour"}@${layer.weight}`).join(" ")}`,
        );
      },
      over: (): void => {},
      dispose: (): void => {},
    };
    return {
      picture: createInspectorPicture({
        film: { open: () => beauty, dispose: (): void => {} },
      }),
      ...{ request, pass, values: AutoMovieRenderPass.read(pass, undefined) },
      surface: paint,
      camera: (): THREE.Camera => new THREE.PerspectiveCamera(),
      failed: (error: unknown): void => {
        throw error;
      },
    };
  }

  /** A film renderer that records a reset to the canvas and each clear. */
  function compositor(steps: string[]): AutoMovieRenderDrawFilm.IRenderer {
    return {
      ...filmResponseRendererFields(),
      setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
        if (target === null) steps.push("default target");
      },
      render: (): void => {},
      clear: (): void => {
        steps.push("clear");
      },
    };
  }

  /** Place the pictures of one second of a recorded film as one sample each. */
  async function place(
    cut: createCutRecording.IRecording,
    steps: string[],
    seconds: number,
    pictures: readonly IPlaced[],
    given: {
      delivered?: boolean;
      compositor?: null;
      placed?: () => void;
      placing?: () => Promise<void>;
      preparePicture?: typeof AutoMovieRenderDraw.preparePicture;
    } = {},
  ): Promise<void> {
    await placeInspectorPictures<AutoMovieRenderDrawFilm.IRenderer>(pictures, {
      name: "film",
      instance: cut.subject,
      compositor: compositor(steps),
      seconds,
      ...{ width: 64, height: 36, side: 1, delivered: false },
      lift: (): void => {
        steps.push("lift");
      },
      placed: (): void => {},
      ...given,
    });
  }

  function paintPicture(picture: IInspectorPicture): void {
    assert.ok(picture.draw !== null);
    picture.draw(new THREE.PerspectiveCamera());
  }

  /** These placements consume only the edit clock. Mount and trail cases retain the film service. */
  function film(
    kind: "fade" | "crossDissolve" | null,
  ): createCutRecording.IRecording {
    const start = kind ? 1 : 2;
    const ids = ["play-shot:a", "play-shot:b"] as const;
    const clock: Pick<IAutoMovieProductionReader, "duration" | "plan" | "entryIndex" | "playId"> = {
      duration: start + 4,
      entryIndex: (id) => id === ids[0] ? 0 : id === ids[1] ? 1 : undefined,
      playId: (index, shot) => {
        const id = ids[index];
        return shot === undefined || id === "play-" + shot ? id : undefined;
      },
      plan: (second, side) => {
        const outgoing = {
          type: "play", entryId: ids[0], view: { shotId: "shot:a", shotSecond: second + 1 },
        } as const;
        const incoming = {
          type: "play", entryId: ids[1], view: { shotId: "shot:b", shotSecond: second - start },
        } as const;
        if (second === start + 4) assert.equal(side, "left");
        if (!kind || second < start || second >= 2) {
          const picture = second < start ? outgoing : incoming;
          return { success: true, value: {
            productionSecond: second, live: picture.entryId, shown: picture.entryId, picture,
          } };
        }
        const progress = second - start;
        const weights: readonly [number, number] = kind === "fade"
          ? [Math.max(0, 1 - 2 * progress), Math.max(0, 2 * progress - 1)]
          : [1 - progress, progress];
        return { success: true, value: {
          productionSecond: second, live: ids[1], shown: progress < 0.5 ? ids[0] : ids[1],
          picture: { type: "blend", kind, outgoing, incoming, weights },
        } };
      },
    };
    return createCutRecording(kind && { kind, duration: 1 }, {
      production: clock as IAutoMovieProductionReader, start,
    });
  }

  test("decides once which shots stand alone across every pass of a stack", async (): Promise<void> => {
    let planCalls = 0;
    const shareReads: number[] = [];
    const entryLookups: number[] = [];
    const scans: number[] = [];
    const costs: number[] = [];
    for (const count of [8, 16]) {
      const cut = film(null);
      const crop = { left: 0, top: 0, right: 1, bottom: 1 };
      const ids = Array.from({ length: count }, (_, i) => String(i));
      // Evaluate opaque, window, fade, and a repeated frame on the same instance/scene.
      for (const mode of ["opaque", "window", "fade", "opaque"] as const) {
        const steps: string[] = [];
        const pictures = ids.map(() => pictured(steps, "at=1&shade=mask"));
        const rawShares = ids.map((entryId, i) => {
          const weight = i === 0 ? (mode === "fade" ? 0.75 : 1)
            : mode === "window" && i === 1 ? 0.5 : 0;
          return {
            layer: { type: "play" as const, entryId, view: {
              shotId: i === 0 ? "shot:a" : "shot:b", shotSecond: 1,
            } },
            weight,
            ...(i === 0 ? {} : { window: { crop, place: { ...crop, right: 0.5 }, cover: weight, matte: null } }),
          };
        });
        let reads = 0;
        let lookups = 0;
        let someCalls = 0;
        let layerVisits = 0;
        let directLayerIndexReads = 0;
        const trackedShares = new Proxy(rawShares, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
            return Reflect.get(target, prop, receiver);
          },
        });
        cut.subject.production = {
          ...cut.subject.production!,
          entryIndex: (id) => {
            ++lookups;
            return Number(id);
          },
          plan: (productionSecond) => {
            ++planCalls;
            return { success: true, value: {
              productionSecond, live: "0", shown: "0", picture: { type: "stack", layers: trackedShares },
            } };
          },
        };
        const preparePicture: typeof AutoMovieRenderDraw.preparePicture = (name, scene, seconds) => {
          const prepared = AutoMovieRenderDraw.preparePicture(name, scene, seconds);
          const layers = prepared.plan.layers;
          if (!layers) return prepared;
          const observedLayers = new Proxy(layers, {
            get(target, prop, receiver) {
              if (typeof prop === "string" && /^\d+$/u.test(prop)) ++directLayerIndexReads;
              if (prop === "some") {
                return (
                  predicate: (value: (typeof target)[number], index: number, array: readonly (typeof target)[number][]) => unknown,
                  thisArg?: unknown,
                ): boolean => {
                  ++someCalls;
                  return target.some((value, index, array): boolean => {
                    ++layerVisits;
                    return Boolean(predicate.call(thisArg, value, index, array));
                  });
                };
              }
              return Reflect.get(target, prop, receiver);
            },
          });
          return { ...prepared, plan: { ...prepared.plan, layers: observedLayers } };
        };
        await place(cut, steps, 1, pictures, { compositor: null, preparePicture });
        shareReads.push(reads);
        entryLookups.push(lookups);
        scans.push(someCalls);
        costs.push(layerVisits + directLayerIndexReads);
        assert.deepEqual(pictures.map(({ picture }) => picture.alone),
          new Array(count).fill(mode === "opaque" ? null : "shot:a"));
        assert.ok(pictures.every(({ picture }) => picture.shown === pictures[0]!.picture.shown));
        assert.deepEqual(steps, []);
      }
      assert.deepEqual(cut.calls, Array.from({ length: 4 }, () => ({ name: "seek", shot: null, numbers: [1] })));
    }
    assert.equal(planCalls, 8);
    // Prepared-plan layers.some runs at most once per frame (0 on fade where shown.weight < 1).
    assert.deepEqual(scans, [1, 1, 0, 1, 1, 1, 0, 1]);
    assert.deepEqual(costs, [8, 2, 0, 8, 16, 2, 0, 16]);
    // Share reads and entry lookups grow strictly linearly in N (independent of picture count M = N).
    assert.deepEqual(shareReads, [16, 16, 16, 16, 32, 32, 32, 32]);
    assert.deepEqual(entryLookups, [8, 8, 8, 8, 16, 16, 16, 16]);
  });

  test("places the zero-weight live layer at a fade's midpoint and clears without a paint", async (): Promise<void> => {
    // A one-second fade from output 1 s shows black at 1.5 s.
    const fade: createCutRecording.IRecording = film("fade");
    const steps: string[] = [];
    const placed: IPlaced = pictured(steps, "at=1.5");
    await place(fade, steps, 1.5, [placed]);
    assert.equal(placed.picture.composites, true);
    assert.equal(isInspectorPictureByShot(placed.picture), false);
    assert.deepEqual(fade.calls, [{ name: "seek", shot: null, numbers: [1.5] }]);
    assert.deepEqual(steps, []);
    paintPicture(placed.picture);
    assert.deepEqual(steps, ["default target", "clear"]);
  });

  test.each([
    "at=1.25",
    "at=1.25&shade=clay",
    "at=1.25&shade=graphics",
  ])("paints and holds the live layer before placing the outgoing shot by its clock: %s", async (address: string): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const placed: IPlaced = pictured(steps, address);
    await place(dissolve, steps, 1.25, [placed]);
    assert.equal(placed.picture.alone, null);
    // Shot B is live from 1 s; shot A's clock is 1 + t.
    assert.deepEqual(dissolve.calls, [
      { name: "seek", shot: null, numbers: [1.25] },
      { name: "beforeDraw", shot: null, numbers: [1.25] },
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.equal(isInspectorPictureByShot(placed.picture), true);
    assert.deepEqual(steps, ["lift", "paint", "hold 1"]);
    // A quarter into the dissolve, shot A weighs 0.75 and shot B 0.25.
    assert.equal(placed.picture.composites, true);
    paintPicture(placed.picture);
    assert.deepEqual(steps, [
      "lift",
      "paint",
      "hold 1",
      "paint",
      "hold 0",
      "composite 0@0.75 1@0.25",
    ]);
  });

  test("places each layer once for all pictures and holds it in those that mix shots", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const pictures: IPlaced[] = ["beauty", "mask", "clay"].map((shade) =>
      pictured(steps, `at=1.25&shade=${shade}`, (): void => {
        steps.push(`paint ${shade}`);
      }),
    );
    await place(dissolve, steps, 1.25, pictures);
    assert.deepEqual(steps, [
      ...["lift", "paint beauty", "hold 1", "paint clay", "hold 1"],
    ]);
    assert.equal(
      dissolve.calls.filter(({ name }): boolean => name !== "beforeDraw").length,
      2,
    );
    assert.deepEqual(
      pictures.map(({ picture }) => picture.alone),
      [null, "shot:a", null],
    );
  });

  test("tells why one picture could not hold its layer and prepares the others", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const failure: Error = new Error("the program did not compile");
    const told: unknown[] = [];
    const broken: IPlaced = {
      ...pictured(steps, "at=1.25", (): void => {
        throw failure;
      }),
      failed: (error: unknown): void => {
        told.push(error);
      },
    };
    const clay: IPlaced = pictured(steps, "at=1.25&shade=clay");
    await place(dissolve, steps, 1.25, [broken, clay]);
    assert.deepEqual(told, [failure]);
    assert.equal(broken.picture.draw, null);
    assert.deepEqual(steps, ["lift", "paint", "hold 1"]);
    assert.ok(clay.picture.draw !== null);
  });

  test("uses one picture plan for every held and shown clock, across ties and reverse seeks", async () => {
    const cut = film("crossDissolve");
    let plans = 0;
    cut.subject.production = new Proxy(cut.subject.production!, {
      get(target, key) {
        if (key === "plan") ++plans;
        return Reflect.get(target, key);
      },
    });
    const counts: number[] = [];
    const shown = [];
    const held: [string, number][] = [];
    const hero = cut.subject.scene.getObjectByName("hero")!;
    for (const seconds of [1.25, 1.5, 5, 1.25]) {
      const start = plans;
      const steps: string[] = [];
      const pictures = ["beauty", "mask", "clay"].map((shade) =>
        pictured(steps, `at=${seconds}&shade=${shade}`, () => {
          held.push([shade, hero.position.x]);
        }));
      await place(cut, steps, seconds, pictures);
      const layer = pictures[0]!.picture.shown;
      shown.push([
        layer?.shot, layer?.time, hero.position.x,
        ...steps.filter((step) => step !== "lift"),
      ]);
      counts.push(plans - start);
    }
    assert.deepEqual(shown, [
      ["shot:a", 2.25, -1, "hold 1", "hold 1"],
      ["shot:b", 0.5, 1, "hold 0", "hold 0"],
      [undefined, undefined, 1],
      ["shot:a", 2.25, -1, "hold 1", "hold 1"],
    ]);
    assert.deepEqual(held, [
      ["beauty", 1], ["clay", 1], ["beauty", -1], ["clay", -1],
      ["beauty", 1], ["clay", 1],
    ]);
    assert.deepEqual(cut.calls.map(({ name, shot, numbers }) => [name, shot, ...numbers]), [
      ["seek", null, 1.25], ["beforeDraw", null, 1.25], ["seekShot", "shot:a", 2.25, 1.25],
      ["seekShot", "shot:a", 2.5, 1.5], ["beforeDraw", null, 1.5], ["seek", null, 1.5],
      ["seek", null, 5],
      ["seek", null, 1.25], ["beforeDraw", null, 1.25], ["seekShot", "shot:a", 2.25, 1.25],
    ]);
    assert.deepEqual(counts, [1, 1, 1, 1]);
  });

  test("rechecks the selected clock when a held picture replaces the edit", async () => {
    const cut = film("crossDissolve");
    const replacement = film(null);
    const counts = [0, 0];
    for (const [index, { subject }] of [cut, replacement].entries())
      subject.production = new Proxy(subject.production!, {
        get(target, key) {
          if (key === "plan") counts[index]!++;
          return Reflect.get(target, key);
        },
      });
    const steps: string[] = [];
    await place(cut, steps, 1.25, [
      pictured(steps, "at=1.25", () => {
        cut.subject.production = replacement.subject.production!;
      }),
    ]);
    // The old outgoing shot is live on the replacement clock.
    assert.deepEqual(cut.calls.map(({ name, numbers }) => [name, ...numbers]),
      [["seek", 1.25], ["beforeDraw", 1.25], ["seek", 1.25]]);
    assert.deepEqual(steps, ["lift", "hold 1"]);
    assert.deepEqual(counts, [1, 1]);
  });

  test("samples each layer of weight of a delivered picture in place of its placement", async (): Promise<void> => {
    const told: unknown[] = [];
    for (const [kind, seconds] of [
      ["crossDissolve", 1.25],
      ["fade", 1.5],
      ["crossDissolve", 0.5],
    ] as const) {
      const cut: createCutRecording.IRecording = film(kind);
      const optics: IAutoMovieFilmOptics = {
        ev100: 9,
        toneMapping: "none",
        samples: 2,
      };
      cut.subject.optics = (): IAutoMovieFilmOptics => optics;
      const steps: string[] = [];
      await place(cut, steps, seconds, [pictured(steps, `at=${seconds}`)], {
        delivered: true,
        placing: async (): Promise<void> => {
          steps.push("turn");
        },
      });
      told.push([
        steps.filter((step) => step !== "lift"),
        cut.calls
          .filter(({ name }): boolean => name !== "beforeDraw")
          .map(({ name, numbers }) => [name, ...numbers]),
      ]);
    }
    assert.deepEqual(told, [
      // Inside a dissolve the live shot is held and the outgoing one shown.
      [
        ["turn", "sample", "paint", "hold 1", "turn", "sample"],
        [["seek", 1.25], ["seekShot", 2.25, 1.25]],
      ],
      // The middle of a fade shows no shot, and only its records need one.
      [[], [["seek", 1.5]]],
      // Outside a transition the one shot is sampled as its own entry.
      [["turn", "sample"], [["seek", 0.5]]],
    ]);
  });

  test("composites nothing without a compositor and places the live shot by the film clock", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const { picture, ...rest }: IPlaced = pictured(steps, "at=0.5");
    await place(dissolve, steps, 0.5, [{ ...rest, picture }], { compositor: null });
    // Before the dissolve the one shot is all the film shows.
    assert.deepEqual(
      [picture.composites, picture.alone, picture.draw],
      [false, null, null],
    );
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [0.5] }]);
    // Inside it the heavier shot stands for the film.
    dissolve.calls.length = 0;
    await place(dissolve, steps, 1.25, [{ ...rest, picture }], { compositor: null });
    assert.deepEqual(
      [picture.composites, picture.alone, picture.draw],
      [false, "shot:a", null],
    );
    assert.deepEqual(dissolve.calls, [
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.deepEqual(steps, []);
  });

  test.each([
    "at=1.25&shade=mask",
    "at=1.25&hide=hero",
    "at=1.25&shade=clay&label=hero",
  ])("shows the heavier shot alone and says so where the picture mixes none: %s", async (address: string): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const { picture, ...rest }: IPlaced = pictured(steps, address);
    await place(dissolve, steps, 1.25, [{ ...rest, picture }]);
    // Only the shown layer, the outgoing shot, is placed, and nothing is held.
    assert.equal(picture.composites, false);
    assert.equal(picture.alone, "shot:a");
    assert.deepEqual(dissolve.calls, [
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.deepEqual(steps, []);
  });

  test("paints and holds nothing once a placement ends the pictures", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const ended: Error = new Error("the mount is disposed");
    const placed: IPlaced = pictured(steps, "at=1.25");
    await assert.rejects(
      place(dissolve, steps, 1.25, [placed], {
        placed: (): void => {
          throw ended;
        },
      }),
      (error: unknown): boolean => error === ended,
    );
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [1.25] }]);
    assert.deepEqual(steps, ["lift"]);
    assert.equal(placed.picture.draw, null);
  });
});
