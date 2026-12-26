import type {
  IAutoMovieRigMaterial,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsPressing } from "../../services/AutoMoviePhysicsPressing";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { prepareLayers } from "./prepareLayers";

/** Read how deep a load presses each of two materials, and how much of that stays. */
export function pressMaterials(
  { materials, force, area }: AutoMoviePhysicsPressing.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsPressing.IPressed, AutoMoviePhysicsPressing.IPressed> {
  const told: IFinding[] = [];
  const validForce: boolean = Number.isFinite(force) && force >= 0;
  if (!validForce)
    told.push(createFinding(
      PRODUCER,
      "range",
      Number.isFinite(force) ? force : null,
      "a finite load of at least 0 newtons",
      `The touch load is ${force} newtons, which is negative or not finite. Zero load is taken.`,
      "Give a finite non-negative force.",
    ));
  const load: number = validForce ? force : 0;
  if (load > 0 && !(area > 0))
    told.push(createFinding(PRODUCER, "range", Number.isFinite(area) ? [force, area] : [force], "an area above 0 square metres", `A load of ${force} newtons lies on ${area} square metres. Matter with measured rows gives way under it as far as it can.`, "Give the area of the touch."));
  const pressure: number = load === 0 ? 0 : area > 0 ? load / area : Infinity;
  function sink(material: IAutoMovieRigMaterial | null): number {
    if (!material?.pressed)
      return Math.min((material?.compliance ?? 0) * load, material?.maximumCompression ?? Infinity);
    const { pressed } = material;
    const [depth] = prepareLayers([{ side: 0, pressed }]).reach(pressure, true);
    const most: number = pressed.rows[pressed.rows.length - 1].force / pressed.area;
    if (pressure > most && area > 0)
      told.push(createFinding(PRODUCER, "range", [pressure, most], "a pressure within the measured rows", `"${material.id}" was pressed with at most ${most} pascals and carries ${pressure} here. Its rows go on as steeply as before, and it gives way by ${depth} metres.`, "Measure it under a greater force, or let the load lie on a larger area."));
    return depth;
  }
  // Without a load nothing gives way, whatever it is made of.
  if (load > 0)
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
