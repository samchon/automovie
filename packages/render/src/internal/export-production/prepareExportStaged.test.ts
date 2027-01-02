import { AutoMovieExport } from "@automovie/exchange";
import type { IAutoMovieExportSource, IAutoMovieModel, IAutoMovieModelPart, IAutoMovieStagedMotion, IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createModel } from "../test/engine/createModel";
import { stageOne } from "../test/render/stageOne";
import { stagedSeconds } from "./stagedSeconds";

/** A press whose ram slides 1 m down in the seconds 2 to 4 and is taken away at 5. */
const MOTION: IAutoMovieStagedMotion = stageOne(
  { links: ["frame", "ram"], joints: [{
    id: "ram", parent: "frame", child: "ram", frame: { position: { x: 0, y: 3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
  }] },
  [{ times: [2, 4, 6], coefficients: [0, -0.5, 0, 0, -1, 0, 0, 0] }],
  { start: 2, end: 5 },
);

function read(second: number, side: "left" | "right"): IAutoMovieStagedSampleBody {
  const isGone: boolean = second > 5 || (second === 5 && side === "right");
  const down: number = Math.min(1, (second - 2) / 2);
  return isGone ? { type: "absent" } : {
    type: "present", frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 3 - down, 0, 0, 0, 0, 1), values: Float64Array.of(-down),
    velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
  };
}

function press(): AutoMovieRenderExport.IStaged {
  const object: THREE.Group = new THREE.Group();
  const parts: Map<string, THREE.Object3D> = new Map([["stand", 0], ["ram", 3]].map(([id, y]): [string, THREE.Object3D] => {
    const part: THREE.Mesh = new THREE.Mesh();
    part.position.y = y as number;
    object.add(part);
    return [id as string, part];
  }));
  const model = {
    id: "press", origin: "generated",
    parts: [...parts.keys()].map((id) => ({ id, attachedBone: null, transform: null, geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } } }) as unknown as IAutoMovieModelPart),
  } as unknown as IAutoMovieModel;
  return {
    id: "stroke", source: ["model", "press"], model, target: { object, bones: new Map(), parts },
    body: { rig: MOTION.bodies[0]!.rig, joints: [{ id: "ram", parts: ["ram"] }] },
    motion: { motion: MOTION, body: 0, interval: { start: 2, end: 6 }, read },
  };
}

