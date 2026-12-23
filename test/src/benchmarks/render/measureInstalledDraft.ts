import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as path from "node:path";

/**
 * Measure a fresh CLI process for each draft and retain its decoded comparison inputs.
 *
 * Run with Node and three arguments. Supply a production with installed packages,
 * its module path for the SDK fixture internal/draft/subjects.ts and a new output
 * directory. Set FFPROBE_PATH if ffprobe is outside PATH. The first draft uses
 * the production's existing Vite cache, which is cold on a new installation.
 */
function main(): void {
  const [production, fixture, destination]: string[] = process.argv.slice(2);
  assert.ok(
    production && fixture && destination,
    "Expected production, fixture and output paths",
  );
  const cwd: string = path.resolve(production);
  const output: string = path.resolve(destination);
  const load: NodeJS.Require = createRequire(path.join(cwd, "package.json"));
  for (const id of ["automovie", "@automovie/render"]) {
    const entry: string = load.resolve(id);
    assert.match(
      entry,
      /\.[cm]?js$/u,
      `Install the published build of ${id}. Found ${entry}`,
    );
  }
  const manifest: string = load.resolve("automovie/package.json");
  const cli: ICli = JSON.parse(readFileSync(manifest, "utf8"));
  const bin: string = path.resolve(path.dirname(manifest), cli.bin.automovie);
  const ffmpeg: string = process.env.FFMPEG_PATH ?? load("ffmpeg-static");
  const probe: string = process.env.FFPROBE_PATH ?? "ffprobe";
  const follow: string[] = [
    "--views",
    "side@focus=actor@follow",
    "--grid=-4,-4,4,4",
  ];
  const picture: string[] = ["--size", "480x270", "--fps", "15"];
  const draft: string[] = [
    "--draft",
    "--from",
    "2",
    "--to",
    "5",
    ...picture,
    ...follow,
  ];
  const interval: string[] = [
    "--draft",
    "--from",
    "2",
    "--to",
    "4",
    ...picture,
  ];
  const speed: string[] = ["--slow-motion", "0.2"];
  mkdirSync(output);
  console.log(bin, load.resolve("@automovie/render"));

  function render(folder: string, flags: string[], refusal?: string): void {
    const start: number = performance.now();
    const result: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      [
        bin,
        "render",
        "--module",
        fixture,
        "--subject",
        "moving",
        ...flags,
        "--out",
        path.join(output, folder),
      ],
      { cwd, encoding: "utf8", windowsHide: true },
    );
    const elapsed: number = performance.now() - start;
    console.log(
      folder,
      flags.join(" "),
      Math.round(elapsed),
      "ms",
      result.stdout.trim(),
    );
    assert.ifError(result.error);
    assert.equal(result.status, refusal === undefined ? 0 : 1, result.stderr);
    if (refusal !== undefined)
      assert.ok(result.stderr.includes(refusal), result.stderr);
  }

  function published(): string[] {
    return ["film.mp4", "render-report.json"].map((name: string): string =>
      createHash("sha256").update(readFileSync(path.join(output, "publication", name))).digest(
        "hex",
      ),
    );
  }

  render("initial", draft);
  render("publication", []);
  const before: string[] = published();
  render("publication", draft);
  render("slow-follow", [...interval, ...speed, ...follow]);
  render("regular-film", interval);
  render("slow-film", [...interval, ...speed]);
  render("views", follow.slice(0, 2), "--views");
  render("grid", follow.slice(2), "--grid");
  render("trail", ["--trail", "actor"], "--trail");
  assert.deepEqual(published(), before);
  console.log("Retained film and report SHA-256", before);

  function decode(folder: string, frames: number, seconds: number): Buffer {
    const file: string = path.join(output, folder, "draft.mp4");
    const info: SpawnSyncReturns<string> = spawnSync(
      probe,
      [
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=codec_name,width,height,duration,nb_frames",
        "-of",
        "json",
        file,
      ],
      { encoding: "utf8", windowsHide: true },
    );
    assert.ifError(info.error);
    assert.equal(info.status, 0, info.stderr);
    const metadata: IProbe = JSON.parse(info.stdout);
    const stream: IStream = metadata.streams[0]!;
    assert.equal(stream.codec_name, "h264");
    assert.equal(stream.width, 480);
    assert.equal(stream.height, 270);
    assert.equal(Number(stream.nb_frames), frames);
    assert.equal(Number(stream.duration), seconds);
    const decoded: SpawnSyncReturns<Buffer> = spawnSync(
      ffmpeg,
      [
        "-v",
        "error",
        "-i",
        file,
        "-map",
        "0:v:0",
        "-vsync",
        "0",
        "-pix_fmt",
        "rgb24",
        "-f",
        "rawvideo",
        "-",
      ],
      { maxBuffer: (frames + 1) * STRIDE, windowsHide: true },
    );
    assert.ifError(decoded.error);
    assert.equal(decoded.status, 0, decoded.stderr.toString());
    assert.equal(decoded.stdout.length, frames * STRIDE);
    return decoded.stdout;
  }

  const tracked: Buffer = decode("publication", 45, 3);
  assert.ok(
    decode("initial", 45, 3).equals(tracked),
    "Repeating the draft changed its decoded pictures",
  );
  const slowed: Buffer = decode("slow-follow", 30, 10);
  checkFollow(tracked);
  checkFollow(slowed);
  compare("follow", tracked, slowed);
  compare("film", decode("regular-film", 30, 2), decode("slow-film", 30, 10));
}

