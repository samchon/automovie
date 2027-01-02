import type * as Archetypes from "@automovie/archetypes";
import type * as Compiler from "@automovie/compiler";
import type { IAutoMovieDressing } from "@automovie/interface";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { ITiming } from "../internal/ITiming.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";
import { traceGarment } from "../internal/traceGarment.ts";
import { withCompiler } from "../internal/withCompiler.ts";

interface ISource {
  readonly archetypes: typeof Archetypes;
  readonly compiler: typeof Compiler;
}

/** Metres that the inner of two vests keeps from the stand, and the outer one from both. */
const CLEARANCES: readonly [number, number] = [0.003, 0.005];

/** Half the depth in metres of the middle of each stand for each of its half-widths. */
const DEPTHS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  shoulders: { "0.17": 0.08, "0.18": 0.07 },
  block: { "0.17": 0.095, "0.18": 0.09 },
};

/** Metres between the levels of the stand's lower face and the middle of its upper one. */
const HEIGHT = 0.76;

/** Level in metres of the chest, up to which the stand keeps its depth. */
const CHEST = 0.6;

/** Radius in metres of the sides of the stand with shoulders. */
const ROUND = 0.04;

/** Metres by which a shoulder of the vest falls for each metre outward, the tangent of its slope of 13 degrees. */
const FALL = 0.2309;

/** How far the stand leans forward in the last pose, in metres for each squared metre above its middle. */
const LEAN = 0.8;

/** One or two uses of a sewn vest, put on a narrow stand, brought to rest there and carried through some poses. */
export const garmentFit: IMotionWorkload<ISource> = {
  name: "garment-fit",
  exact: true,
  // The spacing is that of the vest in the cases of the shirt. The cut with a spacing of "none" keeps only the
  // vertices that its outlines need, and such a vest is too coarse to fit. A cloth in balance stretches with its
  // weight, which multiplies that of the knit. A block bears it beside the neck alone, where shoulders bear all of it.
  // The deeper these are beside the neck, the more the back stretches there. What stretches farther than the limit is told, so
  // a small one tells the greatest stretch.
  inputs: [{
    width: ["0.17", "0.18"], vests: ["2"], spacing: ["0.044"], weight: ["1"], stand: ["shoulders"], shoulder: ["0.055"],
    limit: ["0.05"], poses: ["0"], duration: ["rest"],
  }],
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
      AutoMovieArchetypeGarmentDraft: Garment,
      AutoMovieArchetypeGarmentFabric: Fabric,
      AutoMovieArchetypeShirt: Shirt,
    } = archetypes;
    const knit = Fabric.declare({ preset: "interlock", thickness: 0.001 });
    const fabric = { ...knit, density: Number(input.weight) * knit.density };
    const garment = Garment.draft(undefined, {
      id: "vest", density: fabric.density, parts: [Shirt.block(vest(fabric.density), { id: "shell" })],
      ...(input.spacing !== "none" && { spacing: Number(input.spacing) }),
    });
    // Each unit gives a quarter second for stitches and half a second under weight.
    if (
      input.duration !== undefined && !["rest", "1", "2"].includes(input.duration)
    )
      throw new Error("Garment duration must be rest, 1 or 2");
    const duration = input.duration === "rest" || input.duration === undefined ? undefined : Number(input.duration);
    const dressing = Dressing.draft(undefined, {
      id: "stand",
      wearer: stand(input.stand === "block", Number(input.width), DEPTHS[input.stand!]![input.width!]!, Number(input.shoulder)),
      layers: CLEARANCES.slice(0, Number(input.vests)).map((
        clearance: number,
        index: number,
      ) => Dressing.layer({
        id: `vest${index}`, garment, fabric, clearance,
        stretch: Number(input.limit), at: { x: 0, y: 0.8, z: 0 }, color: "#aabbcc",
        ...(duration !== undefined && { moves: { stitches: duration / 4, weight: duration / 2 } }),
        fastened: index === 0 ? ["shell.placket.0"] : [],
      })),
    });
    withCompiler(source, (compiler: Compiler.AutoMovieCompiler): void => {
      const trial = () => {
        const fit = measure(() => compiler.model.product(dressing, { type: "layers" }));
        const { value } = fit;
        if (value.value === null)
          return {
            outcome: "refused" as const, inputHash: digest(dressing),
            errors: [...(value.success ? [] : value.errors), ...(value.warnings ?? [])],
            fit: fit.timing,
          };
        return {
          outcome: "measured" as const,
          inputHash: digest(dressing),
          outputHash: digest(value.value.map(({ surface }) => [...surface.mesh.positions])),
          layersHash: digest(value),
          particles: value.value.map(({ cut }) => cut.topology!.masses.length),
          findings: [
            ...(value.success ? [] : value.errors),
            ...(value.warnings ?? []),
          ].map(({ path, reason }) => `${path}: ${reason}`),
          fit: fit.timing,
          ...(input.poses !== "0" && carry(compiler, dressing, Number(input.poses))),
        };
      };
      if (!observe) return report(trial());
      const { value, stages } = traceGarment(trial, (row) => row.outcome === "refused");
      report({ ...value, stages });
    }, observe);
  },
  required: ({ input }) => [
    "outputHash", "layersHash", "particles", "findings", "fit",
    ...(Number(input.poses) > 0 ? ["binding", "poseHash", "poses"] : []),
  ],
};

