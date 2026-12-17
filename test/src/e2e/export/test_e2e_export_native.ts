import type { IAutoMovieExportFile } from "@automovie/interface";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import type { IExportOptics } from "./IExportOptics";
import { createExportCard } from "./createExportCard";
import { createExportOptics } from "./createExportOptics";
import { createExportRig } from "./createExportRig";
import { createExportTimeline } from "./createExportTimeline";
import { createExportVehicle } from "./createExportVehicle";
import { damageExportFiles } from "./damageExportFiles";
import { verifyExportOptics } from "./verifyExportOptics";

/** Observe the actual importers after moving the file set out of its original directory. */
export async function test_e2e_export_native(): Promise<void> {
  const blender: string | undefined = process.env.AUTOMOVIE_BLENDER;
  const godot: string | undefined = process.env.AUTOMOVIE_GODOT;
  assert.ok(blender && godot, "Both pinned importers are required.");
  const validator: IValidator = createRequire(__filename)("gltf-validator");
  for (const format of ["gltf", "glb"] as const) {
    await inspectTimeline(format, blender, godot, validator);
    await inspectOptics(format, blender, godot, validator);
    for (
      const kind of
      ["part", "skeleton", "eight", "turn", "rest", "expression", "vehicle"] as const
    )
      await inspectRig(format, kind, blender, godot, validator);
    const start: number = performance.now();
    const files: readonly IAutoMovieExportFile[] = await createExportCard(
      format,
      "Blender 5.2.6 and Godot 4.8",
    );
    const elapsed: number = performance.now() - start;
    const bytes: number = files.reduce(
      (sum: number, file: IAutoMovieExportFile): number => sum + file.bytes.byteLength,
      0,
    );
    assert.ok(bytes <= 65536);
    const root: string = await mkdtemp(
      path.join(tmpdir(), "automovie-recipient-"),
    );
    const moved: string = root + "-moved";
    let directory: string = root;
    try {
      for (const file of files) {
        assert.equal(file.name, path.basename(file.name));
        await writeFile(path.join(root, file.name), file.bytes, { flag: "wx" });
        console.log(
          file.name,
          file.bytes.length,
          createHash("sha256").update(file.bytes).digest("hex"),
        );
      }
      await rename(root, moved);
      directory = moved;
      const main: string = path.join(moved, files[0]!.name);
      const validated: IValidation = await validator.validateBytes(
        await readFile(main),
        {
          uri: files[0]!.name,
          maxIssues: 0,
          writeTimestamp: false,
          async externalResourceFunction(uri: string): Promise<Uint8Array> {
            assert.ok(
              files.some(
                (file: IAutoMovieExportFile): boolean => file.name === uri,
              ),
            );
            return readFile(path.join(moved, uri));
          },
        },
      );
      assert.equal(validated.issues.truncated, false);
      assert.equal(validated.issues.numErrors, 0, JSON.stringify(validated));
      assert.equal(validated.issues.numWarnings, 0, JSON.stringify(validated));
      const author: IBlender = JSON.parse(await observe(blender, [
        "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
        "--python", path.join(__dirname, "inspect_blender.py"), "--", main,
      ], moved));
      const runtime: IGodot<IGodotMesh> = await observeGodot(
        godot,
        moved,
        [main],
        [],
      );
      assert.deepEqual(author.version, [5, 2, 6]);
      assert.equal(author.meshes.length, 1);
      const surface: IBlenderMesh = author.meshes[0]!;
      const card: IGodotMesh = runtime.meshes[0]!;
      assert.equal(surface.backfaceCulling, false);
      assert.deepEqual(surface.thresholds, [0.5]);
      verifyImages(surface);
      for (const image of surface.images) {
        assert.deepEqual(image.size, [2, 2]);
        // Blender exposes pixels from the bottom row. The 8-bit alpha
        // channel is linear even when the RGB channels use sRGB.
        assert.deepEqual(
          image.alpha.map((a: number): number => Math.round(a * 255)),
          [255, 0, 127, 128],
        );
      }
      assert.equal(runtime.images, 1);
      assert.equal(card.cull, 2);
      assert.equal(card.transparency, 2);
      assert.equal(card.cutoff, 0.5);
      assert.equal(card.metallic, 0.5);
      assert.equal(card.roughness, 0.25);
      assert.equal(card.metallicChannel, 2);
      assert.equal(card.roughnessChannel, 1);
      for (const mesh of [surface, card]) {
        assert.equal(mesh.faces, 2);
        assert.equal(mesh.vertices.length, 4);
        const corners: Set<string> = new Set();
        for (const [x, y, z] of mesh.vertices) {
          const vertical: number = mesh === surface ? z : y;
          const depth: number = mesh === surface ? y : z;
          assert.equal(Math.abs(depth), 0);
          corners.add(`${x},${vertical}`);
        }
        assert.deepEqual(corners, new Set(["-1,-1", "-1,1", "1,-1", "1,1"]));
      }
      for (const file of damageExportFiles(files, "images"))
        await writeFile(path.join(moved, file.name), file.bytes);
      const damaged: IBlender = JSON.parse(await observe(blender, [
        "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
        "--python", path.join(__dirname, "inspect_blender.py"), "--", main,
      ], moved));
      assert.equal(damaged.meshes.length, 1);
      assert.throws(
        (): void => verifyImages(damaged.meshes[0]!),
        /missing image bindings/u,
      );
      console.log({
        format,
        elapsed,
        bytes,
        processPeakKiB: process.resourceUsage().maxRSS,
        blender: author.version,
        godot: runtime.version,
      });
    } finally {
      await rm(directory, { recursive: true });
    }
  }
}

