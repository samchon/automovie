import type {
  IAutoMovieRigMaterial,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsPressing } from "../../services/AutoMoviePhysicsPressing";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { comparePressure } from "./comparePressure";
import { readLayerDepth } from "./readLayerDepth";

/** Read how deep a load presses each of two materials, and how much of that stays. */
export function pressMaterials(
  { materials, force, area }: AutoMoviePhysicsPressing.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsPressing.IPressed, AutoMoviePhysicsPressing.IPressed> {
  const told: IFinding[] = [];
  // Dividing the load by the contact area can overflow.
  const measured = force > 0 && area > 0 ? force / area : 0;
  const exceeded = !Number.isFinite(force) || measured === Infinity;
  const load = force >= 0 && !exceeded ? force : 0;
  if (force < 0 || exceeded)
    told.push(createFinding(
      PRODUCER,
      "range",
      exceeded ? null : force,
      "a non-negative load with a representable pressure",
      `The touch load of ${force} newtons is invalid or overflows the pressure calculation. Zero load is taken.`,
      "Give a non-negative force and a matching area.",
    ));
  if (load > 0 && area <= 0)
    told.push(createFinding(PRODUCER, "range", [load, area], "an area above 0 square metres", `A load of ${load} newtons lies on ${area} square metres. Matter with measured rows gives way under it as far as it can.`, "Give the area of the touch."));
  if (load === 0)
    return answerWith<AutoMoviePhysicsPressing.IPressed>({ depths: [0, 0], stays: [0, 0] }, told);
  const pressure = area > 0 ? measured : Infinity;
  function sink(material: IAutoMovieRigMaterial | null): number {
    if (!material?.pressed)
      return Math.min((material?.compliance ?? 0) * load, material?.maximumCompression ?? Infinity);
    const { pressed } = material;
    const { rows, area: face } = pressed;
    const last = rows[rows.length - 1]!;
    const depth = readLayerDepth(pressed, load, area);
    if (area > 0 && comparePressure(load, area, last.force, face) > 0) {
      const most: number = last.force / face;
      told.push(createFinding(PRODUCER, "range", [pressure, most], "a pressure within the measured rows", `"${material.id}" was pressed with at most ${most} pascals and carries ${pressure} here. Its rows go on as steeply as before, and it gives way by ${depth} metres.`, "Measure it under a greater force, or let the load lie on a larger area."));
    }
    return depth;
  }
  for (const [side, material] of materials.entries())
    if (material === null)
      told.push(createFinding(PRODUCER, "missing", side, "a material on each side", `Nobody states what the ${side === 0 ? "first" : "second"} side is made of. It is taken to give way by nothing under ${load} newtons.`, "Name the material of that side."));
  const [first, second] = materials;
  const depths: readonly [number, number] = [sink(first), sink(second)];
  return answerWith({
    depths,
    stays: [
      (first?.pressed?.keeps ?? 0) * depths[0],
      (second?.pressed?.keeps ?? 0) * depths[1],
    ] as const,
  }, told);
}

const PRODUCER: string = "AutoMoviePhysicsPressing.press";