describe("prepareExportStaged", (): void => {
  test("reads the departing ram once even on cold, reversed and trimmed absent seeks", (): void => {
    for (const start of [2, 3]) {
      const props = press();
      const reads: [number, string][] = [];
      const clip = AutoMovieRenderExport.prepareStaged({
        ...props,
        motion: {
          ...props.motion,
          interval: { start, end: 6 },
          read(second, side) {
            reads.push([second, side]);
            return read(second, side);
          },
        },
      });
      assert.ok(clip.success);
      const sample = clip.value.sample!;
      for (const second of [6, start, 5, 3, 5.5]) {
        reads.length = 0;
        const rows = sample(second - start, "at");
        assert.ok(!("domain" in rows));
        const absent = second >= 5;
        assert.deepEqual(reads, [absent ? [5, "left"] : [second, "right"]]);
        assert.deepEqual(Array.from(rows[3]!), [0, absent ? 2 : second === 2 ? 3 : 2.5, 0]);
        assert.deepEqual(Array.from(rows[5]!), absent ? [0, 0, 0] : [1, 1, 1]);
      }
    }
  });

  test("exports a body whose model has no rig on the clock of its interval, and hides it while it does not exist", (): void => {
    const result: ReturnType<typeof AutoMovieRenderExport.prepareStaged> = AutoMovieRenderExport.prepareStaged(press());
    assert.ok(result.success, JSON.stringify(result));
    const { bare, channels, duration, loose, sample, silent }: AutoMovieRenderExport.IStagedClip = result.value;
    assert.deepEqual([duration, bare, silent, loose], [4, [], [], []]);
    const names: readonly string[] = channels!.map((channel: IAutoMovieExportSource.IChannel): string => `${channel.source.join("/")}/${channel.path}`);
    assert.deepEqual(names, ["stand", "ram"].flatMap((part) => ["translation", "rotation", "scale"].map((path) => `model/press/part/${part}/${path}`)));
    // The knots at 2, 4 and 6, and the second at which the press goes.
    assert.ok(channels!.every(({ times }): boolean => String(times) === "0,2,3,4"));
    assert.deepEqual(channels!.map(({ interpolation }) => interpolation), ["sampled", "sampled", "STEP", "sampled", "sampled", "STEP"]);

    const ram = (time: number, side: "before" | "at"): unknown[] => {
      const rows: ReturnType<NonNullable<typeof sample>> = sample!(time, side);
      assert.ok(!("domain" in rows));
      return [rows[names.indexOf("model/press/part/ram/translation")], rows[names.indexOf("model/press/part/ram/scale")]].map((row) => [...Array.from(row!)]);
    };
    assert.deepEqual(ram(1, "at"), [[0, 2.5, 0], [1, 1, 1]]);
    assert.deepEqual(ram(3, "before"), [[0, 2, 0], [1, 1, 1]]);
    assert.deepEqual(ram(3, "at"), [[0, 2, 0], [0, 0, 0]]);
    assert.deepEqual(ram(0, "at"), [[0, 3, 0], [1, 1, 1]]);
  });

  test("restores hidden rest before arrival and holds the outgoing attachment inside a gap", (): void => {
    const props = press();
    const body = MOTION.bodies[0]!;
    const exists = [{ start: 3, end: 3.5 }, { start: 4, end: 5 }];
    const motion = {
      ...MOTION,
      bodies: [{
        ...body, exists,
        placements: exists.map((interval) => ({ ...body.placements[0]!, interval })),
      }],
    };
    const result = AutoMovieRenderExport.prepareStaged({
      ...props,
      motion: {
        ...props.motion, motion,
        read(second, side) {
          if (second < 3 || (second === 3 && side === "left") ||
            (second > 3.5 && second < 4) || (second === 3.5 && side === "right") ||
            (second === 4 && side === "left")) return { type: "absent" };
          return read(second, side);
        },
      },
    });
    assert.ok(result.success);
    const ram = (time: number, side: "before" | "at") => {
      const rows = result.value.sample!(time, side);
      assert.ok(!("domain" in rows));
      return [Array.from(rows[3]!), Array.from(rows[5]!)];
    };
    assert.deepEqual(ram(1.75, "at"), [[0, 2.25, 0], [0, 0, 0]]);
    assert.deepEqual(ram(2, "at"), [[0, 2, 0], [1, 1, 1]]);
    assert.deepEqual(ram(1, "before"), [[0, 3, 0], [0, 0, 0]]);
    assert.deepEqual(ram(1, "at"), [[0, 2.5, 0], [1, 1, 1]]);
    assert.deepEqual(ram(2, "before"), [[0, 2.25, 0], [0, 0, 0]]);
    assert.deepEqual(ram(0, "at"), [[0, 3, 0], [0, 0, 0]]);
  });

  test("passes the departing rig to Exchange with its attachment and reports unsupported joint visibility", async (): Promise<void> => {
    const rig = MOTION.bodies[0]!.rig;
    const model = createModel({
      rig: rig.rig,
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    model.parts[0]!.attachedBone = "ram";
    const prepared = prepareSceneModel(model);
    const instance = prepared.instantiate();
    try {
      const clip = AutoMovieRenderExport.prepareStaged({
        id: "stroke", source: ["model", model.id], model, target: instance.model,
        body: { rig }, motion: { motion: MOTION, body: 0, interval: { start: 3, end: 6 }, read },
      });
      assert.ok(clip.success, JSON.stringify(clip));
      const channels = clip.value.channels!;
      const gate = channels.findIndex(({ path }) => path === "scale");
      const slide = channels.findIndex(({ path, source }) => path === "translation" && source.at(-1) === "ram");
      assert.deepEqual(channels[gate]!.source, ["model", model.id, "joint", "frame"]);
      assert.equal(channels[gate]!.interpolation, "STEP");
      assert.equal(channels.some(({ source }) => source.includes("part")), false);
      for (const time of [3, 0, 2, 0.5, 3]) {
        const rows = clip.value.sample!(time, "at");
        assert.ok(!("domain" in rows));
        assert.deepEqual(Array.from(rows[gate]!), time >= 2 ? [0, 0, 0] : [1, 1, 1]);
        assert.deepEqual(Array.from(rows[slide]!), [0, time >= 1 ? 2 : time === 0 ? 2.5 : 2.25, 0]);
      }
      let releases: number = 0;
      const delivery = await AutoMovieExport.write({
        request: {
          type: "model", model: model.id, revision: "stroke",
          evaluation: { type: "clips", clips: [{ id: "stroke", name: "press", start: 0, end: 3 }] },
          target: { format: "glb", recipient: "glTF 2.0", extensions: [], influences: 4 },
          required: ["animation"],
          allow: [
            { feature: "geometry", loss: "approximated", source: null },
            { feature: "animation", loss: "approximated", source: null },
            { feature: "animation", loss: "baked", source: null },
          ],
          budgets: [
            { feature: "animation", metric: "position-m", maximum: 1e-6, coverage: "sampled" },
            { feature: "animation", metric: "angle-rad", maximum: 1 / 256, coverage: "sampled" },
          ],
          limits: { outputBytes: 200000, captureBytes: 1024, samples: 512 },
        },
        source: {
          acquire: (): IAutoMovieExportSource.IGeneration => ({
            revision: "stroke", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
            models: [model], clips: [clip.value], scenes: [], production: null, resources: [], outcomes: [],
            release(): void { ++releases; },
          }),
        },
      });
      assert.equal(releases, 1);
      assert.ok(delivery.success, JSON.stringify(delivery.warnings));
      assert.deepEqual(delivery.warnings?.filter(({ reason }) => reason.includes("joint takes no scale"))
        .map(({ kind, path, value }) => [kind, path, value]),
      [["binding", JSON.stringify(["model", model.id, "joint", "frame"]), "scale"]]);
    } finally {
      instance.dispose();
      prepared.dispose();
    }
  });

  test("gives no scale to a body that is there all the time", (): void => {
    const props: AutoMovieRenderExport.IStaged = press();
    const result: ReturnType<typeof AutoMovieRenderExport.prepareStaged> =
      AutoMovieRenderExport.prepareStaged({ ...props, motion: { ...props.motion, interval: { start: 2, end: 5 } }, times: [2.5] });
    assert.ok(result.success);
    assert.ok(result.value.channels!.every(({ path, times }): boolean => path !== "scale" && String(times) === "0,0.5,2,3"));
  });

  test("exports a model from a file, whose parts hang under one another and which stands in a scene", (): void => {
    const { model, target, ...props }: AutoMovieRenderExport.IStaged = press();
    const lift: THREE.Group = new THREE.Group();
    lift.position.set(0, 0, 2);
    lift.rotation.y = Math.PI / 2;
    // The stand hangs under a node of the file that no part names.
    const stand: THREE.Object3D = target.parts.get("stand")!;
    stand.position.set(1, 0, 0);
    target.object.add(lift);
    lift.add(stand);
    new THREE.Scene().add(target.object);
    const result: ReturnType<typeof AutoMovieRenderExport.prepareStaged> =
      AutoMovieRenderExport.prepareStaged({ ...props, model: { ...model, origin: "imported" }, target });
    assert.ok(result.success, JSON.stringify(result));
    const { channels, sample }: AutoMovieRenderExport.IStagedClip = result.value;
    const at: number = channels!.findIndex(({ source, path }): boolean => source.at(-1) === "stand" && path === "translation");
    const rows: ReturnType<NonNullable<typeof sample>> = sample!(0, "at");
    assert.ok(!("domain" in rows));
    // A quarter turn about +Y takes the +X of the node to -Z: 2 - 1.
    assert.ok([0, 0, 1].every((value, axis): boolean => Math.abs(rows[at]![axis]! - value) < 1e-12), String(rows[at]));
  });

  test("leaves out and names what the drawn model lacks and a second outside", (): void => {
    const { target, ...props }: AutoMovieRenderExport.IStaged = press();
    const result: ReturnType<typeof AutoMovieRenderExport.prepareStaged> = AutoMovieRenderExport.prepareStaged({
      ...props, target: { ...target, parts: new Map([["ram", target.parts.get("ram")!]]) }, times: [9],
    });
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.errors.length, 2);
    assert.deepEqual([...new Set(result.value.channels!.map(({ source }): string => source.at(-1)!))], ["ram"]);
  });

  test("lists the knots of every pass of a curve that repeats", (): void => {
    const [curve, ...others] = MOTION.curves;
    const motion: IAutoMovieStagedMotion = {
      ...MOTION, curves: [{ ...curve!, times: Float64Array.of(2, 2.5, 3), repeats: { count: 3, rise: Float64Array.of(0) } }, ...others],
    };
    assert.deepEqual(stagedSeconds(motion, 0, { start: 2, end: 4.75 }).keys, [2, 2.5, 3, 3.5, 4, 4.5, 4.75]);
    // A declared moment is a key, and one that never came is none.
    const statement = { path: ["ring"], passes: [] };
    const told: IAutoMovieStagedMotion = { ...motion, instants: [{ statement, second: 2.25 }, { statement, second: null }] };
    assert.deepEqual(stagedSeconds(told, 0, { start: 2, end: 3 }).keys, [2, 2.25, 2.5, 3]);
  });

  test("lets a body jump where it comes and goes and where two pieces do not meet, not at every knot", (): void => {
    const all = { start: 2, end: 6 };
    assert.deepEqual(stagedSeconds(MOTION, 0, all), { keys: [2, 4, 5, 6], breaks: [2, 5] });
    // The second piece begins half a metre above the end of the first.
    const [curve, ...others] = MOTION.curves;
    const torn: IAutoMovieStagedMotion = { ...MOTION, curves: [{ ...curve!, coefficients: Float64Array.of(0, -0.5, 0, 0, -0.5, 0, 0, 0) }, ...others] };
    assert.deepEqual(stagedSeconds(torn, 0, all).breaks, [2, 4, 5]);
  });

  test("lists the knots of a body and of those that hold it, and of no other", (): void => {
    const [body] = MOTION.bodies;
    const [curve, place, attitude] = MOTION.curves;
    const all = { start: 2, end: 6 };
    const motion: IAutoMovieStagedMotion = {
      ...MOTION,
      interval: all,
      curves: [
        ...[2.25, 3.25, 4.25].map((middle) => ({ ...curve!, times: Float64Array.of(2, middle, 6) })),
        place!,
        attitude!,
      ],
      // The first stands alone, the second carries the third.
      bodies: [0, 1, 2].map((number) => ({
        ...body!, exists: [all], coordinates: Int32Array.of(number),
        placements: [number === 2
          ? { type: "held", interval: all, relation: 0, body: 1, link: 1, place: 3, attitude: 4 }
          : { type: "free", interval: all, place: 3, attitude: 4 }],
      })),
    };
    assert.deepEqual([0, 1, 2].map((number) => stagedSeconds(motion, number, all).keys), [[2, 2.25, 6], [2, 3.25, 6], [2, 3.25, 4.25, 6]]);
  });
});