/**
 * Use the centring and cyan grid bounds of acb83b2ba2 on every sample.
 * The default clay replaces the magenta ink. The threshold of 217 is halfway
 * between its brightest grey (189) and the background (245). Ambient fill
 * keeps the actor off black.
 */
function checkFollow(pictures: Buffer): void {
  for (let start: number = 0; start < pictures.length; start += STRIDE) {
    let grid: number = 0;
    let clay: number = 0;
    let sum: number = 0;
    for (let i: number = start; i < start + STRIDE; i += 3) {
      const r: number = pictures[i]!;
      const g: number = pictures[i + 1]!;
      const b: number = pictures[i + 2]!;
      if (g > r + 40 && b > r + 40) ++grid;
      else if (Math.max(r, g, b) < 217 && Math.min(r, g, b) > 0) {
        ++clay;
        sum += ((i - start) / 3) % 480;
      }
    }
    const frame: number = start / STRIDE;
    assert.ok(grid >= 12, `Missing grid in frame ${frame}`);
    assert.ok(clay >= 300, `Missing actor in frame ${frame}`);
    assert.ok(
      Math.abs(sum / clay - 240) <= 0.08 * 480,
      `Off-centre actor in frame ${frame}`,
    );
  }
}

/** Compare every corresponding frame, allowing the encoder error from the original draft check in acb83b2ba2. */
function compare(view: string, normal: Buffer, slow: Buffer): void {
  let worst: number = 0;
  const distinct: Set<string> = new Set();
  for (let start: number = 0; start < slow.length; start += STRIDE) {
    const end: number = start + STRIDE;
    distinct.add(
      createHash("sha256").update(slow.subarray(start, end)).digest("hex"),
    );
    let difference: number = 0;
    for (let i: number = start; i < end; ++i)
      difference += Math.abs(normal[i]! - slow[i]!);
    worst = Math.max(worst, difference / STRIDE);
  }
  console.log(
    view,
    distinct.size,
    "distinct slow pictures, worst mean RGB error",
    worst,
  );
  assert.equal(distinct.size, slow.length / STRIDE);
  assert.ok(worst <= 4);
}

interface ICli {
  bin: IBin;
}

interface IBin {
  automovie: string;
}

interface IProbe {
  streams: IStream[];
}

interface IStream {
  codec_name: string;
  width: number;
  height: number;
  duration: string;
  nb_frames: string;
}

const STRIDE: number = 480 * 270 * 3;

main();