interface IValidator {
  validateBytes(
    bytes: Uint8Array,
    options: IValidationOptions,
  ): Promise<IValidation>;
}

interface IValidationOptions {
  uri: string;
  maxIssues: number;
  writeTimestamp: boolean;
  externalResourceFunction(uri: string): Promise<Uint8Array>;
}

interface IValidation {
  issues: Record<"numErrors" | "numWarnings", number> & Record<"truncated", boolean>;
}

interface IMesh {
  vertices: number[][];
  faces: number;
}

interface IBlenderMesh extends IMesh {
  thresholds: number[];
  backfaceCulling: boolean;
  images: Record<"size" | "alpha", number[]>[];
}

interface IGodotMesh extends IMesh {
  cutoff: number;
  transparency: number;
  cull: number;
  metallic: number;
  roughness: number;
  metallicChannel: number;
  roughnessChannel: number;
}

interface IBlender {
  version: number[];
  meshes: IBlenderMesh[];
}

interface IOptics {
  screen: [number, number];
  portrait: [number, number];
  light: [number, number, number];
  energy: number;
  color: [number, number, number];
  cutoff: number | null;
  clip: [number, number];
}

interface IGodot<T, O = IOptics> {
  optics: O[];
  version: string;
  editor: boolean;
  parsedMeshes: number;
  classes: string[];
  animations: string[];
  images: number;
  meshes: T[];
}

interface IRig {
  poses: number[][][];
  groups: number;
  faces: number;
}

interface IBlenderRig {
  fps: number;
  base: number;
  actionRanges: number[][];
  slots: string[];
  meshes: (IRig & { weights: number[][] })[];
}

interface IDefaultShape {
  weight: number;
  vertices: number[][];
}

interface IBlenderRest {
  meshes: IDefaultShape[];
  actionRanges: number[][];
}

interface IGodotRest extends IDefaultShape {
  restored: number[][];
}

interface IBlenderVehicle {
  meshes: number[][][];
}

interface IGodotRig extends IMesh {
  shapes: { normalized: boolean; mixes: number[][][] }[];
  groups: number;
  palettes: number[][][][];
  packedWeights: number[];
  bones: number[];
}

