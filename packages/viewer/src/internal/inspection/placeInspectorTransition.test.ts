import type { IAutoMovieProductionReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  type AutoMovieRenderDrawFilm,
  AutoMovieRenderPass,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import * as THREE from "three";

import { createCutRecording } from "../test/viewer/createCutRecording";
import { filmResponseRendererFields } from "../test/viewer/filmResponseRendererFields";
import type { IInspectorTransition } from "./IInspectorTransition";
import { disposeInspectorTransition } from "./disposeInspectorTransition";
import { finishInspectorTransition } from "./finishInspectorTransition";
import { isInspectorTransitionByShot } from "./isInspectorTransitionByShot";
import { placeInspectorTransition } from "./placeInspectorTransition";
import { readInspectorAddress } from "./readInspectorAddress";

describe("placeInspectorTransition", (): void => {
  const beauty: IAutoMovieRenderPass = AutoMovieRenderPass.list()[0]!;

  /** A transition whose held layers are recorded in `steps` instead of drawn. */
  function recorded(
    steps: string[],
  ): IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> {
    return {
      displays: {
        overlay: new THREE.Scene(),
        hold: (_renderer: AutoMovieRenderDrawFilm.IRenderer, slot: number): void => {
          steps.push(`hold ${slot}`);
        },
        composite: (_renderer, layers): void => {
          steps.push(
            `composite ${layers.map((layer) => `${"slot" in layer ? layer.slot : "colour"}@${layer.weight}`).join(" ")}`,
          );
        },
        over: (): void => {},
        dispose: (): void => {
          steps.push("dispose");
        },
      },
      composition: null,
      shown: null,
      alone: null,
      compositor: null,
      disposed: false,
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

  test("places the zero-weight live layer at a fade's midpoint and clears without a paint", async (): Promise<void> => {
    // A one-second fade from output 1 s shows black at 1.5 s.
    const fade: createCutRecording.IRecording = film("fade");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress("at=1.5").inspection,
      paint,
    }], {
      name: "film",
      instance: fade.subject,
      compositor: compositor(steps),
      seconds: 1.5,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.equal(finishInspectorTransition(transition, beauty, paint), true);
    assert.equal(isInspectorTransitionByShot(transition), false);
    assert.deepEqual(fade.calls, [{ name: "seek", shot: null, numbers: [1.5] }]);
    assert.deepEqual(steps, ["default target", "clear"]);
  });

  test.each([
    "at=1.25",
    "at=1.25&shade=clay",
    "at=1.25&shade=graphics",
  ])("paints and holds the live layer before placing the outgoing shot by its clock: %s", async (address: string): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress(address).inspection,
      paint,
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.equal(transition.alone, null);
    // Shot B is live from 1 s; shot A's clock is 1 + t.
    assert.deepEqual(dissolve.calls, [
      { name: "seek", shot: null, numbers: [1.25] },
      { name: "beforeDraw", shot: null, numbers: [1.25] },
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.equal(isInspectorTransitionByShot(transition), true);
    assert.deepEqual(steps, ["lift", "paint", "hold 1"]);
    // A quarter into the dissolve, shot A weighs 0.75 and shot B 0.25.
    assert.equal(finishInspectorTransition(transition, beauty, paint), true);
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
    const [first, masked, third] = ["beauty", "mask", "clay"].map((shade) => ({
      transition: recorded(steps),
      request: readInspectorAddress(`at=1.25&shade=${shade}`).inspection,
      paint: (): void => {
        steps.push(`paint ${shade}`);
      },
    }));
    await placeInspectorTransition([first!, masked!, third!], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.deepEqual(steps, [
      ...["lift", "paint beauty", "hold 1", "paint clay", "hold 1"],
    ]);
    assert.equal(
      dissolve.calls.filter(({ name }): boolean => name !== "beforeDraw").length,
      2,
    );
    assert.deepEqual(
      [first!, masked!, third!].map(({ transition }) => transition.alone),
      [null, "shot:a", null],
    );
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
      const pictures = ["beauty", "mask", "clay"].map((shade) => ({
        transition: recorded(steps),
        request: readInspectorAddress(`at=${seconds}&shade=${shade}`).inspection,
        paint: () => { held.push([shade, hero.position.x]); },
      }));
      await placeInspectorTransition(pictures, {
        name: "studio", instance: cut.subject, compositor: compositor(steps),
        seconds, lift: () => {},
      });
      const layer = pictures[0]!.transition.shown;
      shown.push([layer?.shot, layer?.time, hero.position.x, ...steps]);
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
    await placeInspectorTransition([{
      transition: recorded(steps),
      request: readInspectorAddress("at=1.25").inspection,
      paint: () => { cut.subject.production = replacement.subject.production!; },
    }], {
      name: "studio", instance: cut.subject, compositor: compositor(steps),
      seconds: 1.25, lift: () => {},
    });
    // The old outgoing shot is live on the replacement clock.
    assert.deepEqual(cut.calls.map(({ name, numbers }) => [name, ...numbers]),
      [["seek", 1.25], ["beforeDraw", 1.25], ["seek", 1.25]]);
    assert.deepEqual(steps, ["hold 1"]);
    assert.deepEqual(counts, [1, 1]);
  });

  test("samples each layer of weight in place of its placement", async (): Promise<void> => {
    const steps: string[] = [];
    for (const [kind, seconds] of [
      ["crossDissolve", 1.25],
      ["fade", 1.5],
      ["crossDissolve", 0.5],
    ] as const) {
      const cut: createCutRecording.IRecording = film(kind);
      const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
        recorded(steps);
      await placeInspectorTransition([{
        transition,
        request: readInspectorAddress(`at=${seconds}`).inspection,
        paint: (): void => {
          steps.push("paint");
        },
      }], {
        name: "film",
        instance: cut.subject,
        compositor: compositor(steps),
        seconds,
        lift: (): void => {},
        sample: async (layer): Promise<void> => {
          steps.push(`sample ${layer?.entry}`);
        },
      });
      steps.push(`placed ${cut.calls.length}`);
    }
    assert.deepEqual(steps, [
      // Inside a dissolve the live shot is held and the outgoing one shown.
      ...["sample 1", "paint", "hold 1", "sample 0", "placed 0"],
      // The middle of a fade shows no shot, and only its records need one.
      "placed 1",
      // Outside a transition the one shot is sampled as its own entry.
      ...["sample 0", "placed 0"],
    ]);
  });

  test("composites nothing without a compositor and places the live shot by the film clock", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress("at=0.5").inspection,
      paint: (): void => {
        steps.push("paint");
      },
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: null,
      seconds: 0.5,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.equal(transition.composition, null);
    // Before the dissolve the one shot is all the film shows.
    assert.equal(transition.alone, null);
    assert.equal(
      finishInspectorTransition(transition, beauty, (): void => {}),
      false,
    );
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [0.5] }]);
    assert.deepEqual(steps, []);
  });

  test.each([
    "at=1.25&shade=mask",
    "at=1.25&hide=hero",
    "at=1.25&shade=clay&label=hero",
  ])("shows the heavier shot alone and says so where the picture mixes none: %s", async (address: string): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress(address).inspection,
      paint: (): void => {
        steps.push("paint");
      },
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
    });
    // Only the shown layer, the outgoing shot, is placed, and nothing is held.
    assert.equal(transition.composition, null);
    assert.equal(transition.alone, "shot:a");
    assert.deepEqual(dissolve.calls, [
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.deepEqual(steps, []);
  });

  test("paints and holds nothing once disposed during a placement", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const placed: Promise<void> = placeInspectorTransition([{
      transition,
      request: readInspectorAddress("at=1.25").inspection,
      paint: (): void => {
        steps.push("paint");
      },
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {},
    });
    disposeInspectorTransition(transition);
    await placed;
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [1.25] }]);
    assert.deepEqual(steps, ["dispose"]);
  });
});
