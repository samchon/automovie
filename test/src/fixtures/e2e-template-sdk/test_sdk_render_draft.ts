import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

/** What the drafts are asked for, and so what their files must hold. */
const REQUEST = {
  subject: "moving",
  /** The object the followed view frames. */
  focus: "actor",
  width: 480,
  height: 270,
  fps: 15,
} as const;

/** Playback speed of the slowed drafts. */
const SLOW = 0.2;

/** A followed parallel view, which holds the middle of its subject's box in the middle of the picture. */
const FOLLOW: readonly string[] = [
  "--views",
  `az90-el30@ortho@focus=${REQUEST.focus}@follow`,
];

/**
 * An installed production draws a bounded draft beside its published film.
 *
 * The pictures are read from the object mask, in which each object has one flat
 * colour on black, so no light, clay or material colour takes part.
 *
 * Scenarios:
 *
 * 1. A followed view holds the middle of the subject's box in the middle of the
 *    picture at every frame, at full and at slowed playback.
 * 2. A slowed draft holds the same frames as the regular one and lasts as much
 *    longer as its speed says. The subject moves in each of them.
 * 3. A floor grid is drawn in every frame, outside the subject.
 * 4. The same request gives the same pictures again.
 * 5. A draft leaves the published film and its report as they were, and a film
 *    refuses the options that only a draft takes.
 */
