import type { IMpfb } from "./IMpfb";
import type { IMpfbDelta } from "./IMpfbDelta";
import type { IMpfbDesign } from "./IMpfbDesign";
import type { IMpfbGeometry } from "./IMpfbGeometry";
import type { IMpfbTarget } from "./IMpfbTarget";
import { readMpfbDelta } from "./readMpfbDelta";
import { readMpfbGeometry } from "./readMpfbGeometry";

/**
 * Compile each filename into a product of piecewise-linear basis weights.
 *
 * MPFB2's CC0 macro.json supplies the knots. The tensor product is also
 * described by Anny's phenotype_blendshape_weights (naver/anny, 8f35dc2d).
 * Only the varying axes and the fixed factors of the design contribute. No Blender objects are constructed.
 *
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2): the knots of its
 * macro targets and the rounding and the cutoff of weights
 * @reference [Anny](https://github.com/naver/anny): the product of the axes' weights
 */
export async function buildMpfb(
  obj: string,
  macro: string,
  targets: AsyncIterable<IMpfbTarget> | Iterable<IMpfbTarget>,
  design: Pick<IMpfbDesign, "group" | "axes" | "fixed">,
): Promise<IMpfb> {
  const geometry: IMpfbGeometry = readMpfbGeometry(obj, design.group);
  const axes: IPart[][] = readAxes(macro, design.axes);
  const fixed: [string, number][] = Object.entries(design.fixed);
  const slots: Map<string, number> = new Map(
    fixed.map(([name]: [string, number], i: number): [string, number] => [
      name,
      i,
    ]),
  );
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
        if (slot === undefined)
          throw new Error(`Unknown MPFB2 factor ${name}.`);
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
        throw new Error(`Expected ${axes.length} MPFB2 body parameters.`);
      const weights: Float64Array = new Float64Array(slots.size);
      for (const [name, weight] of fixed) weights[slots.get(name)!] = weight;
      for (let i: number = 0; i < axes.length; ++i) {
        const value: number = parameters[i];
        if (!(value >= 0 && value <= 1))
          throw new Error(`MPFB2 parameter ${i} must be in [0, 1].`);
        // Adjacent segments share their end label. In a gap, hold that
        // label at unit weight. A blank label means no displacement.
        const part: IPart = axes[i].find((p: IPart): boolean => value <= p.highest)!;
        const t: number = Math.max(0, (value - part.lowest) / (part.highest - part.lowest));
        if (part.low)
          weights[slots.get(part.low)!] = Number((1 - t).toFixed(4));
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

interface IPart {
  lowest: number;
  highest: number;
  low: string;
  high: string;
}

interface IBlend extends IMpfbDelta {
  factors: number[];
}

/** Reject incomplete knot tables before generating any samples. */
function readAxes(macro: string, names: readonly string[]): IPart[][] {
  const data: unknown = JSON.parse(macro);
  if (!data || typeof data !== "object" || !("macrotargets" in data))
    throw new Error("Missing MPFB2 macrotargets.");
  const table: unknown = data.macrotargets;
  if (!table || typeof table !== "object")
    throw new Error("Invalid MPFB2 macrotargets.");
  return names.map((name: string): IPart[] => {
    const axis: unknown = Object.getOwnPropertyDescriptor(table, name)?.value;
    if (
      !axis || typeof axis !== "object" || !("parts" in axis) || !Array.isArray(axis.parts)
    )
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
    if (
      !parts.length || parts[0].lowest > 0 || parts[parts.length - 1].highest < 1
    )
      throw new Error(`Incomplete MPFB2 domain for ${name}.`);
    return parts;
  });
}