/** Inspect relocated skeletal, part-skinned and articulated deliveries. */
async function inspectRig(
  format: "glb" | "gltf",
  kind: "part" | "skeleton" | "eight" | "turn" | "rest" | "expression" | "vehicle",
  blender: string,
  godot: string,
  validator: IValidator,
): Promise<void> {
  let delivery: Awaited<ReturnType<typeof createExportVehicle>> | undefined;
  let files: readonly IAutoMovieExportFile[];
  if (kind === "vehicle") {
    delivery = await createExportVehicle(format);
    files = delivery.files;
  } else files = await createExportRig(format, kind);
  const eight: boolean = kind === "eight";
  const root: string = await mkdtemp(
    path.join(tmpdir(), "automovie-export-rig-"),
  );
  let directory: string = root;
  try {
    for (const file of files) {
      assert.equal(path.basename(file.name), file.name);
      await writeFile(path.join(root, file.name), file.bytes, { flag: "wx" });
      console.log(
        file.name,
        file.bytes.length,
        createHash("sha256").update(file.bytes).digest("hex"),
      );
    }
    await rename(root, root + "-moved");
    directory = root + "-moved";
    const main: string = path.join(directory, files[0]!.name);
    const bytes: Buffer = await readFile(main);
    const validated: IValidation = await validator.validateBytes(bytes, {
      uri: files[0]!.name,
      maxIssues: 0,
      writeTimestamp: false,
      async externalResourceFunction(uri: string): Promise<Uint8Array> {
        assert.equal(uri, "scene.bin");
        return readFile(path.join(directory, uri));
      },
    });
    assert.equal(validated.issues.truncated, false);
    assert.equal(
      validated.issues.numErrors + validated.issues.numWarnings,
      0,
      JSON.stringify(validated),
    );
    if (kind === "expression" || kind === "rest") {
      const json: IExpressionAsset = JSON.parse(
        main.endsWith(".glb")
          ? bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12))
          : bytes.toString("utf8"),
      );
      const position: number = json.meshes[0]!.primitives[0]!.targets[0]!.POSITION;
      assert.equal(json.accessors[position]!.sparse?.count, 1);
      const defaults: number[] | undefined =
        json.nodes.find(
          (node: IExpressionAsset["nodes"][number]): boolean => node.mesh === 0,
        )?.weights;
      assert.ok(defaults);
      assert.deepEqual(defaults, [0.75]);
      if (kind === "rest") {
        await inspectDefaults(defaults[0]!);
        return;
      }
    }
    if (delivery) {
      const args: string[] = [main, "vehicle"];
      const author: IBlenderVehicle = JSON.parse(await observe(blender, [
        "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
        "--python", path.join(__dirname, "inspect_blender.py"), "--", ...args,
      ], directory));
      const runtime: IGodot<number[][]> = await observeGodot(
        godot,
        directory,
        args,
        ["roll"],
        delivery.parts,
      );
      verifyRoll(author.meshes, delivery, true);
      verifyRoll(runtime.meshes, delivery, false);
      return;
    }
    async function inspectDefaults(weight: number): Promise<void> {
      const author: IBlenderRest = JSON.parse(await observe(blender, [
        "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
        "--python", path.join(__dirname, "inspect_blender.py"), "--", main, "rest",
      ], directory));
      assert.deepEqual(author.actionRanges, []);
      assert.equal(author.meshes.length, 1);
      assert.equal(author.meshes[0]!.weight, 0.75);
      // A 0.5 m delta at 3/4 weight moves only the outermost vertex by 3/8 m.
      assert.equal(
        Math.max(
          ...author.meshes[0]!.vertices.map(([x]: number[]): number => x!),
        ),
        1.375,
      );
      // Stock Godot 4.8 leaves node defaults unapplied. Measure the loss before
      // restoring the serialized value on the same native instance.
      const runtime: IGodot<IGodotRest> = await observeGodot(
        godot,
        directory,
        [main, "rest", String(weight)],
        [],
      );
      const shape: IGodotRest = runtime.meshes[0]!;
      assert.equal(shape.weight, 0);
      assert.equal(
        Math.max(...shape.vertices.map(([x]: number[]): number => x!)),
        1,
      );
      assert.equal(
        Math.max(...shape.restored.map(([x]: number[]): number => x!)),
        1.375,
      );
      console.log({
        format,
        importedWeight: shape.weight,
        restoredWeight: weight,
      });
    }
    const author: IBlenderRig = JSON.parse(await observe(blender, [
      "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
      "--python", path.join(__dirname, "inspect_blender.py"), "--", main,
    ], directory));
    const runtime: IGodot<IGodotRig> = await observeGodot(
      godot,
      directory,
      [main],
      ["slide"],
    );
    assert.equal(author.meshes.length, 1);
    const data: IGodotRig = runtime.meshes[0]!;
    assert.equal(author.fps, 24);
    assert.equal(author.base, 1);
    verifyPlaybackRate(author);
    if (kind === "expression") {
      assert.equal(author.slots.length, 2);
      assert.deepEqual(new Set(author.slots), new Set(["KEY", "OBJECT"]));
    }
    const slots: number = eight ? 8 : 4;
    if (eight) {
      assert.equal(author.meshes[0]!.weights.length, 3);
      for (const weights of author.meshes[0]!.weights)
        assert.deepEqual(weights, [1 / 16, 1 / 16, 1 / 16, 1 / 16, 1 / 16, 1 / 16, 1 / 16, 9 / 16]);
      // Blender 5.2.6 imports a node key at seconds * fps * fps_base.
      // At NTSC playback the same instant is seconds * fps / fps_base.
      // Expose this recipient error separately from the base-one pose gate.
      const fractional: IBlenderRig = JSON.parse(await observe(blender, [
        "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
        "--python", path.join(__dirname, "inspect_blender.py"), "--", main, "1.001",
      ], directory));
      assert.equal(fractional.fps, 24);
      assert.equal(fractional.base, Math.fround(1.001));
      const importedEnd: number = Math.fround(24 * fractional.base);
      const playbackEnd: number = 24 / fractional.base;
      assert.deepEqual(fractional.actionRanges, [[0, importedEnd]]);
      assert.ok(importedEnd > playbackEnd);
      assert.throws(
        (): void => verifyPlaybackRate(fractional),
        /one-second playback/u,
      );
      console.log({
        importedEnd,
        playbackEnd,
        driftFrames: importedEnd - playbackEnd,
      });
    }
    verifyRig(data);
    if (kind === "skeleton" || eight) {
      for (const file of damageExportFiles(files, eight ? "weights" : "bind"))
        await writeFile(path.join(directory, file.name), file.bytes);
      const negative: IValidation = await validator.validateBytes(
        await readFile(main),
        {
          uri: files[0]!.name,
          maxIssues: 0,
          writeTimestamp: false,
          async externalResourceFunction(uri: string): Promise<Uint8Array> {
            assert.equal(uri, "scene.bin");
            return readFile(path.join(directory, uri));
          },
        },
      );
      assert.equal(negative.issues.truncated, false);
      assert.equal(
        negative.issues.numErrors + negative.issues.numWarnings,
        0,
        JSON.stringify(negative),
      );
      const damaged: IGodot<IGodotRig> = await observeGodot(
        godot,
        directory,
        [main],
        ["slide"],
      );
      assert.throws(
        (): void => verifyRig(damaged.meshes[0]!),
        eight ? /influence width/u : /posed vertex/u,
      );
    }

    function verifyRig(data: IGodotRig): void {
      assert.equal(data.bones.length, 3 * slots, "influence width");
      assert.equal(data.packedWeights.length, 3 * slots);
      const used: Set<number> = new Set();
      const edit: boolean = kind === "expression";
      assert.equal(data.shapes.length, edit ? 1 : 0);
      assert.equal(data.palettes.length, 3);
      const frames: number[][][][] = data.palettes.slice();
      if (edit) {
        const shape: IGodotRig["shapes"][number] = data.shapes[0]!;
        assert.ok(shape.normalized);
        assert.equal(shape.mixes.length, 4);
        for (const mix of shape.mixes)
          assert.equal(mix.length, data.vertices.length);
        frames.push(data.palettes[2]!);
      }
      const rig: IRig = {
        groups: data.groups, faces: data.faces,
        poses: frames.map((palette: number[][][], frame: number): number[][] => data.vertices.map((
          point: number[],
          vertex: number,
        ): number[] => {
          // Godot baked the edited surface in bind space before skinning.
          if (edit) point = data.shapes[0]!.mixes[frame]![vertex]!;
          const result: number[] = [0, 0, 0];
          const contributing: Set<number> = new Set();
          let sum: number = 0;
          for (
            let slot: number = vertex * slots;
            slot < (vertex + 1) * slots;
            ++slot
          ) {
            const packed: number = data.packedWeights[slot]!;
            if (packed === 0) continue;
            if (eight) assert.ok(packed === 4095 || packed === 36863);
            else assert.equal(packed, 65535);
            sum += packed;
            const weight: number = packed / 65535;
            const bind: number = data.bones[slot]!;
            contributing.add(bind);
            used.add(bind);
            const matrix: number[][] = palette[bind]!;
            for (let axis: number = 0; axis < 3; ++axis)
              result[axis] = result[axis]! + weight * (matrix[0]![axis]! * point[0]! + matrix[1]![axis]! * point[1]!
                + matrix[2]![axis]! * point[2]! + matrix[3]![axis]!);
          }
          assert.equal(contributing.size, eight ? 8 : 1);
          assert.equal(sum, eight ? 7 * 4095 + 36863 : 65535);
          return result;
        })),
      };
      assert.deepEqual(
        used,
        new Set(eight ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1]),
      );
      for (const imported of [author.meshes[0]!, rig]) {
        assert.equal(imported.groups, eight ? 8 : 2);
        assert.equal(imported.faces, 1);
        assert.equal(imported.poses.length, edit ? 4 : 3);
        for (const [frame, vertices] of imported.poses.entries()) {
          // The second vertex starts one metre left and below its pivot.
          // At 45 degrees that vector points down with length sqrt(2).
          // Eight binary32 ULPs at the 2 m bind coordinate cover the basis
          // conversion, parent transform, inverse bind and final point product.
          const limit: number = 8 / 4194304;
          assert.equal(vertices.length, 3);
          const remaining: number[][] = vertices.slice();
          const angle: number = (Math.PI - 0.0002) * frame / 2;
          // Half of the 0.5 m local X displacement becomes +0.25 m in world Y
          // after the final quarter turn. The root-bound vertices stay fixed.
          const moving: [number, number] = frame === 3
            ? [4, 0.25]
            : kind === "turn"
              ? [
                  2 + frame / 2 - Math.cos(angle) + Math.sin(angle),
                  1 - Math.sin(angle) - Math.cos(angle),
                ]
              : frame === 0
                ? [1, 0]
                : frame === 1
                  ? [2.5, 1 - Math.SQRT2]
                  : [4, 0];
          // The opening 1/8 m offset halves at 45 degrees and vanishes at 90.
          if (edit && frame === 0) moving[0] += 1 / 8;
          if (edit && frame === 1) {
            moving[0] += Math.SQRT1_2 / 16;
            moving[1] += Math.SQRT1_2 / 16;
          }
          // Godot truncates each skin weight to UNORM16 independently. The
          // second bank contributes the only translation, without renormalizing.
          const total: number = imported === rig
            ? (7 * 4095 + 36863) / 65535
            : 1;
          const shift: number = (imported === rig ? 36863 / 65535 : 9 / 16) * frame /
            2;
          const expected: [number, number][] = eight
            ? [
                [shift, 0],
                [total + shift, 0],
                [shift, total],
              ]
            : [[0, 0], moving, [0, 1]];
          for (const [x, y] of expected) {
            const index: number = remaining.findIndex((
              [a, b, c]: number[],
            ): boolean =>
              Math.hypot(a! - x, b! - (imported === rig ? y : 0), c! - (imported === rig ? 0 : y)) <= limit);
            assert.ok(
              index >= 0,
              "posed vertex " + JSON.stringify({ frame, x, y, vertices }),
            );
            remaining.splice(index, 1);
          }
        }
      }
    }
  } finally {
    await rm(directory, { recursive: true });
  }
}