export function test_sdk_render_draft(): void {
  const production: string = process.cwd();
  const output: string = mkdtempSync(
    path.join(os.tmpdir(), "automovie-draft-"),
  );
  try {
    checkDrafts(production, output);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
}

/** The box of a subject's pixels, its edges in pixels. */
interface IBox {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** The decoded brightness of a film, one byte for each pixel. */
interface IFilm {
  readonly frames: readonly Uint8Array[];
  readonly seconds: number;
}

function checkDrafts(production: string, output: string): void {
  const load: NodeJS.Require = createRequire(
    path.join(production, "package.json"),
  );
  const manifest: string = load.resolve("automovie/package.json");
  const { bin }: { bin: { automovie: string } } = JSON.parse(
    readFileSync(manifest, "utf8"),
  );
  const ffmpeg: string = process.env.FFMPEG_PATH ?? load("ffmpeg-static");

  function run(
    folder: string,
    options: readonly string[],
  ): SpawnSyncReturns<string> {
    const result: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      [
        path.resolve(path.dirname(manifest), bin.automovie),
        "render",
        "--module",
        path.join("test", "features", "sdk", "internal", "draft", "subjects.ts"),
        "--subject",
        REQUEST.subject,
        ...options,
        "--out",
        path.join(output, folder),
      ],
      { cwd: production, encoding: "utf8", windowsHide: true },
    );
    assert.ifError(result.error);
    return result;
  }
  function render(folder: string, options: readonly string[]): void {
    const { status, stderr, stdout } = run(folder, options);
    assert.equal(status, 0, stderr + stdout);
  }
  /** Draw the seconds `from` to `to` of the subject's mask and decode them. */
  function draft(
    folder: string,
    [from, to]: readonly [number, number],
    options: readonly string[],
    speed: number = 1,
  ): IFilm {
    render(folder, [
      "--draft",
      "--from",
      String(from),
      "--to",
      String(to),
      "--shade",
      "mask",
      "--size",
      `${REQUEST.width}x${REQUEST.height}`,
      "--fps",
      String(REQUEST.fps),
      ...speed === 1 ? [] : ["--slow-motion", String(speed)],
      ...options,
    ]);
    const film: IFilm = decode(ffmpeg, path.join(output, folder, "draft.mp4"));
    assert.equal(film.frames.length, (to - from) * REQUEST.fps);
    assert.ok(
      Math.abs(film.seconds - (to - from) / speed) < 1 / (REQUEST.fps * speed),
      `${folder} lasts ${film.seconds} s`,
    );
    return film;
  }
  const published = (): string[] => ["film.mp4", "render-report.json"].map(
    (name: string): string =>
      createHash("sha256").update(readFileSync(path.join(output, "publication", name))).digest(
        "hex",
      ),
  );

  render("publication", []);
  const before: string[] = published();
  const followed: IFilm = draft("publication", [2, 5], FOLLOW);
  assert.deepEqual(published(), before);
  assert.deepEqual(draft("again", [2, 5], FOLLOW).frames, followed.frames);

  const slowed: IFilm = draft("slow-follow", [2, 4], FOLLOW, SLOW);
  for (const { frames } of [followed, slowed])
    for (const [index, frame] of frames.entries())
      checkCentred(boxOf(frame, index), index);
  checkSame(followed.frames.slice(0, slowed.frames.length), slowed.frames);

  const regular: IFilm = draft("regular-film", [2, 4], []);
  checkSame(regular.frames, draft("slow-film", [2, 4], [], SLOW).frames);
  const places: string[] = regular.frames.map(
    (frame: Uint8Array, index: number): string =>
      JSON.stringify(boxOf(frame, index)),
  );
  assert.equal(
    new Set(places).size,
    places.length,
    "The subject stands still in two frames of the film",
  );

  const grid: IFilm = draft(
    "grid",
    [2, 4],
    [...FOLLOW, "--grid=-4,-4,4,4", "--color", "grid=ffffff,grid/axis=ffffff"],
  );
  for (const [index, frame] of grid.frames.entries())
    checkGrid(frame, boxOf(followed.frames[index]!, index), index);

  for (
    const [option, value] of
    [
      ["--views", "side"],
      ["--grid", "-4,-4,4,4"],
      ["--trail", REQUEST.focus],
    ] as const
  ) {
    const { status, stderr } = run("refused", [`${option}=${value}`]);
    assert.equal(status, 1);
    assert.ok(stderr.includes(option), stderr);
  }
  assert.deepEqual(published(), before);
}

/** Decode a draft to brightness and read its frame count and length from the stream. */
function decode(ffmpeg: string, file: string): IFilm {
  function read(options: readonly string[]): Buffer {
    const result: SpawnSyncReturns<Buffer> = spawnSync(
      ffmpeg,
      ["-v", "error", "-i", file, "-map", "0:v:0", ...options, "-"],
      {
        maxBuffer: 2 ** 30,
        windowsHide: true,
      },
    );
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr.toString());
    return result.stdout;
  }
  // The frame list of the unchanged stream names its codec, its size and its clock.
  const list: string = read(["-c", "copy", "-f", "framemd5"]).toString();
  assert.match(list, /^#codec_id 0: h264\r?$/mu);
  assert.match(
    list,
    new RegExp(`^#dimensions 0: ${REQUEST.width}x${REQUEST.height}\\r?$`, "mu"),
  );
  const [, unit, rate] = /^#tb 0: (\d+)\/(\d+)\r?$/mu.exec(list)!.map(Number);
  const lengths: number[] = list.split("\n")
    .filter((line: string): boolean => /^\d/u.test(line))
    .map((line: string): number => Number(line.split(",")[3]));
  const pixels: Buffer = read([
    "-fps_mode",
    "passthrough",
    "-pix_fmt",
    "gray",
    "-f",
    "rawvideo",
  ]);
  const size: number = REQUEST.width * REQUEST.height;
  assert.equal(pixels.length, lengths.length * size);
  return {
    frames: lengths.map((_: number, index: number): Uint8Array =>
      pixels.subarray(index * size, (index + 1) * size),
    ),
    seconds: lengths.reduce((sum: number, length: number): number => sum + length, 0) * unit! / rate!,
  };
}

/** The pixels at least half as bright as the brightest one of a mask of one object. */
function boxOf(frame: Uint8Array, index: number): IBox {
  const half: number = frame.reduce((most: number, value: number): number => Math.max(most, value), 0) /
    2;
  let [left, right, top, bottom]: number[] = [
    REQUEST.width,
    0,
    REQUEST.height,
    0,
  ];
  for (const [at, value] of frame.entries()) {
    if (value < half) continue;
    const x: number = at % REQUEST.width;
    const y: number = Math.floor(at / REQUEST.width);
    left = Math.min(left!, x);
    right = Math.max(right!, x + 1);
    top = Math.min(top!, y);
    bottom = Math.max(bottom!, y + 1);
  }
  const box: IBox = { left: left!, right: right!, top: top!, bottom: bottom! };
  assert.ok(
    box.left > 0 && box.right < REQUEST.width && box.top > 0 && box.bottom < REQUEST.height,
    `Frame ${index} does not hold its subject: ${JSON.stringify(box)}`,
  );
  return box;
}

/** An edge is found to the pixel it lies in, and so is the middle of two. */
function checkCentred({ left, right, top, bottom }: IBox, index: number): void {
  assert.ok(
    Math.abs((left + right - REQUEST.width) / 2) <= 1 && Math.abs((top + bottom - REQUEST.height) / 2) <= 1,
    `Frame ${index} holds its subject at ${JSON.stringify({ left, right, top, bottom })}`,
  );
}

/** Two films of one request show the subject in the same pixels, to the pixel an edge lies in. */
function checkSame(
  regular: readonly Uint8Array[],
  slowed: readonly Uint8Array[],
): void {
  assert.equal(regular.length, slowed.length);
  for (const [index, frame] of regular.entries()) {
    const one: IBox = boxOf(frame, index);
    const other: IBox = boxOf(slowed[index]!, index);
    for (const edge of ["left", "right", "top", "bottom"] as const)
      assert.ok(Math.abs(one[edge] - other[edge]) <= 1, `Frame ${index} differs at its ${edge} when slowed`);
  }
}

/** White lines on the mask's black are at least half as bright as white outside the subject. */
function checkGrid(frame: Uint8Array, box: IBox, index: number): void {
  assert.ok(
    frame.some((value: number, at: number): boolean => {
      const x: number = at % REQUEST.width;
      const y: number = Math.floor(at / REQUEST.width);
      return value >= 128 && (x < box.left - 1 || x > box.right || y < box.top - 1 || y > box.bottom);
    }),
    `Frame ${index} has no grid beside its subject`,
  );
}
