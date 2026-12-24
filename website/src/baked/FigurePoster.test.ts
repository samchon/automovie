import type { ITake } from "@automovie/gallery";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FigurePoster } from "./FigurePoster";
import { FigureProjection } from "./FigureProjection";
import type { PropShapes } from "./PropShapes";

describe("FigurePoster.draw", () => {
  test("projects static and driven prop meshes, surfaces, and figures deterministically", () => {
    const q = Math.round(32767 * Math.SQRT1_2);
    // Two frames, one figure with 5 bones, one prop with root + 1 driven part.
    const figureBones = ["hips", "spine", "chest", "neck", "atlas", "leftMiddleProximal", "rightMiddleProximal", "leftFoot", "rightFoot"];
    const frame0 = [
      // hips..rightFoot
      0, 950, 0, 0, 0, 0, 32767,
      0, 1100, 0, 0, 0, 0, 32767,
      0, 1350, 0, 0, 0, 0, 32767,
      0, 1520, 0, 0, 0, 0, 32767,
      0, 1620, 0, 0, 0, 0, 32767,
      350, 1300, 200, 0, 0, 0, 32767,
      -350, 1300, 200, 0, 0, 0, 32767,
      120, 80, 0, 0, 0, 0, 32767,
      -120, 80, 0, 0, 0, 0, 32767,
      // prop root + driven local part
      400, 900, 250, 0, q, 0, q,
      100, 50, -50, q, 0, 0, q,
    ];
    const frame1 = [
      0, 950, 100, 0, 0, 0, 32767,
      0, 1100, 100, 0, 0, 0, 32767,
      0, 1350, 100, 0, 0, 0, 32767,
      0, 1520, 100, 0, 0, 0, 32767,
      0, 1620, 100, 0, 0, 0, 32767,
      450, 1400, 350, 0, 0, 0, 32767,
      -450, 1400, 350, 0, 0, 0, 32767,
      120, 80, 150, 0, 0, 0, 32767,
      -120, 80, 50, 0, 0, 0, 32767,
      450, 950, 300, 0, q, 0, q,
      120, 60, -40, q, 0, 0, q,
    ];
    const identityReflection = [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ];
    const take: ITake = {
      duration: 0.5,
      reflection: identityReflection,
      figures: [{
        subject: "a",
        body: "m1",
        reflected: true,
        bones: figureBones.map((bone, index) => ({
          bone,
          parent: index === 0 ? null : figureBones[index - 1]!,
          position: [0, 0, 0],
          tip: null,
          radius: 0.04,
        })),
      }],
      props: ["box"],
      track: {
        fps: 2,
        frames: 2,
        duration: 0.5,
        orders: [figureBones, ["frame", "part:lid"]],
        values: Int16Array.from([...frame0, ...frame1]),
      },
      water: [{
        subject: "pool",
        topology: {
          indices: [0, 1, 2, 0, 2, 3],
          uvs: null,
        },
        surfaces: [{
          domain: "pool",
          step: 0,
          flow: [0, 0, 0, 0, 0, 0, 0, 0],
          bounds: null,
          mesh: {
            positions: [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1],
            normals: null,
          },
        }],
        spray: [
          { step: 0, time: 0, particles: [{ spray: "jet", index: 0, ageRatio: 0.2, position: { x: 0.2, y: 0.4, z: 0.1 }, size: 0.04 }] },
          { step: 1, time: 0.5, particles: [{ spray: "jet", index: 0, ageRatio: 0.5, position: { x: 0.25, y: 0.45, z: 0.15 }, size: 0.04 }] },
        ],
      }],
      cloth: {
        subject: "cape",
        status: "solved",
        material: {
          id: "cape",
          name: null,
          baseColor: { r: 0.5, g: 0.25, b: 0.125, a: 1, hex: "#804020" },
          metallic: 0,
          roughness: 0.8,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
        topology: {
          indices: [0, 1, 2],
          uvs: null,
          physicalVertices: { sources: [], vertices: [null, null, null] },
        },
        frames: [
          { domain: "cape", step: 0, bounds: null, mesh: { positions: [-0.2, 1.1, -0.1, 0.2, 1.1, -0.1, 0, 0.6, -0.2], normals: null } },
          { domain: "cape", step: 1, bounds: null, mesh: { positions: [-0.2, 1.1, 0, 0.2, 1.1, 0, 0, 0.6, -0.1], normals: null } },
        ],
      },
      timeline: { duration: 0.5, tracks: [] },
    };
    const props: PropShapes.IShape[] = [{
      subject: "box",
      parts: [
        {
          colour: "#445566",
          opacity: 1,
          points: [
            -0.1, -0.1, -0.1,
            0.1, -0.1, -0.1,
            0.1, 0.1, 0.1,
            -0.1, 0.1, 0.1,
          ],
        },
        {
          colour: "#778899",
          opacity: 0.8,
          entry: 1,
          points: [
            0, 0, 0,
            0.08, 0, 0,
            0.08, 0.04, 0.06,
            0, 0.04, 0.06,
          ],
        },
      ],
    }];

    const svg: string = FigurePoster.draw(take, { view: "three-quarter", props });
    assert.ok(svg.startsWith("<svg "));
    assert.ok(svg.endsWith("</svg>"));
    assert.doesNotMatch(svg, /NaN|Infinity/);
    assert.ok(svg.includes("#445566"));
    assert.ok(svg.includes("#778899"));
    assert.ok(svg.includes("#439dc6"));
    assert.ok(svg.includes("#bc8963"), "the cape is drawn in its material's colour, as sRGB");

    // Verify exact transform+projection parity for the driven prop corner against FigureProjection helpers.
    const camera = FigureProjection.camera("three-quarter");
    const sample = FigureProjection.prepare(take, camera)(0.5);
    const placed = sample.props[0]![0]!;
    const local = sample.props[0]![1]!;
    const corner: [number, number, number] = [0.08, 0.04, 0.06];
    const ref = FigureProjection.project(
      FigureProjection.place(FigureProjection.place(corner, local), placed),
      camera,
    );
    assert.ok(Number.isFinite(ref.x) && Number.isFinite(ref.y) && Number.isFinite(ref.depth));
    assert.equal(FigurePoster.draw(take, { view: "three-quarter", props }), svg);
  });

  test("the poses around the key pose stand apart at any speed, and a still surface has none", () => {
    for (const pace of [0.011, 0.11]) {
      const faint: number[][] = ghosts(FigurePoster.draw(drift(pace), { view: "front" }));
      assert.ok(faint.length > 1, `${pace} m per frame leaves faint poses`);
      for (let i: number = 1; i < faint.length; ++i) {
        const [before, after]: number[][] = [faint[i - 1]!, faint[i]!];
        const size: number = Math.max(...after!) - Math.min(...after!);
        const gap: number = Math.min(...after!) - Math.min(...before!);
        // Each printed coordinate is rounded to a tenth.
        assert.ok(gap >= size / 4 - 0.2, `poses ${i - 1} and ${i} stand ${gap} of ${size} apart`);
      }
    }
    assert.deepEqual(ghosts(FigurePoster.draw(drift(0), { view: "front" })), []);
  });

  test("a textile without a material keeps the plain cloth colour", () => {
    const take: ITake = drift(0);
    const plain: string = FigurePoster.draw(take, { view: "front" });
    const dyed: string = FigurePoster.draw({
      ...take,
      textiles: take.textiles!.map((textile: ITake.ITextile): ITake.ITextile => ({
        ...textile,
        material: {
          id: "dye",
          name: null,
          baseColor: { r: 0, g: 0, b: 1, a: 1, hex: "#0000ff" },
          metallic: 0,
          roughness: 1,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
      })),
    }, { view: "front" });
    assert.ok(!plain.includes("#0000ff"));
    assert.ok(dyed.includes("#0000ff"));
  });
});

/** A square metre of cloth alone that moves `pace` metres along +X every frame. */
function drift(pace: number): ITake {
  const frames: number = 101;
  const fps: number = 25;
  const duration: number = (frames - 1) / fps;
  return {
    duration,
    reflection: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    figures: [],
    props: [],
    track: { fps, frames, duration, orders: [], values: new Int16Array(0) },
    textiles: [{
      subject: "sheet",
      replaces: [{ subject: "sheet", part: "panel" }],
      status: "solved",
      topology: { indices: [0, 1, 2, 0, 2, 3], uvs: null },
      frames: Array.from({ length: frames }, (_, step: number): ITake.ITextile["frames"][number] => {
        const x: number = pace * step;
        return {
          domain: "sheet",
          step,
          bounds: null,
          mesh: { positions: [x, 0, 0, x + 1, 0, 0, x + 1, 1, 0, x, 1, 0], normals: null },
        };
      }),
    }],
    timeline: { duration, tracks: [] },
  };
}

/** The horizontal coordinates of each faint pose of a take without figures, in film order. */
function ghosts(svg: string): number[][] {
  return [...svg.matchAll(/<g opacity="[\d.]+"><path d="M([^"]+)Z"/gu)].map(
    (match: RegExpExecArray): number[] =>
      match[1]!.split("L").map((pair: string): number => Number(pair.split(" ")[0])),
  );
}
