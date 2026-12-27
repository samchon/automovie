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
function pack({ files }: IAutoMovieExportDelivery): ArrayBuffer {
  if (files.length === 1) return files[0]!.bytes.slice().buffer;
  const json = JSON.parse(new TextDecoder().decode(files[0]!.bytes)) as { buffers: { uri?: string }[] };
  assert.equal(json.buffers.length, 1);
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

    const gltf: GLTF = await new GLTFLoader().parseAsync(pack(written.value), "");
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
    generation.release();
  });
});
