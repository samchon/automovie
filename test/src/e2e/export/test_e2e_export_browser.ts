import type { IAutoMovieExportFile } from "@automovie/interface";
import { build } from "esbuild";
import assert from "node:assert/strict";
import {
  copyFile,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, type Browser, type Page, type Route } from "playwright";

import { checkWalkContributions } from "./checkWalkContributions";
import { createExportCard } from "./createExportCard";
import { createExportCoat } from "./createExportCoat";
import { createExportFollowedGarment } from "./createExportFollowedGarment";
import { createExportTimeline } from "./createExportTimeline";
import { createExportWalker } from "./createExportWalker";
import { damageExportFiles } from "./damageExportFiles";
import type { readExportWalk } from "./readExportWalk";
import { writeExportSubject } from "./writeExportSubject";

/** Import both relocated file sets in Chromium with the actual Three.js loader. */
export async function test_e2e_export_browser(): Promise<void> {
  const content: string = (await build({
    entryPoints: [path.join(__dirname, "recipientModule.ts")],
    platform: "browser",
    format: "iife",
    globalName: "Reader",
    bundle: true,
    write: false,
  })).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const writer: string = (await build({
      entryPoints: [path.join(__dirname, "writeExportSubject.ts")],
      platform: "browser",
      format: "iife",
      globalName: "Writer",
      bundle: true,
      write: false,
    })).outputFiles[0]!.text;
    // The detached production has no node_modules. Include its shape capture dependency.
    const expression: Uint8Array = (await build({
      entryPoints: [path.join(__dirname, "expressionModule.ts")],
      platform: "node",
      format: "esm",
      bundle: true,
      write: false,
    })).outputFiles[0]!.contents;
    const garment: Uint8Array = (await build({
      entryPoints: [path.join(__dirname, "garmentModule.ts")],
      platform: "node",
      format: "esm",
      bundle: true,
      write: false,
    })).outputFiles[0]!.contents;
    const followed = createExportFollowedGarment();
    const coat = createExportCoat();
    const walker = createExportWalker();
    for (const format of ["glb", "gltf"] as const) {
      const card: readonly IAutoMovieExportFile[] = await createExportCard(
        format,
        "Three r187",
        true,
      );
      let files: readonly IReceived[] = card;
      const page: Page = await browser.newPage();
      const origin: string = "https://recipient.invalid/";
      await page.route("**/*", async (route: Route): Promise<void> => {
        const url: string = route.request().url();
        if (url === origin)
          return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Import</title>" });
        const file: IReceived | undefined = files.find((
          entry: IReceived,
        ): boolean => origin + "moved/" + entry.name === url);
        if (!file) return route.abort();
        return route.fulfill({
          contentType: file.name.endsWith(".png") ? "image/png" : "application/octet-stream",
          body: Buffer.from(file.bytes),
        });
      });
      await page.goto(origin);
      await page.addScriptTag({ content: writer });
      await compareExportHosts(page, format, "tile");
      const edited: readonly IReceived[] = await compareExportHosts(
        page,
        format,
        "expression",
        expression,
      );
      await page.addScriptTag({ content });
      const pixels: number[][] = await page.evaluate<number[][]>(
        `Reader.readExportCard("moved/scene.${format}")`,
      );
      // WebGL reads the bottom row first. The lower-left blue and upper-right
      // green pass the half-alpha threshold. Turning the card swaps left/right.
      const empty: number[] = [0, 0, 0, 0];
      const blue: number[] = [0, 0, 255, 255];
      const green: number[] = [0, 255, 0, 255];
      assert.deepEqual(pixels.slice(0, 2), [
        [...blue, ...empty, ...empty, ...green],
        [...empty, ...blue, ...green, ...empty],
      ]);
      // The chart runs down toward +V. A positive green deflection must
      // reduce the encoded view-space normal's green channel below neutral.
      assert.equal(pixels.length, 4);
      assert.ok(pixels[2]![1]! < 127);
      assert.deepEqual(pixels[2], pixels[3]);
      files = damageExportFiles(card, "tangent");
      await assert.rejects(
        page.evaluate(`Reader.readExportCard("moved/scene.${format}")`),
        /lost its signed V axis/u,
      );
      files = await compareExportHosts(page, format, "garment", garment);
      for (const rewrite of [false, true])
        assert.deepEqual(await page.evaluate(`Reader.readExportGarment("moved/scene.${format}", ${rewrite})`), [0.5, 0.75]);
      files = await followed.deliver(format);
      for (const rewrite of [false, true]) {
        const received: number[] = await page.evaluate<number[]>(
          `Reader.readExportFollowedGarment("moved/scene.${format}", ${rewrite})`,
        );
        // The recipient holds the performance's own solve, in any vertex order.
        assert.equal(received.length, followed.vertices.length);
        for (let i: number = 0; i < followed.vertices.length; i += 3)
          assert.ok(
            nearest(received, followed.vertices.slice(i, i + 3)) <= 1e-6,
            JSON.stringify({ format, rewrite, received, recorded: followed.vertices }),
          );
        // The anchored particle rides the displayed neck, and the two free
        // particles have fallen below it under gravity.
        assert.ok(
          nearest(received, followed.neck) <= 1e-6,
          JSON.stringify({ format, rewrite, received, neck: followed.neck }),
        );
        for (const index of [3, 6]) {
          const point: number[] = followed.vertices.slice(index, index + 3);
          const matched: readonly [number, number, number] = nearestVertex(
            received,
            point,
          );
          assert.ok(
            matched[1] < followed.neck[1]!,
            JSON.stringify({ format, rewrite, matched, point, neck: followed.neck }),
          );
        }
      }
      files = edited;
      const times: number[] = [0.75, 0.125, 0.5, 0, 0.75, 1];
      const poses: number[][] = await page.evaluate<number[][]>(
        `Reader.readExportExpression("moved/scene.${format}", ${JSON.stringify(times)}, false)`,
      );
      const rewritten: number[][] = await page.evaluate<number[][]>(
        `Reader.readExportExpression("moved/scene.${format}", ${JSON.stringify(times)}, true)`,
      );
      assert.deepEqual(rewritten, poses);
      assert.deepEqual(poses[0], [1.375, 0, 0]);
      assert.deepEqual(poses[1], poses[5]);
      assert.equal(poses.length, times.length + 1);
      for (const [index, time] of times.entries()) {
        // The bind-space vertex starts one metre left and below the spine.
        // Its half-metre target fades from 1/4 weight to zero before rotation.
        const horizontal: number = -1 + (1 - time) / 8;
        const angle: number = time * Math.PI / 2;
        const x: number = 2 +
          time +
          horizontal * Math.cos(angle) +
          Math.sin(angle);
        const y: number = 1 + horizontal * Math.sin(angle) - Math.cos(angle);
        const pose: number[] = poses[index + 1]!;
        // Eight binary32 steps at two metres cover the combined transform.
        assert.ok(
          Math.hypot(pose[0]! - x, pose[1]! - y, pose[2]!) <= 8 * 2 ** -22,
          JSON.stringify({ time, pose }),
        );
      }
      const bound = await coat.deliver(format, false);
      files = bound;
      const read: string = `Reader.readExportSkin("moved/scene.${format}")`;
      const error: number = skinError(
        coat.vertices,
        await page.evaluate<number[]>(read),
      );
      // The metre-scale model and inverse bind components both pass through binary32.
      assert.ok(error <= 1e-6, JSON.stringify({ format, error }));
      files = damageExportFiles(bound, "bind");
      const damaged: number = skinError(
        coat.vertices,
        await page.evaluate<number[]>(read),
      );
      assert.ok(damaged > 1e-6, "The receiver ignored the damaged bind.");
      console.log({
        format,
        vertices: coat.vertices.length / 3,
        error,
        damaged,
      });
      files = await coat.deliver(format, true);
      const moving = await page.evaluate<number[]>(
        `Reader.readExportSkin("moved/scene.${format}", ${JSON.stringify(coat.probes)})`,
      );
      const deviation = skinError(coat.moving, moving);
      // Test deformed vertices independently of local channel budgets.
      // Half a millimetre is less than 1/1000 of the dog's body length.
      assert.ok(deviation <= 0.0005, JSON.stringify({ format, deviation }));
      assert.deepEqual(
        moving.slice(0, coat.vertices.length),
        moving.slice(-coat.vertices.length),
      );
      console.log({ format, probes: coat.probes, deviation });
      const walk = await walker.deliver(format);
      files = walk.files;
      const binding = { ...walker.walk, pointers: walk.pointers };
      const receipt = await page.evaluate<Awaited<ReturnType<typeof readExportWalk>>>(
        `Reader.readExportWalk("moved/scene.${format}", ${JSON.stringify(walker.probes)}, ${JSON.stringify(binding)})`,
      );
      const contribution = checkWalkContributions(walker, receipt);
      const received = receipt.vertices;
      const surface = skinError(walker.reference, received);
      // Retain the same half-millimetre world-space screen through the
      // long arm and finger chains, including seeks between contact events.
      assert.ok(surface <= 0.0005, JSON.stringify({ format, surface }));
      assert.deepEqual(
        received.slice(0, walker.width),
        received.slice(-walker.width),
      );
      const terminal = walker.reference.slice(0, walker.width);
      const loss = skinError(terminal, receipt.omitted);
      assert.ok(loss > 0.0005, "Omitting the upper arm went undetected.");
      const drift = skinError(terminal, receipt.perturbed);
      assert.ok(Math.abs(drift - 0.001) <= 1e-6, JSON.stringify({ drift }));
      console.log({
        format,
        walkSeeks: walker.probes.length,
        contribution,
        surface,
        loss,
        drift,
      });
      files = await createExportTimeline(format, "Three r187");
      for (const [shot, x] of [
        [1, 3],
        [5, 7],
      ] as const) {
        const samples = await page.evaluate<number[][]>(
          `Reader.readExportLight("moved/shot-${shot}/scene.${format}", ${x})`,
        );
        // Lambert radiance is I cos(theta) / (pi r^2). The last ray
        // follows a 3-4-5 triangle with cosine 4/5 at the receiver.
        assert.equal(samples.length, 3);
        for (const [i, factor] of [1 / 16, 1 / 64, 4 / 125].entries()) {
          const sample = samples[i]!;
          assert.equal(sample[3], 255);
          for (const [channel, intensity] of [30, 15, 7.5].entries()) {
            const expected = 255 * intensity * factor / Math.PI;
            // Allow one UNORM8 level for shader arithmetic and quantization.
            assert.ok(
              Math.abs(sample[channel]! - expected) <= 1,
              JSON.stringify({ shot, i, sample, expected }),
            );
          }
        }
        console.log({ format, shot, samples });
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

interface IExecutable {
  run(
    argv: readonly string[],
    root: string,
    directory: string,
  ): Promise<number>;
}

type IReceived = Pick<IAutoMovieExportFile, "name" | "bytes">;

function skinError(source: number[], imported: number[]): number {
  assert.equal(imported.length, source.length);
  let maximum: number = 0;
  for (let i: number = 0; i < source.length; i += 3)
    maximum = Math.max(maximum, Math.hypot(
      source[i]! - imported[i]!, source[i + 1]! - imported[i + 1]!, source[i + 2]! - imported[i + 2]!,
    ));
  return maximum;
}

/** The distance from a point to the nearest of a flat list of points. */
function nearest(points: readonly number[], point: readonly number[]): number {
  return Math.hypot(
    ...subtract(nearestVertex(points, point), point),
  );
}

/** The nearest of a flat list of points, in its own coordinate order. */
function nearestVertex(
  points: readonly number[],
  point: readonly number[],
): readonly [number, number, number] {
  let least: number = Infinity;
  let found: readonly [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < points.length; i += 3) {
    const candidate: readonly [number, number, number] = [
      points[i]!,
      points[i + 1]!,
      points[i + 2]!,
    ];
    const distance: number = Math.hypot(...subtract(candidate, point));
    if (distance < least) {
      least = distance;
      found = candidate;
    }
  }
  return found;
}

function subtract(
  point: readonly number[],
  origin: readonly number[],
): [number, number, number] {
  return [
    point[0]! - origin[0]!,
    point[1]! - origin[1]!,
    point[2]! - origin[2]!,
  ];
}

/** Compare a browser SDK, a Node SDK and the production command on one input. */
async function compareExportHosts(
  page: Page,
  format: "glb" | "gltf",
  subject: "tile" | "expression" | "garment",
  bundle?: Uint8Array,
): Promise<IReceived[]> {
  const output: string = await writeExportSubject(format, subject);
  const node: { files: [string, number[]][]; report: unknown } = JSON.parse(
    output,
  );
  const root: string = await mkdtemp(path.join(tmpdir(), "automovie-parity-"));
  try {
    const entry: string = subject === "tile"
      ? "exportSubject.ts"
      : `${subject}.mjs`;
    if (bundle) await writeFile(path.join(root, entry), bundle, { flag: "wx" });
    else {
      for (
        const module of
        ["exportSubject.ts", "exportRequest.ts", "exportSource.ts"]
      )
        await copyFile(path.join(__dirname, module), path.join(root, module));
    }
    const executable: IExecutable = createRequire(__filename)(
      "@automovie/host/executable",
    );
    for (const attempt of [0, 1]) {
      if (attempt)
        assert.equal(await writeExportSubject(format, subject), output);
      const browser: string = await page.evaluate<string>(
        `Writer.writeExportSubject("${format}", "${subject}")`,
      );
      assert.equal(browser, output);
      const folder: string = "delivery-" + attempt;
      const argv: string[] = [
        "node",
        "automovie",
        "export",
        "--module",
        entry,
        "--format",
        format,
        "--out",
        folder,
        "--report",
        "audit.json",
      ];
      assert.equal(await executable.run(argv, root, __dirname), 0);
      const destination: string = path.join(root, folder);
      const names: string[] = await readdir(destination);
      assert.equal(names.length, node.files.length + 1);
      assert.deepEqual(
        new Set(names),
        new Set([
          ...node.files.map(([name]: [string, number[]]): string => name),
          "audit.json",
        ]),
      );
      for (const [name, bytes] of node.files)
        assert.deepEqual(await readFile(path.join(destination, name)), Buffer.from(bytes));
      assert.deepEqual(
        JSON.parse(await readFile(path.join(destination, "audit.json"), "utf8")),
        node.report,
      );
    }
    return node.files.map(
      ([name, bytes]: [string, number[]]): IReceived => ({
        name,
        bytes: Uint8Array.from(bytes),
      }),
    );
  } finally {
    await rm(root, { recursive: true });
  }
}
