import {
  type IMpfbDelta,
  type IMpfbGeometry,
  readMpfbDelta,
  readMpfbGeometry,
} from "./readMpfbGeometry";

export interface IMpfb {
  /** Body quads in source order, indexed from zero. */
  faces: readonly (readonly number[])[];
  vertexCount: number;
  /** Decode a local sculpt displacement against the same OBJ index domain. */
  displacement(text: string): IMpfbDelta;
  /**
   * Return fresh XYZ triples in metres with Z up and the lowest point at zero.
   *
   * Pass gender, age, muscle, weight, proportions and height in [0, 1].
   * These are dimensionless MPFB2 controls. Cup size and firmness stay at
   * their neutral setting, and each ancestry channel retains its 0.33 default.
   * Helpers, local sculpting targets, posing and subdivision are excluded.
   */
  mesh(parameters: readonly number[]): Float64Array;
}

export interface IMpfbTarget {
  name: string;
  text: string;
}

interface IPart {
  lowest: number;
  highest: number;
  low: string;
  high: string;
}

interface IBlend extends IMpfbDelta {
  factors: number[];
}

/**
 * Compile each filename into a product of piecewise-linear basis weights.
 *
 * MPFB2's CC0 macro.json supplies the knots. The tensor product is also
 * described by Anny's phenotype_blendshape_weights (naver/anny, 8f35dc2d).
 * Only the six varying axes and the three fixed ancestry channels contribute
 * to these four target families. No Blender objects are constructed.
 */
export async function buildMpfb(
  obj: string,
  macro: string,
  targets: AsyncIterable<IMpfbTarget> | Iterable<IMpfbTarget>,
): Promise<IMpfb> {
  const geometry: IMpfbGeometry = readMpfbGeometry(obj);
  const axes: IPart[][] = readAxes(macro);
  const slots: Map<string, number> = new Map([
    ["asian", 0],
    ["african", 1],
    ["caucasian", 2],
  ]);
  for (const parts of axes)
    for (const part of parts)
      for (const key of [part.low, part.high])
        if (key && !slots.has(key)) slots.set(key, slots.size);
  const blends: IBlend[] = [];
  for await (const target of targets) {
    const factors: number[] = target.name
      .replace(/^universal-/, "")
      .split("-")
      .map((name: string): number => {
        const slot: number | undefined = slots.get(name);
        if (slot === undefined) throw new Error(`Unknown MPFB2 factor ${name}.`);
        return slot;
      });
    const delta: IMpfbDelta = readMpfbDelta(target.text, geometry);
    if (delta.offsets.length) blends.push({ factors, ...delta });
  }
  return {
    faces: geometry.faces,
    vertexCount: geometry.base.length / 3,
    displacement: (text: string): IMpfbDelta => readMpfbDelta(text, geometry),
    mesh(parameters: readonly number[]): Float64Array {
      if (parameters.length !== axes.length)
        throw new Error("Expected six MPFB2 body parameters.");
      const weights: Float64Array = new Float64Array(slots.size);
      weights.fill(0.33, 0, 3);
      for (let i: number = 0; i < axes.length; ++i) {
        const value: number = parameters[i];
        if (!(value >= 0 && value <= 1))
          throw new Error(`MPFB2 parameter ${i} must be in [0, 1].`);
        // Adjacent segments share their end label. In a gap, hold that
        // label at unit weight. A blank label means no displacement.
        const part: IPart = axes[i].find((p: IPart): boolean => value <= p.highest)!;
        const t: number = Math.max(0, (value - part.lowest) / (part.highest - part.lowest));
        if (part.low) weights[slots.get(part.low)!] = Number((1 - t).toFixed(4));
        if (part.high) weights[slots.get(part.high)!] = Number(t.toFixed(4));
      }
      const vertices: Float64Array = geometry.base.slice();
      for (const { factors, offsets, values } of blends) {
        let weight: number = 1;
        for (const factor of factors) weight *= weights[factor];
        // MPFB2 uses four decimal component weights and retains products
        // strictly above one percent in its default macro stack.
        if (weight <= 0.01) continue;
        for (let j: number = 0; j < offsets.length; ++j) {
          const at: number = offsets[j];
          vertices[at] += weight * values[3 * j];
          vertices[at + 1] += weight * values[3 * j + 1];
          vertices[at + 2] += weight * values[3 * j + 2];
        }
      }
      let floor: number = Infinity;
      for (let j: number = 2; j < vertices.length; j += 3)
        floor = Math.min(floor, vertices[j]);
      for (let j: number = 2; j < vertices.length; j += 3) vertices[j] -= floor;
      return vertices;
    },
  };
}

/** Reject incomplete knot tables before generating any samples. */
function readAxes(macro: string): IPart[][] {
  const data: unknown = JSON.parse(macro);
  if (!data || typeof data !== "object" || !("macrotargets" in data))
    throw new Error("Missing MPFB2 macrotargets.");
  const table: unknown = data.macrotargets;
  if (!table || typeof table !== "object")
    throw new Error("Invalid MPFB2 macrotargets.");
  const names: string[] = ["gender", "age", "muscle", "weight", "proportions", "height"];
  return names.map((name: string): IPart[] => {
    const axis: unknown = Object.getOwnPropertyDescriptor(table, name)?.value;
    if (!axis || typeof axis !== "object" || !("parts" in axis) || !Array.isArray(axis.parts))
      throw new Error(`Missing MPFB2 axis ${name}.`);
    const parts: IPart[] = axis.parts;
    for (const [i, part] of parts.entries())
      if (
        !part ||
        !Number.isFinite(part.lowest) ||
        !Number.isFinite(part.highest) ||
        !(part.lowest < part.highest) ||
        typeof part.low !== "string" ||
        typeof part.high !== "string" ||
        (i > 0 && (part.lowest < parts[i - 1].highest || part.low !== parts[i - 1].high))
      )
        throw new Error(`Invalid MPFB2 knot in ${name}.`);
    if (!parts.length || parts[0].lowest > 0 || parts[parts.length - 1].highest < 1)
      throw new Error(`Incomplete MPFB2 domain for ${name}.`);
    return parts;
  });
}