/** Carry the vests by the skin of the stand through poses in each of which it leans farther forward. */
function carry(compiler: Compiler.AutoMovieCompiler, dressing: IAutoMovieDressing, count: number): {
  readonly binding: ITiming;
  readonly poseHash: string;
  readonly poses: readonly { readonly timing: ITiming; readonly hash: string; readonly findings: readonly string[] }[];
} {
  const { value: worn, timing: binding } = measure(() =>
    compiler.model.product(dressing, { type: "fit" }),
  );
  if (!worn.value || dressing.wearer.type !== "surface")
    throw new Error("The stand wears nothing that could be carried");
  const { layers, update } = worn.value;
  const { positions } = dressing.wearer;
  const drawn = layers.map((layer) => new Float32Array(layer.positions.length));
  const poses = Array.from({ length: count }, (_, pose) => {
    const lean = LEAN * (pose + 1) / count;
    const skin = Float64Array.from(positions, (value, i) => {
      if (i % 3 !== 2) return value;
      const above = Math.max(0, positions[i - 1]! - HEIGHT / 2);
      return value + lean * above * above;
    });
    const { value, timing } = measure(() => update(skin, drawn, false));
    return {
      timing,
      hash: digest({ drawn: drawn.map((buffer) => [...buffer]), report: value }),
      findings: value.findings ?? [],
    };
  });
  return { binding, poseHash: digest(poses.map(({ hash }) => hash)), poses };
}

/**
 * A trunk with round sides, less deep at its shoulders than at the chest. The shoulders fall as those of the vest from the
 * side of the neck on, so that they bear it over their whole length. A block has a level top in their place, one depth, and
 * bevels round its edges.
 *
 * @param depth Half the depth of the trunk.
 * @param shoulder The same at the shoulders.
 */
function stand(block: boolean, width: number, depth: number, shoulder: number) {
  const neck: number = block ? 0.1 : 0.08;
  /** From the side of the neck in front to the side. */
  const quarterOf = (
    deep: number,
  ): readonly (readonly [x: number, z: number])[] => block
    ? [[neck, deep], [width, 0.035]]
    : [[neck, deep], ...[[0, 1], [Math.SQRT1_2, Math.SQRT1_2], [1, 0]].map((
      [x, z],
    ) =>
        [width - ROUND * (1 - x!), deep - ROUND * (1 - z!)] as const)];
  const contourOf = (
    deep: number,
  ): readonly (readonly [x: number, z: number])[] => {
    const right = [
      ...quarterOf(deep),
      ...quarterOf(deep).map(([x, z]) => [x, -z] as const).reverse(),
    ];
    return [...right, ...right.map(([x, z]) => [-x, -z] as const)];
  };
  const contour = contourOf(depth);
  const count: number = contour.length;
  const half: number = count / 2;
  const top = (x: number): number => HEIGHT -
    (block ? 0 : FALL * (Math.abs(x) - neck));
  return {
    type: "surface" as const,
    positions: [
      ...[0, CHEST].flatMap((y) => contour.flatMap(([x, z]) => [x, y, z])),
      ...contourOf(block ? depth : shoulder).flatMap(([x, z]) => [x, top(x), z]),
    ],
    indices: contour.flatMap((_, i) => {
      const j: number = (i + 1) % count;
      return [
        ...[0, count].flatMap((row) => [i, j, count + j, i, count + j, count + i].map((
          corner,
        ) => row + corner)),
        ...(i > 0 && j > 0 ? [0, j, i] : []),
      ];
      // The top is both shoulders and what lies between them.
    }).concat([
      ...[0, half].flatMap((first) => Array.from({ length: half - 2 }, (_, k) => [first, first + k + 1, first + k + 2]).flat()),
      count - 1, 0, half - 1, count - 1, half - 1, half,
    ].map((corner) => 2 * count + corner)),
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
function vest(
  density: number,
): Parameters<typeof Archetypes.AutoMovieArchetypeShirt.block>[0] {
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
    slope: { front: 13, back: 13 },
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
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}