/** Track every carried centre and measure tyre and hub rotation independently of node order. */
function verifyRoll(
  meshes: number[][][],
  { parts, chassis }: Awaited<ReturnType<typeof createExportVehicle>>,
  blender: boolean,
): void {
  assert.equal(meshes.length, parts);
  const radius: number = chassis.wheels[0]!.radius;
  // Eight binary32 steps at two metres cover interpolation and world composition.
  const limit: number = 8 * 2 ** -22;
  const rolling: Set<string> = new Set();
  for (const frames of meshes) {
    assert.equal(frames.length, 3);
    const initial: number[] = frames[0]!;
    const x: number = initial[0]!;
    const y: number = blender ? initial[2]! : initial[1]!;
    const z: number = blender ? -initial[1]! : initial[2]!;
    const side: number = Math.sign(x);
    const wheel: boolean = Math.abs(Math.abs(x) - chassis.track / 2) <= limit;
    const axle: boolean = Math.abs(y - radius) <= limit &&
      Math.abs(Math.abs(z) - chassis.wheelbase / 2) <= limit;
    const hub: boolean = axle && Math.abs(x) > chassis.track / 2 + limit;
    if (axle && (wheel ||
      hub))
      rolling.add([side, Math.sign(z), wheel].join("/"));
    for (const [index, sample] of frames.entries()) {
      const angle: number = index * Math.PI / 4;
      const forward: number = z + radius * angle;
      assert.ok(Math.hypot(sample[0]! - x, sample[1]! - (blender ? -forward : y),
        sample[2]! - (blender ? y : forward)) <= limit, JSON.stringify(frames));
      if (!axle || !(wheel || hub)) continue;
      // The cylinder's local X points down on the left and up on the right.
      // A hub starts upright on local Y. Both turn about the world X axle.
      const offset: number = wheel ? 3 : 6;
      const sign: number = wheel ? -side : 1;
      const up: number = sign * Math.cos(angle);
      const depth: number = sign * Math.sin(angle);
      assert.ok(Math.hypot(sample[offset]!, sample[offset + 1]! - (blender ? -depth : up),
        sample[offset + 2]! - (blender ? up : depth)) <= limit, JSON.stringify(frames));
    }
  }
  assert.equal(rolling.size, 8);
}

