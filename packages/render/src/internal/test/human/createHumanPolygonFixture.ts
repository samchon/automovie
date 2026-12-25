import type { IAutoMovieFigureBone } from "@automovie/interface";

import type { IAutoMovieRenderFigureBonePlacement } from "../../../scene/skeletal/IAutoMovieRenderFigureBonePlacement";
import type { IAutoMovieRenderFigureSkeleton } from "../../../scene/skeletal/IAutoMovieRenderFigureSkeleton";

/**
 * Synthetic rest joints for portable polygon rendering tests; the polygon reads
 * the skeleton alone.
 */
export function createHumanPolygonFixture(): Pick<
  IAutoMovieRenderFigureSkeleton.IOutput,
  "bones" | "posed"
> {
  const bones: IAutoMovieFigureBone[] = [];
  function add(
    bone: string,
    parent: string | null,
    position: [number, number, number],
    radius: number = 0.04,
    tip?: [number, number, number],
  ): void {
    bones.push({ bone, parent, position, radius, tip: tip ?? null });
  }
  add("hips", null, [0, 0.9, 0], 0.08);
  add("spine", "hips", [0, 1.1, 0], 0.07);
  add("chest", "spine", [0, 1.3, 0], 0.08);
  add("neck", "chest", [0, 1.5, 0], 0.04);
  add("head", "neck", [0, 1.6, 0], 0.08, [0, 1.78, 0]);
  for (const side of ["left", "right"]) {
    const sign: number = side === "left" ? 1 : -1;
    add(`${side}UpperArm`, "chest", [sign * 0.2, 1.4, 0]);
    add(`${side}LowerArm`, `${side}UpperArm`, [sign * 0.3, 1.35, 0.25]);
    add(`${side}Hand`, `${side}LowerArm`, [sign * 0.3, 1.3, 0.45]);
    for (const [index, digit] of [
      "Index",
      "Middle",
      "Ring",
      "Little",
    ].entries()) {
      const x: number = sign * (0.25 + index * 0.03);
      add(`${side}${digit}Proximal`, `${side}Hand`, [x, 1.3, 0.55], 0.01, [
        x,
        1.3,
        0.65,
      ]);
    }
    add(`${side}UpperLeg`, "hips", [sign * 0.1, 0.9, 0], 0.06);
    add(`${side}LowerLeg`, `${side}UpperLeg`, [sign * 0.1, 0.5, 0], 0.05);
    add(`${side}Subtalar`, `${side}LowerLeg`, [sign * 0.1, 0.1, 0]);
    add(`${side}Midfoot`, `${side}Subtalar`, [sign * 0.1, 0.07, 0.1]);
    add(`${side}ToeA`, `${side}Midfoot`, [sign * 0.08, 0.05, 0.25], 0.015, [
      sign * 0.08,
      0.05,
      0.3,
    ]);
    add(`${side}ToeB`, `${side}Midfoot`, [sign * 0.12, 0.05, 0.25], 0.015, [
      sign * 0.12,
      0.05,
      0.3,
    ]);
  }
  return {
    bones,
    posed: bones.map(
      (bone: IAutoMovieFigureBone): IAutoMovieRenderFigureBonePlacement => ({
        bone: bone.bone,
        position: { x: bone.position[0], y: bone.position[1], z: bone.position[2] },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
    ),
  };
}
