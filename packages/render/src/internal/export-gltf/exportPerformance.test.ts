import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieModel,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery";
import { createModel } from "../test/engine/createModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { stageOne } from "../test/render/stageOne";

/** Metres of any drawn point. */
const BOUND: number = 0.0005;

/** A press whose ram goes 1 m down in the first second, while its lamp comes on and its stand widens to the double. */
const PRESS: IAutoMovieStagedMotion = stageOne(
  {
    links: ["frame", "ram"],
    joints: [{
      id: "ram", parent: "frame", child: "ram", frame: { position: { x: 0, y: 3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
    }],
    channels: ["lamp", "width"].map((id) => ({ id, unit: "share", range: null, rest: 0 }) as const),
  },
  [
    { times: [0, 1, 2], coefficients: [0, -1, 0, 0, -1, 0, 0, 0] },
    { times: [0, 1, 2], coefficients: [0, 1, 0, 0, 1, 0, 0, 0] },
    { times: [0, 1, 2], coefficients: [0, 1, 0, 0, 1, 0, 0, 0] },
  ],
);

function pressAt(second: number, x: number): IAutoMovieStagedSampleBody {
  const down: number = Math.min(1, second);
  return {
    type: "present", frames: Float64Array.of(x, 0, 0, 0, 0, 0, 1, x, 3 - down, 0, 0, 0, 0, 1), values: Float64Array.of(-down, down, down),
    velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
  };
}

/** Two presses of one model, of which the other one is there for the first second only, and a tube of two links that folds as it goes along. */
function perform(): Omit<AutoMovieRenderExport.IPerformance, "format" | "recipient"> {
  const box: IAutoMovieModel = createModel(null);
  const press: IAutoMovieModel = {
    ...box, id: "press",
    parts: ["stand", "ram"].map((id, i) => ({
      ...box.parts[0]!, id,
      transform: { translation: { x: 0, y: 3 * i, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    })),
    outputs: [
      { channel: "lamp", factor: 1, to: { type: "material", material: box.materials[0]!.id, property: "opacity" } },
      { channel: "width", factor: 1, to: { type: "scale", part: "stand", axis: "x" } },
    ],
  };
  const { model: tube, motion: folds } = foldStagedTube();
  const joints = [{ id: "ram", parts: ["ram"] }];
  const tubeBody: IAutoMovieStagedBody = folds.motion.bodies[0]!;
  /** The curves of the tube come behind those of the presses. */
  const before: number = PRESS.curves.length;
  return {
    id: "yard",
    motion: {
      ...PRESS,
      curves: [...PRESS.curves, ...folds.motion.curves],
      bodies: [
        { ...PRESS.bodies[0]!, id: "press" },
        { ...PRESS.bodies[0]!, id: "spare", exists: [{ start: 0, end: 1 }] },
        {
          ...tubeBody, id: "tube", coordinates: tubeBody.coordinates.map((curve): number => curve + before),
          placements: tubeBody.placements.map((one) =>
            one.type === "free" ? { ...one, place: one.place + before, attitude: one.attitude + before } : one),
        },
      ],
      orders: [{ interval: PRESS.interval, bodies: Int32Array.of(0, 1, 2) }],
    },
    read: (second, side) => ({ bodies: [
      pressAt(second, 0),
      second > 1 || (second === 1 && side === "right") ? { type: "absent" } : pressAt(second, 5),
      along(folds.read(second, side), second),
    ] }),
    subjects: [
      { body: "press", model: press, joints },
      { body: "spare", model: press, joints },
      { body: "tube", model: tube },
    ],
  };
}

/** Carry a body 1 m in each second along +Z. */
function along(sample: IAutoMovieStagedSampleBody, second: number): IAutoMovieStagedSampleBody {
  if (sample.type !== "present") return sample;
  const frames: Float64Array = sample.frames.slice();
  for (let i: number = 2; i < frames.length; i += 7) frames[i] = frames[i]! + second;
  return { ...sample, frames };
}

/** Join the files of a glTF delivery into the binary form that the loader reads from memory. */
function pack({ files }: IAutoMovieExportDelivery, format: "glb" | "gltf"): ArrayBuffer {
  assert.equal(files[0]!.name, "scene." + format);
  if (format === "glb") {
    assert.equal(files.length, 1);
    return files[0]!.bytes.slice().buffer;
  }
  const json = JSON.parse(new TextDecoder().decode(files[0]!.bytes)) as {
    buffers: { uri?: string; byteLength: number }[];
  };
  assert.equal(json.buffers.length, 1);
  assert.equal(files[1]!.name, "scene.bin");
  assert.equal(json.buffers[0]!.uri, files[1]!.name);
  assert.equal(json.buffers[0]!.byteLength, files[1]!.bytes.byteLength);
  delete json.buffers[0]!.uri;
  const text: Uint8Array = new TextEncoder().encode(JSON.stringify(json));
  const chunks: readonly (readonly [kind: number, bytes: Uint8Array, fill: number])[] = [
    [0x4e4f534a, text, 0x20], [0x004e4942, files[1]!.bytes, 0],
  ];
  const sizes: readonly number[] = chunks.map(([, bytes]): number => 4 * Math.ceil(bytes.length / 4));
  const whole: ArrayBuffer = new ArrayBuffer(12 + sizes.reduce((sum, size): number => sum + 8 + size, 0));
  const view: DataView = new DataView(whole);
  [0x46546c67, 2, whole.byteLength].forEach((value, i): void => view.setUint32(4 * i, value, true));
  let at: number = 12;
  for (const [i, [kind, bytes, fill]] of chunks.entries()) {
    view.setUint32(at, sizes[i]!, true);
    view.setUint32(at + 4, kind, true);
    new Uint8Array(whole, at + 8, sizes[i]!).fill(fill).set(bytes);
    at += 8 + sizes[i]!;
  }
  return whole;
}

function lossesOf(outcomes: readonly IAutoMovieExportOutcome[]): readonly string[] {
  return outcomes.filter(({ status }): boolean => status === "unsupported").map(({ source }): string => source.join("/"));
}

describe("AutoMovieRenderExport.performance", (): void => {
  test.each([4, 8])("shares %i cold departures across interleaved bodies despite recycled poses", (count) => {
    const performance = perform();
    const ends = Array.from({ length: count }, (_, i) => (i + 1) / count);
    const exits = [2, ...ends, ...ends, 2];
    const bodies = exits.map((end, i) => {
      const interval = { start: 0, end };
      return {
        ...PRESS.bodies[0]!, id: "p" + i, exists: [interval],
        placements: [{ ...PRESS.bodies[0]!.placements[0]!, interval }],
      };
    });
    const subjects = bodies.map(({ id }) => ({ ...performance.subjects[0]!, body: id, id }));
    subjects.push({ ...subjects[1]!, id: "copy" });
    const calls: string[] = [];
    let scratch: IAutoMovieStagedSampleBody[] = [];
    let fault = true;
    const { source, request } = AutoMovieRenderExport.performance({
      id: "presses", subjects, format: "glb", recipient: "Three r187",
      motion: {
        ...PRESS, bodies,
        orders: [{ interval: PRESS.interval, bodies: Int32Array.from(bodies.keys()) }],
      },
      read(second, side) {
        calls.push(second + " " + side);
        for (const pose of scratch) if (pose.type === "present") {
          pose.frames.fill(NaN);
          pose.values.fill(NaN);
        }
        if (fault && side === "left") throw new Error("lost departure");
        scratch = exits.map((end, i) => second > end || (second === end && side === "right")
          ? { type: "absent" } : pressAt(second, i + second));
        return { bodies: scratch };
      },
    });
    const generation = source.acquire(request);
    assert.ok(generation);
    try {
      const clip = generation.clips[0]!;
      const observe = (time: number, side: "at" | "before", expected: string[]) => {
        calls.length = 0;
        const rows = clip.sample!(time, side);
        assert.ok(!("domain" in rows));
        assert.deepEqual(calls, expected);
        for (const [slot, { id }] of subjects.entries()) {
          const i = id === "copy" ? 1 : slot;
          const end = exits[i]!;
          const held = Math.min(end, time);
          const channel = (path: string): number[] => {
            const index = clip.channels!.findIndex((item) =>
              item.source[3] === id && item.source.at(-1) === "ram" && item.path === path);
            assert.ok(index >= 0);
            return Array.from(rows[index]!);
          };
          assert.deepEqual(channel("translation"), [i + held, 3 - Math.min(held, 1), 0]);
          if (end < 2) assert.deepEqual(channel("scale"),
            time > end || (time === end && side === "at") ? [0, 0, 0] : [1, 1, 1]);
        }
      };
      assert.throws(() => clip.sample!(1.5, "at"), /lost departure/u);
      assert.deepEqual(calls, ["1.5 right", ends[0] + " left"]);
      fault = false;
      observe(1.5, "at", ["1.5 right", ...ends.map((end) => end + " left")]);
      observe(1, "before", ["1 left"]);
      observe(1, "at", ["1 right"]);
      observe(0, "at", ["0 right"]);
      observe(1.5, "at", ["1.5 right"]);
    } finally {
      generation.release();
    }
  });

  test.each(["budget", "fault"])("stops a staged delivery at the first %s refusal", async (cause) => {
    const performance = perform();
    const calls: string[] = [];
    const result = await AutoMovieRenderExport.writePerformance({
      ...performance, format: "glb", recipient: "Three r187",
      request: { surfaceTolerance: BOUND, limits: { outputBytes: 10000000, captureBytes: 10000000, samples: 1 } },
      read(second, side) {
        calls.push(second + " " + side);
        if (cause === "fault") throw new Error("lost frame");
        return performance.read(second, side);
      },
    });
    assert.deepEqual(calls, ["0 right"]);
    assert.ok(!result.success);
    const first = result.errors[0]!;
    if (cause === "budget")
      assert.deepEqual([first.kind, first.path, first.value], ["capacity", "limits.samples", 2]);
    else assert.deepEqual([first.kind, first.path, first.reason], ["binding", "delivery", "lost frame"]);
  });

  test.each(["glb", "gltf"] as const)("decodes a trimmed staged skin, attachment and sibling across absence in %s", async (format) => {
    const performance = perform();
    const tube = createSkinnedTubeModel();
    tube.parts.push({
      id: "tip", name: "tip", attachedBone: "spine", material: "tube-material",
      geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
      transform: { translation: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    });
    const exists = [{ start: 0, end: 0.5 }, { start: 1.5, end: 2 }];
    const body = performance.motion.bodies[2]!;
    const props: AutoMovieRenderExport.IPerformance = {
      ...performance, format, recipient: "Three r187", request: { surfaceTolerance: BOUND },
      interval: { start: 0.25, end: 1.75 },
      subjects: [performance.subjects[0]!, { body: "tube", model: tube }],
      motion: {
        ...performance.motion,
        bodies: [...performance.motion.bodies.slice(0, 2), {
          ...body, exists, placements: exists.map((interval) => ({ ...body.placements[0]!, interval })),
        }],
      },
      read(second, side) {
        const bodies = [...performance.read(second, side).bodies];
        if (side === "left" ? second > 0.5 && second <= 1.5 : second >= 0.5 && second < 1.5)
          bodies[2] = { type: "absent" };
        return { bodies };
      },
    };
    const written = await AutoMovieRenderExport.writePerformance(props);
    assert.ok(written.success, JSON.stringify(written.warnings));
    const address = ["scene", "yard", "placement", "tube", "joint", "hips"];
    assert.deepEqual(written.warnings?.filter(({ reason }) => reason.includes("joint takes no scale"))
      .map(({ kind, path, value }) => [kind, path, value]), [["binding", JSON.stringify(address), "scale"]]);
    // At local 1.25 the held z = 0.5 gives way to z = 1.5. The final
    // refinement midpoint rounds onto that key on the binary32 clock.
    const tie = 1.25 - 2 ** -24;
    assert.equal(Math.fround(tie), 1.25);
    assert.ok(written.warnings?.some((finding) =>
      finding.kind === "interval" && finding.value === tie &&
      finding.reason === "Time precision leaves the interpolation error unresolved."),
    JSON.stringify(written.warnings));
    const { source, request } = AutoMovieRenderExport.performance(props);
    const captured = new Map<number, number>();
    for (const times of [[1.375, 1.25], [1.25, 1.375]]) {
      const generation = source.acquire(request);
      assert.ok(generation);
      try {
        const clip = generation.clips[0]!;
        const index = clip.channels!.findIndex((channel) => channel.path === "translation" &&
          JSON.stringify(channel.source) === JSON.stringify(address));
        assert.ok(index >= 0);
        assert.ok(clip.channels![index]!.times.includes(1.25));
        const z = (time: number, side: "at" | "before"): number => {
          const rows = clip.sample!(time, side);
          assert.ok(!("domain" in rows));
          return rows[index]![2]!;
        };
        for (const time of times) {
          const actual = z(time, "at");
          assert.equal(actual, time + 0.25, JSON.stringify({ format, time, actual }));
          captured.set(time, actual);
        }
        assert.equal(z(1.25, "before"), 0.5);
        assert.equal(z(tie, "at"), 0.5);
        assert.equal(z(1.25, "at"), 1.5);
      } finally {
        generation.release();
      }
    }
    const gltf = await new GLTFLoader().parseAsync(pack(written.value, format), "");
    const node = async (...path: string[]): Promise<THREE.Object3D> => {
      const found = written.value.report.outcomes.find(({ source, feature }) =>
        (feature === "geometry" || feature === "hierarchy") &&
        source.join("/") === ["scene", "yard", "placement", ...path].join("/"));
      assert.ok(found?.destination, path.join("/"));
      return gltf.parser.getDependency("node", Number(found.destination.pointer.split("/").at(-1)));
    };
    const hips = await node("tube", "joint", "hips");
    const translation = gltf.animations[0]!.tracks.find((track) =>
      track.name === (hips.name || hips.uuid) + ".position");
    assert.ok(translation);
    const reentry = translation.times.indexOf(1.25);
    assert.ok(reentry >= 0);
    assert.equal(translation.values[3 * reentry + 2], captured.get(1.25));
    const spine = await node("tube", "joint", "spine");
    const tip = await node("tube", "part", "tip");
    const ram = await node("press", "part", "ram");
    assert.equal(tip.parent, spine);
    const skin = gltf.scene.getObjectByProperty("isSkinnedMesh", true);
    assert.ok(skin instanceof THREE.SkinnedMesh);
    assert.ok(skin.skeleton.bones.includes(spine as THREE.Bone));
    const positions = skin.geometry.getAttribute("position");
    let vertex = 0;
    while (vertex < positions.count && !(positions.getY(vertex) === 2 && positions.getX(vertex) > 0.199)) ++vertex;
    assert.ok(vertex < positions.count);
    const mixer = new THREE.AnimationMixer(gltf.scene);
    const action = mixer.clipAction(gltf.animations[0]!).setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    for (const time of [1.375, 1.25, 1.375]) {
      action.reset().play();
      mixer.setTime(time);
      gltf.scene.updateMatrixWorld(true);
      const packed = hips.getWorldPosition(new THREE.Vector3()).z;
      const staged = captured.get(time);
      assert.equal(packed, staged, JSON.stringify({ format, time, packed, staged }));
    }
    mixer.stopAllAction();
    // Joint scale is omitted. The gap keeps the outgoing pose, including its
    // rigid attachment. The independently moving press continues to descend.
    for (const second of [1.25, 1.625, 0.375, 1, 0.5, 1.5, 0.25, 1.25, 1.75]) {
      action.reset().play();
      mixer.setTime(second - 0.25);
      gltf.scene.updateMatrixWorld(true);
      const held = second >= 0.5 && second < 1.5 ? 0.5 : second;
      const angle = 140 * Math.min(held, 2 - held) * Math.PI / 180;
      const expected = new THREE.Vector3(0, 1 + Math.cos(angle), held + Math.sin(angle));
      assert.deepEqual(hips.scale.toArray(), [1, 1, 1]);
      const actual = tip.getWorldPosition(new THREE.Vector3());
      assert.ok(actual.distanceTo(expected) <= BOUND, JSON.stringify({ format, second, actual, expected }));
      const point = skin.localToWorld(skin.getVertexPosition(vertex, new THREE.Vector3()));
      expected.x = 0.2;
      assert.ok(point.distanceTo(expected) <= BOUND, JSON.stringify({ format, second, point, expected }));
      const sibling = new THREE.Vector3(0, 3 - Math.min(1, second), 0);
      const press = ram.getWorldPosition(new THREE.Vector3());
      assert.ok(press.distanceTo(sibling) <= BOUND, JSON.stringify({ format, second, press, sibling }));
    }
    mixer.stopAllAction();
  });

  test.each(["glb", "gltf"] as const)("writes every subject of a staged motion into one %s", async (format): Promise<void> => {
    const performance: ReturnType<typeof perform> = perform();
    const written: Awaited<ReturnType<typeof AutoMovieRenderExport.writePerformance>> =
      await AutoMovieRenderExport.writePerformance({ ...performance, format, recipient: "Three r187", request: { surfaceTolerance: BOUND } });
    assert.ok(written.success, JSON.stringify(written));
    const { report }: IAutoMovieExportDelivery = written.value;
    const lamps: readonly string[] = ["press", "spare"].map((name): string => `scene/yard/placement/${name}/material/mat-1/opacity`);
    assert.deepEqual(lossesOf(report.outcomes).filter((path): boolean => path.includes("/material/")), lamps);
    for (const name of ["press", "spare"])
      assert.ok(written.warnings!.some((warning: IAutoMovieExportError): boolean => JSON.stringify(warning).includes(name)), name);

    const gltf: GLTF = await new GLTFLoader().parseAsync(pack(written.value, format), "");
    assert.equal(gltf.animations.length, 1);
    const find = async (...path: readonly string[]): Promise<THREE.Object3D> => {
      const outcome: IAutoMovieExportOutcome | undefined = report.outcomes.find(({ feature, source }): boolean =>
        (feature === "geometry" || feature === "hierarchy") && source.join("/") === ["scene", "yard", "placement", ...path].join("/"));
      assert.ok(outcome?.destination, path.join("/"));
      return await gltf.parser.getDependency("node", Number(outcome.destination.pointer.split("/").at(-1))) as THREE.Object3D;
    };
    const [stand, ram, spare, hips, spine]: readonly THREE.Object3D[] = await Promise.all([
      find("press", "part", "stand"), find("press", "part", "ram"), find("spare", "part", "ram"),
      find("tube", "joint", "hips"), find("tube", "joint", "spine"),
    ]);
    const mixer: THREE.AnimationMixer = new THREE.AnimationMixer(gltf.scene);
    const action: THREE.AnimationAction = mixer.clipAction(gltf.animations[0]!).setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    for (const second of [0, 0.31, 0.5, 0.97, 1.03, 1.37, 1.91, 2]) {
      action.reset().play();
      mixer.setTime(second);
      gltf.scene.updateMatrixWorld(true);
      const close = (object: THREE.Object3D, inside: THREE.Vector3, x: number, y: number, z: number): void => {
        const { x: a, y: b, z: c }: THREE.Vector3 = object.localToWorld(inside.clone());
        const miss: number = AutoMovieGeometryMath.hypot(a - x, b - y, c - z);
        assert.ok(miss <= BOUND, `${object.name} is ${miss} m off at ${second} s.`);
      };
      const down: number = Math.min(1, second);
      close(ram!, new THREE.Vector3(), 0, 3 - down, 0);
      // The stand grows from its middle to both sides.
      close(stand!, new THREE.Vector3(0.2, 0, 0), 0.2 * (1 + down), 0, 0);
      if (second < 1) close(spare!, new THREE.Vector3(), 5, 3 - down, 0);
      // Three's matrix decomposition substitutes unit scale for a singular transform.
      else assert.ok(new THREE.Vector3().setFromMatrixScale(spare!.matrixWorld).length() < 1e-6, "The spare press is gone.");
      const { bodies } = performance.read(second, second === 2 ? "left" : "right");
      const tube: IAutoMovieStagedSampleBody = bodies[2]!;
      assert.ok(tube.type === "present");
      for (const [link, object] of [hips!, spine!].entries()) {
        // A point at 1 m along the link shows its turn as well.
        const tip: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
          .applyQuaternion(new THREE.Quaternion().fromArray(tube.frames, 7 * link + 3))
          .add(new THREE.Vector3().fromArray(tube.frames, 7 * link));
        close(object, new THREE.Vector3(0, 1, 0), tip.x, tip.y, tip.z);
      }
    }
    mixer.stopAllAction();
  });

  test("releases a captured generation once when reading its outcomes fails", () => {
    const primary = new Error("outcomes");
    const cleanup = new Error("release");
    const outcomes: IAutoMovieExportOutcome[] = [];
    Object.defineProperty(outcomes, Symbol.iterator, {
      value: (): never => { throw primary; },
    });
    let releases = 0;
    const { source, request } = AutoMovieRenderExport.performance({
      id: "single", motion: PRESS, subjects: [{ body: "body", model: createModel(null) }],
      read: (second) => ({ bodies: [pressAt(second, 0)] }),
      format: "glb", recipient: "Three r187",
      generation: {
        outcomes,
        release(): void {
          ++releases;
          throw cleanup;
        },
      },
    });
    assert.throws(() => source.acquire(request), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [primary, cleanup]);
      return true;
    });
    assert.equal(releases, 1);
  });

  test("names what it goes on without and reads the motion once for each sample", async (): Promise<void> => {
    const performance: ReturnType<typeof perform> = perform();
    const asked: string[] = [];
    const [press, ...others] = performance.subjects;
    const { request, source }: AutoMovieExport.IProps = AutoMovieRenderExport.performance({
      ...performance,
      read: (second, side) => {
        asked.push(`${second} ${side}`);
        return performance.read(second, side);
      },
      subjects: [press!, press!, { ...press!, body: "nobody" }, ...others],
      times: [0.25, 9],
      format: "glb",
      recipient: "Three r187",
    });
    assert.deepEqual(asked, [], "Stating the delivery reads nothing.");
    const errors: IAutoMovieExportError[] = [];
    const generation: ReturnType<typeof source.acquire> = source.acquire(request, (error): void => void errors.push(error));
    assert.ok(generation);
    assert.deepEqual(errors.map(({ path, value }) => [path, value]), [
      ["subjects[1].id", "press"], ["subjects[2].body", "nobody"], ["times", 9],
    ]);
    const [clip, ...more] = generation.clips;
    assert.equal(more.length, 0);
    assert.ok(clip!.channels!.every(({ times }): boolean => times.includes(0.25)));
    asked.length = 0;
    const rows: ReturnType<NonNullable<NonNullable<typeof clip>["sample"]>> = clip!.sample!(0.5, "at");
    assert.ok(!("domain" in rows));
    assert.equal(rows.length, clip!.channels!.length);
    assert.deepEqual(asked, ["0.5 right"]);
    const sample = (time: number, side: "at" | "before", calls: string[]) => {
      asked.length = 0;
      const observed = clip!.sample!(time, side);
      assert.ok(!("domain" in observed));
      assert.deepEqual(asked, calls);
      const row = (name: string, path: string) => {
        const index = clip!.channels!.findIndex((channel) => channel.source[3] === name &&
          channel.source.at(-1) === (name === "tube" ? "hips" : "ram") && channel.path === path);
        assert.ok(index >= 0);
        return Array.from(observed[index]!);
      };
      assert.deepEqual(row("tube", "translation"), [0, 0, time]);
      assert.deepEqual(row("spare", "translation"), [5, 3 - Math.min(time, 1), 0]);
      assert.deepEqual(row("spare", "scale"), time > 1 || (time === 1 && side === "at")
        ? [0, 0, 0] : [1, 1, 1]);
    };
    sample(1.5, "at", ["1.5 right", "1 left"]);
    sample(1, "at", ["1 right"]);
    sample(1, "before", ["1 left"]);
    sample(0.5, "at", ["0.5 right"]);
    sample(1.5, "at", ["1.5 right"]);
    generation.release();
    const fresh = source.acquire(request);
    assert.ok(fresh);
    try {
      asked.length = 0;
      const joined = fresh.clips[0]!;
      const gate = joined.channels!.findIndex(({ source, path }) =>
        source[3] === "spare" && source.at(-1) === "ram" && path === "scale");
      assert.ok(gate >= 0);
      const before = joined.sample!(1, "before");
      assert.ok(!("domain" in before));
      assert.deepEqual(Array.from(before[gate]!), [1, 1, 1]);
      const after = joined.sample!(1.5, "at");
      assert.ok(!("domain" in after));
      assert.deepEqual(Array.from(after[gate]!), [0, 0, 0]);
      assert.deepEqual(asked, ["1 left", "1.5 right"]);
    } finally {
      fresh.release();
    }
  });
});