function verifyPlaybackRate(rig: IBlenderRig): void {
  assert.deepEqual(
    rig.actionRanges,
    [[0, Math.fround(rig.fps / rig.base)]],
    "one-second playback",
  );
}

function verifyImages(mesh: IBlenderMesh): void {
  assert.ok(mesh.images.length >= 2, "missing image bindings");
}

interface IExportShot {
  camera: string;
  asset: string;
  start: number;
  end: number;
  origin: number;
  offset: number;
  begin: number;
  last: number;
}

interface IExportTimeline {
  version: number;
  interval: string;
  terminal: string;
  frameRate: { numerator: number; denominator: number };
  shots: IExportShot[];
}

interface IExpressionAsset {
  nodes: { mesh?: number; weights?: number[] }[];
  meshes: { primitives: { targets: { POSITION: number }[] }[] }[];
  accessors: { sparse?: { count: number } }[];
}

interface IStepAsset {
  nodes: { camera?: number }[];
  animations: { samplers: { interpolation: string; input: number }[] }[];
  accessors: { count: number }[];
}

/** Seek both native importers using only the relocated manifest's cut and clock. */
async function inspectTimeline(
  format: "gltf" | "glb",
  blender: string,
  godot: string,
  validator: IValidator,
): Promise<void> {
  const files: readonly IAutoMovieExportFile[] = await createExportTimeline(
    format,
  );
  const assets: string[] = ["shot-1/scene." + format, "shot-5/scene." + format];
  const root: string = await mkdtemp(path.join(tmpdir(), "automovie-ntsc-"));
  let directory: string = root;
  try {
    assert.deepEqual(
      new Set(files.map((entry: IAutoMovieExportFile): string => entry.name)),
      new Set([
        ...assets,
        ...(format === "gltf" ? ["shot-1/scene.bin", "shot-5/scene.bin"] : []),
        "timeline.json",
      ]),
    );
    for (const file of files) {
      const target: string = path.join(root, file.name);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, file.bytes, { flag: "wx" });
    }
    await rename(root, root + "-moved");
    directory = root + "-moved";
    const timeline: IExportTimeline = JSON.parse(
      await readFile(path.join(directory, "timeline.json"), "utf8"),
    );
    assert.equal(timeline.version, 1);
    assert.equal(timeline.interval, "half-open");
    assert.equal(timeline.terminal, "hold-last-frame");
    assert.deepEqual(timeline.frameRate, {
      numerator: 24000,
      denominator: 1001,
    });
    const fps: number = timeline.frameRate.numerator /
      timeline.frameRate.denominator;
    const samples: Map<string, [number[], number[]]> = new Map();
    for (const shot of timeline.shots) {
      assert.ok(assets.includes(shot.asset));
      assert.equal(shot.begin, (shot.start - shot.origin) / fps);
      assert.equal(shot.last, (shot.end - 1 - shot.origin) / fps);
      const main: string = path.join(directory, shot.asset);
      const bytes: Buffer = await readFile(main);
      const validation: IValidation = await validator.validateBytes(bytes, {
        uri: path.basename(shot.asset),
        maxIssues: 0,
        writeTimestamp: false,
        async externalResourceFunction(uri: string): Promise<Uint8Array> {
          assert.ok(format === "gltf" && uri === "scene.bin", uri);
          return readFile(path.join(path.dirname(main), uri));
        },
      });
      assert.equal(validation.issues.truncated, false);
      assert.equal(
        validation.issues.numErrors + validation.issues.numWarnings,
        0,
        JSON.stringify(validation),
      );
      const json: IStepAsset = JSON.parse(
        format === "glb"
          ? bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12))
          : bytes.toString("utf8"),
      );
      const camera: number = json.nodes.findIndex(
        (node: IStepAsset["nodes"][number]): boolean => node.camera === 0,
      );
      assert.ok(camera >= 0);
      assert.equal(shot.camera, "/nodes/" + camera);
      for (const sampler of json.animations[0]!.samplers) {
        assert.equal(sampler.interpolation, "STEP");
        assert.equal(json.accessors[sampler.input]!.count, 1);
      }
      const seeks: string[] = [
        main,
        "timeline",
        "0",
        String(shot.last - shot.begin),
      ];
      const author: { meshes: number[][]; optics: IOptics[] } = JSON.parse(await observe(blender, [
        "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
        "--python", path.join(__dirname, "inspect_blender.py"), "--", ...seeks,
      ], directory));
      const runtime: IGodot<number[]> = await observeGodot(
        godot,
        directory,
        seeks,
        ["take"],
      );
      assert.equal(author.meshes.length, 1);
      // At two metres the 60-degree frustum is 4/sqrt(3) metres high.
      // The marker is half a metre below the axis and one metre to either side.
      const first: boolean = shot.asset === assets[0];
      const v: number = 0.5 - Math.sqrt(3) / 8;
      for (const reader of [author, runtime]) {
        assert.equal(reader.optics.length, 2);
        for (const sample of reader.optics) {
          for (
            const [[x, y], width, height] of
            [
              [sample.screen, 1024, 512],
              [sample.portrait, 512, 1024],
            ] as const
          ) {
            const u: number = 0.5 +
              (first ? 1 : -1) * Math.sqrt(3) * height / (4 *
              width);
            // Allow binary32 projection rounding within 1/512 pixel on either viewport.
            assert.ok(
              Math.abs((reader === author ? x * width : x) - u * width) <= 1 / 512,
              JSON.stringify(sample),
            );
            assert.ok(
              Math.abs((reader === author ? y * height : height - y) - v * height) <= 1 / 512,
              JSON.stringify(sample),
            );
          }
          assert.equal(Math.fround(sample.clip[0]), Math.fround(0.1));
          assert.equal(sample.clip[1], 100);
          // Blender maps Y-up to Z-up. Godot keeps the source axes.
          assert.deepEqual(
            sample.light,
            reader === author ? [first ? 3 : 7, -1, 3] : [first ? 3 : 7, 3, 1],
          );
          // Blender 5.2.6 calc_energy_pointlike uses 683 lm/W and the sphere's
          // solid angle. Godot 4.8 GLTFLight::to_node caps unbounded range.
          assert.equal(
            Math.fround(sample.energy),
            reader === author ? Math.fround(30 * 4 * Math.PI / 683) : 30,
          );
          assert.equal(sample.cutoff, reader === author ? null : 4096);
          // Eight binary32 steps at unity cover Godot's linear/sRGB round trip.
          for (const [channel, expected] of [1, 0.5, 0.25].entries())
            assert.ok(Math.abs(sample.color[channel]! - expected) <= 8 * 2 ** -23, JSON.stringify(sample));
        }
      }
      samples.set(shot.asset, [author.meshes[0]!, runtime.meshes[0]!]);
    }
    assert.equal(samples.size, 2);
    for (const reader of [0, 1] as const) {
      function verify(shots: IExportShot[]): void {
        const replay: number[] = [];
        for (const frame of [3, 4, 5, 6]) {
          const owners: IExportShot[] = shots.filter((
            shot: IExportShot,
          ): boolean =>
            shot.start <= frame && frame < shot.end);
          assert.equal(owners.length, 1);
          const shot: IExportShot = owners[0]!;
          assert.equal(shot.offset, shot.start - 3);
          const values: number[] = samples.get(shot.asset)![reader];
          assert.equal(values.length, 2);
          replay.push(values[Math.min(frame - shot.start, values.length - 1)]!);
        }
        assert.deepEqual(replay, [3, 3, 7, 7], "native cut replay");
      }
      verify(timeline.shots);
      const shifted: IExportShot[] = structuredClone(timeline.shots);
      shifted[0]!.end--;
      shifted[1]!.start--;
      shifted[1]!.offset--;
      assert.throws((): void => verify(shifted), /native cut replay/u);
    }
  } finally {
    await rm(directory, { recursive: true });
  }
}

