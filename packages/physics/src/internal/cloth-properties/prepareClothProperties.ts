import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsGarmentSheet } from "../../garment/AutoMoviePhysicsGarmentSheet";
import type { AutoMoviePhysicsClothProperties } from "../../services/AutoMoviePhysicsClothProperties";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFindingReport } from "../findings/IFindingReport";
import { WATER } from "../influence/WATER";
import { clothFlexuralRigidity } from "./clothFlexuralRigidity";

/**
 * Resolve general sheet cloth properties from explicit material inputs.
 *
 * Thickness is taken directly from `thickness` or derived from areal mass and
 * `bulkDensity` (`density / bulkDensity`). Flexural rigidity is taken directly
 * from `bending` or derived from `bendingLength` and `gravity` by Peirce's law
 * `B = density * gravity * bendingLength^3`.
 *
 * Where a required material property is omitted, a named `missing` finding is
 * recorded and a subject-free fallback is returned so callers never refuse:
 * water-equivalent thickness (`density / 1000`, using the SI water density)
 * when both `thickness` and `bulkDensity` are absent, and zero flexural
 * rigidity (`0` N·m, a limp membrane) when both `bending` and `bendingLength`
 * are absent. Out-of-range explicit values record `range` error findings.
 */
export function prepareClothProperties(
  props: AutoMoviePhysicsClothProperties.IProps,
): IAutoMovieStagingResult<
  AutoMoviePhysicsGarmentSheet.ICloth,
  AutoMoviePhysicsGarmentSheet.ICloth
> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsClothProperties.prepare",
  );
  const id: string = props.id !== undefined && props.id.length > 0
    ? props.id
    : "cloth";

  const densityValid: boolean = props.density > 0 && Number.isFinite(props.density);
  const density: number = densityValid ? props.density : 0;
  if (!densityValid)
    report.tell(
      "range",
      props.density,
      "an areal density above 0 kg/m²",
      `Cloth "${id}" states an areal density of ${props.density} kg/m². 0 kg/m² is taken for derived thickness and bending.`,
      "State a finite areal density above 0 kg/m².",
    );

  const thickness: number = resolveThickness(id, density, props, report);
  const bending: number = resolveBending(id, density, props, report);
  const warp: number | null = resolveStretch(id, "warp", props.warp, report);
  const weft: number | null = resolveStretch(id, "weft", props.weft, report);
  const shear: number | null = resolveStretch(id, "shear", props.shear, report);
  const damping: number | undefined = resolveDamping(id, props.damping, report);

  const cloth: AutoMoviePhysicsGarmentSheet.ICloth = {
    id,
    thickness,
    warp,
    weft,
    shear,
    bending,
    ...(damping === undefined ? {} : { damping }),
  };
  return answerWith(cloth, report.findings);
}

function resolveThickness(
  id: string,
  density: number,
  props: AutoMoviePhysicsClothProperties.IProps,
  report: IFindingReport,
): number {
  if (props.thickness !== undefined) {
    if (props.thickness > 0 && Number.isFinite(props.thickness))
      return props.thickness;
    report.tell(
      "range",
      props.thickness,
      "a thickness above 0 m",
      `Cloth "${id}" states a thickness of ${props.thickness} m. A derived thickness is taken instead.`,
      "State a finite thickness above 0 m.",
    );
  }
  if (props.bulkDensity !== undefined) {
    if (props.bulkDensity > 0 && Number.isFinite(props.bulkDensity))
      return density / props.bulkDensity;
    report.tell(
      "range",
      props.bulkDensity,
      "a bulk density above 0 kg/m³",
      `Cloth "${id}" states a bulk density of ${props.bulkDensity} kg/m³. Water-equivalent thickness (${density / WATER} m) is taken instead.`,
      "State a finite bulk density above 0 kg/m³.",
    );
    return density / WATER;
  }
  const waterThickness: number = density / WATER;
  if (props.thickness === undefined)
    report.tell(
      "missing",
      density,
      "thickness (m) or bulkDensity (kg/m³)",
      `Cloth "${id}" states neither thickness nor bulk density. Water-equivalent thickness (${waterThickness} m at ${WATER} kg/m³) is taken.`,
      "State thickness in metres or bulkDensity in kilograms per cubic metre.",
    );
  return waterThickness;
}

function resolveBending(
  id: string,
  density: number,
  props: AutoMoviePhysicsClothProperties.IProps,
  report: IFindingReport,
): number {
  if (props.bending !== undefined) {
    if (props.bending >= 0 && Number.isFinite(props.bending))
      return props.bending;
    report.tell(
      "range",
      props.bending,
      "a flexural rigidity of 0 N·m or more",
      `Cloth "${id}" states a flexural rigidity of ${props.bending} N·m. 0 N·m (limp sheet) is taken instead.`,
      "State a finite flexural rigidity of 0 N·m or more.",
    );
    return 0;
  }
  if (props.bendingLength !== undefined) {
    if (!(props.bendingLength >= 0) || !Number.isFinite(props.bendingLength)) {
      report.tell(
        "range",
        props.bendingLength,
        "a bending length of 0 m or more",
        `Cloth "${id}" states a bending length of ${props.bendingLength} m. 0 N·m (limp sheet) is taken instead.`,
        "State a finite bending length of 0 m or more.",
      );
      return 0;
    }
    if (props.bendingLength === 0) return 0;
    if (props.gravity === undefined) {
      report.tell(
        "missing",
        props.bendingLength,
        "gravity (m/s²) above 0 to evaluate Peirce's law",
        `Cloth "${id}" states a bending length of ${props.bendingLength} m without gravity. 0 N·m (limp sheet) is taken.`,
        "Supply gravity in m/s² alongside bendingLength, or state bending directly in N·m.",
      );
      return 0;
    }
    if (!(props.gravity > 0) || !Number.isFinite(props.gravity)) {
      report.tell(
        "range",
        props.gravity,
        "gravity above 0 m/s²",
        `Cloth "${id}" states gravity of ${props.gravity} m/s². 0 N·m (limp sheet) is taken.`,
        "Supply a finite gravity magnitude above 0 m/s².",
      );
      return 0;
    }
    return clothFlexuralRigidity(density, props.gravity, props.bendingLength);
  }
  report.tell(
    "missing",
    null,
    "bending (N·m) or bendingLength (m) with gravity (m/s²)",
    `Cloth "${id}" states neither flexural rigidity nor bending length. 0 N·m (limp sheet without bending resistance) is taken.`,
    "State bending in N·m, or bendingLength in m together with gravity in m/s².",
  );
  return 0;
}

function resolveStretch(
  id: string,
  axis: "warp" | "weft" | "shear",
  value: number | null | undefined,
  report: IFindingReport,
): number | null {
  if (value === undefined || value === null) return null;
  if (value >= 0 && Number.isFinite(value)) return value;
  report.tell(
    "range",
    value,
    `${axis} stiffness of 0 N/m or more`,
    `Cloth "${id}" states a ${axis} stiffness of ${value} N/m. Inextensible (${axis}: null) is taken instead.`,
    `State a finite ${axis} stiffness of 0 N/m or more, or null.`,
  );
  return null;
}

function resolveDamping(
  id: string,
  value: number | undefined,
  report: IFindingReport,
): number | undefined {
  if (value === undefined) return undefined;
  if (value >= 0 && Number.isFinite(value)) return value;
  report.tell(
    "range",
    value,
    "a Kelvin-Voigt retardation time of 0 s or more",
    `Cloth "${id}" states a damping time of ${value} s. Damping is left unstated.`,
    "State a finite retardation time of 0 s or more.",
  );
  return undefined;
}
