import type * as Archetypes from "@automovie/archetypes";
import type * as Compiler from "@automovie/compiler";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";
import { withCompiler } from "../internal/withCompiler.ts";

interface ISource {
  readonly archetypes: typeof Archetypes;
  readonly compiler: typeof Compiler;
}

/** Metres that the inner of two vests keeps from the stand, and the outer one from both. */
const CLEARANCES: readonly [number, number] = [0.003, 0.005];

/** Half the depth in metres of the stand for each of its half-widths. */
const DEPTHS: Readonly<Record<string, number>> = { "0.17": 0.095, "0.18": 0.09 };

/** Metres between the levels of the stand's lower and upper face. */
const HEIGHT = 0.76;

/** One or two uses of a sewn vest, put on a narrow stand and brought to rest there. */
export const garmentFit: IMotionWorkload<ISource> = {
  name: "garment-fit",
  // The spacing is that of the vest in the cases of the shirt. The cut with a spacing of "none" keeps only the
  // vertices that its outlines need, and such a vest is too coarse to fit. A cloth in balance stretches with its
  // weight, which multiplies that of the knit.
  inputs: [{ width: Object.keys(DEPTHS), vests: ["2"], spacing: ["0.044"], weight: ["1"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    archetypes: read<typeof Archetypes>("@automovie/archetypes"),
    compiler: read<typeof Compiler>("@automovie/compiler"),
  }),
  async run(
    { archetypes, compiler: source }: ISource,
    { input, observe, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const {
      AutoMovieArchetypeDressing: Dressing,
      AutoMovieArchetypeGarment: Garment,
      AutoMovieArchetypeGarmentFabric: Fabric,
      AutoMovieArchetypeShirt: Shirt,
    } = archetypes;
    const knit = Fabric.declare({ preset: "interlock", thickness: 0.001 });
    const fabric = { ...knit, density: Number(input.weight) * knit.density };
    const garment = Garment.draft(undefined, {
      id: "vest", density: fabric.density, parts: [Shirt.block(vest(fabric.density), { id: "shell" })],
      ...(input.spacing !== "none" && { spacing: Number(input.spacing) }),
    });
    const dressing = Dressing.draft(undefined, {
      id: "stand",
      wearer: stand(Number(input.width), DEPTHS[input.width!]!),
      layers: CLEARANCES.slice(0, Number(input.vests)).map((clearance: number, index: number) => Dressing.layer({
        id: `vest${index}`, garment, fabric, clearance,
        stretch: 0.05, at: { x: 0, y: 0.8, z: 0 }, color: "#aabbcc",
        fastened: index === 0 ? ["shell.placket.0"] : [],
      })),
    });
    withCompiler(source, (compiler: Compiler.AutoMovieCompiler): void => {
      const fit = measure(() => compiler.model.product(dressing, { type: "layers" }));
      const { value } = fit;
      report({
        outcome: "measured",
        inputHash: digest(dressing),
        outputHash: digest((value.value ?? []).map(({ surface }) => [...surface.mesh.positions])),
        particles: (value.value ?? []).map(({ cut }) => cut.topology!.masses.length),
        findings: [
          ...(value.success ? [] : value.errors),
          ...(value.warnings ?? []),
        ].map(({ path, reason }) => `${path}: ${reason}`),
        fit: fit.timing,
      });
    }, observe);
  },
  required: () => ["outputHash", "particles", "findings", "fit"],
};

/** A prism with two flat sides, which carry the cloth, and bevels round its edges. */
function stand(width: number, depth: number) {
  const contour: readonly (readonly [x: number, z: number])[] = [
    [0.1, depth], [width, 0.035], [width, -0.035], [0.1, -depth],
    [-0.1, -depth], [-width, -0.035], [-width, 0.035], [-0.1, depth],
  ];
  const count: number = contour.length;
  return {
    type: "surface" as const,
    positions: [0, HEIGHT].flatMap((y) => contour.flatMap(([x, z]) => [x, y, z])),
    indices: contour.flatMap((_, i) => {
      const j: number = (i + 1) % count;
      return [
        i, j, count + j, i, count + j, count + i,
        ...(i > 0 && j > 0 ? [0, j, i, count, count + i, count + j] : []),
      ];
    }),
    joints: {
      base: { x: 0, y: 0, z: 0 },
      up: { x: 0, y: HEIGHT, z: 0 },
      side: { x: 0.1, y: 0, z: 0 },
      front: { x: 0, y: 0, z: depth },
    },
    rings: {
      trunk: {
        points: contour.map(([x, z]) => ({ x, y: HEIGHT / 2, z })),
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      },
    },
  };
}

/** A sleeveless front and back for a 1.0 m chest and a 0.92 m hip, closed by four buttons. */
function vest(density: number): Parameters<typeof Archetypes.AutoMovieArchetypeShirt.block>[0] {
  return {
    sleeveless: true,
    left: { shoulder: 0.19 },
    chest: quarters(0.25),
    chestEase: quarters(0.02),
    hip: quarters(0.23),
    hipEase: quarters(0.02),
    levels: [],
    allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
    density,
    torso: 0.7,
    depth: 0.2,
    slope: 13,
    halfNeck: 0.08,
    frontDrop: 0.08,
    backDrop: 0.02,
    placket: 0.02,
    band: 0.04,
    stations: [0.1, 0.25, 0.4, 0.55],
    segments: 8,
  };
}

/** The same measure on every quarter of the body. */
function quarters(value: number): Archetypes.AutoMovieArchetypeShirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}