/**
 * Seek both importers through KHR_animation_pointer camera and light
 * streams at their keys and interior instants, then trade two valid light
 * intensity addresses that the format validator cannot tell apart.
 */
async function inspectOptics(
  format: "gltf" | "glb",
  blender: string,
  godot: string,
  validator: IValidator,
): Promise<void> {
  const start: number = performance.now();
  const files: readonly IAutoMovieExportFile[] = await createExportOptics(
    format,
  );
  const elapsed: number = performance.now() - start;
  const bytes: number = files.reduce(
    (sum: number, file: IAutoMovieExportFile): number => sum + file.bytes.byteLength,
    0,
  );
  const root: string = await mkdtemp(path.join(tmpdir(), "automovie-optics-"));
  let directory: string = root;
  try {
    for (const file of files) {
      assert.equal(path.basename(file.name), file.name);
      await writeFile(path.join(root, file.name), file.bytes, { flag: "wx" });
      console.log(
        file.name,
        file.bytes.length,
        createHash("sha256").update(file.bytes).digest("hex"),
      );
    }
    await rename(root, root + "-moved");
    directory = root + "-moved";
    const main: string = path.join(directory, files[0]!.name);
    async function validate(): Promise<void> {
      const validation: IValidation = await validator.validateBytes(
        await readFile(main),
        {
          uri: files[0]!.name,
          maxIssues: 0,
          writeTimestamp: false,
          async externalResourceFunction(uri: string): Promise<Uint8Array> {
            assert.ok(format === "gltf" && uri === "scene.bin", uri);
            return readFile(path.join(directory, uri));
          },
        },
      );
      assert.equal(validation.issues.truncated, false);
      assert.equal(
        validation.issues.numErrors + validation.issues.numWarnings,
        0,
        JSON.stringify(validation),
      );
    }
    await validate();
    // Both keys and two interior instants, where a recipient that
    // interpolates a converted property instead of the pointer value drifts.
    const seconds: number[] = [0, 0.25, 0.5, 1];
    const args: string[] = [main, "optics", ...seconds.map(String)];
    const author: { optics: IExportOptics[] } = JSON.parse(await observe(blender, [
      "--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
      "--python", path.join(__dirname, "inspect_blender.py"), "--", ...args,
    ], directory));
    const runtime: IGodot<never, IExportOptics> = await observeGodot<never, IExportOptics>(
      godot,
      directory,
      args,
      ["take"],
      0,
    );
    const losses: Record<string, number | null> = {
      ...verifyExportOptics("Blender", author.optics, seconds),
      ...verifyExportOptics("Godot", runtime.optics, seconds),
    };
    console.log({ format, elapsed, bytes, losses });
    for (const file of damageExportFiles(files, "pointer"))
      await writeFile(path.join(directory, file.name), file.bytes);
    await validate();
    const damaged: IGodot<never, IExportOptics> = await observeGodot<never, IExportOptics>(
      godot,
      directory,
      args,
      ["take"],
      0,
    );
    assert.throws(
      (): void => {
        verifyExportOptics("Godot", damaged.optics, seconds);
      },
      /Godot sun at 0 s/u,
    );
  } finally {
    await rm(directory, { recursive: true });
  }
}

