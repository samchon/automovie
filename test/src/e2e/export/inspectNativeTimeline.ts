import assert from "node:assert/strict";

import type { IGodotScene } from "./IGodotScene";
import type { INativeImport } from "./INativeImport";
import { readGltfJson } from "./readGltfJson";

/** Seek both native importers using only the relocated manifest's cut and clock. */
export async function inspectNativeTimeline(
  { format, files, blender, godot }: INativeImport,
): Promise<void> {
  const bytes: ReadonlyMap<string, Uint8Array> = new Map(
    files.map(({ name, bytes }): [string, Uint8Array] => [name, bytes]),
  );
  const assets: string[] = ["shot-1/scene." + format, "shot-5/scene." + format];
  assert.deepEqual(
    new Set(bytes.keys()),
    new Set([
      ...assets,
      ...(format === "gltf" ? ["shot-1/scene.bin", "shot-5/scene.bin"] : []),
      "timeline.json",
    ]),
  );
  const timeline: IExportTimeline = JSON.parse(
    new TextDecoder().decode(bytes.get("timeline.json")),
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
    const json: IStepAsset = readGltfJson(bytes.get(shot.asset)!);
    const camera: number = json.nodes.findIndex(
      (node: IStepAsset["nodes"][number]): boolean => node.camera === 0,
    );
    assert.ok(camera >= 0);
    assert.equal(shot.camera, "/nodes/" + camera);
    for (const sampler of json.animations[0]!.samplers) {
      assert.equal(sampler.interpolation, "STEP");
      assert.equal(json.accessors[sampler.input]!.count, 1);
    }
    const seeks: string[] = ["timeline", "0", String(shot.last - shot.begin)];
    const author: { meshes: number[][]; optics: IOptics[] } = await blender(
      seeks,
      shot.asset,
    );
    const runtime: IGodotScene<number[], IOptics> = await godot(
      seeks,
      shot.asset,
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
        // The authoring reader maps Y-up to Z-up. Godot keeps the source axes.
        assert.deepEqual(
          sample.light,
          reader === author ? [first ? 3 : 7, -1, 3] : [first ? 3 : 7, 3, 1],
        );
        // The authoring reader converts point-light candela to watts at
        // 683 lm/W over 4π sr. Godot's GLTFLight::to_node caps unbounded range.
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

interface IStepAsset {
  nodes: { camera?: number }[];
  animations: { samplers: { interpolation: string; input: number }[] }[];
  accessors: { count: number }[];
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