/**
 * Godot 4.8 (6b1d9928d) Main::setup selects the project manager without a
 * project. Its editor hint makes initialize_gltf_module skip the runtime
 * mesh converter. Keep the imported files outside this probe's project.
 */
async function observeGodot<T, O = IOptics>(
  godot: string,
  directory: string,
  args: string[],
  animations: string[],
  meshes: number = 1,
): Promise<IGodot<T, O>> {
  const observation: IGodot<T, O> = JSON.parse(await observe(godot, [
    "--headless", "--path", __dirname, "--script", "res://inspect_godot.gd", "--", ...args,
  ], directory));
  const details: string = JSON.stringify({
    asset: args[0],
    editor: observation.editor,
    parsedMeshes: observation.parsedMeshes,
    classes: observation.classes,
    animations: observation.animations,
  });
  // Engine::get_version_info().string omits a zero patch and formats
  // the build in parentheses. The CLI's dotted --version includes a hash.
  assert.equal(observation.version, "4.8-stable (official)", details);
  assert.equal(observation.editor, false, details);
  assert.equal(observation.parsedMeshes, meshes, details);
  assert.equal(
    observation.classes.includes("ImporterMeshInstance3D"),
    false,
    details,
  );
  assert.equal(observation.meshes.length, meshes, details);
  assert.deepEqual(observation.animations, animations, details);
  return observation;
}

async function observe(
  executable: string,
  args: string[],
  cwd: string,
): Promise<string> {
  const { stdout, stderr }: { stdout: string; stderr: string } = await promisify(execFile)(
    executable,
    args,
    {
      cwd,
      encoding: "utf8",
      timeout: 30000,
      killSignal: "SIGKILL",
      maxBuffer: 256 * 1024,
    },
  );
  const prefix: string = "AUTOMOVIE_OBSERVATION ";
  if (stderr.trim().length) console.warn(executable, args, stderr);
  assert.doesNotMatch(stderr, /^(?:SCRIPT )?ERROR:/mu);
  const readings: string[] = stdout.split(/\r?\n/).filter(
    (line: string): boolean => line.startsWith(prefix),
  );
  assert.equal(readings.length, 1, stdout + stderr);
  return readings[0]!.slice(prefix.length);
}
