import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type { IAutoMovieRecoveryError, IAutoMovieRecoveryResult } from "../contracts";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IDirection } from "./IDirection";
import type { IGuideArc } from "./IGuideArc";
import type { IGuideRow } from "./IGuideRow";
import type { IGuideSite } from "./IGuideSite";
import type { IRadialPoint } from "./IRadialPoint";
import { guideDirection } from "./guideDirection";
import { heightProfile } from "./heightProfile";
import { measureGuideArc } from "./measureGuideArc";
import { measureGuideCuts } from "./measureGuideCuts";
import { polarRow } from "./polarRow";
import { radiusAt } from "./radiusAt";
import { validateGuideHeldOut } from "./validateGuideHeldOut";

/**
 * Split only an offending angular sector, retaining its unaffected neighbors.
 * One longitudinal ray has the same direction at every station even when
 * extrema coalesce or the first edge changes. A split belongs to a measured
 * corner or a template corner, so the candidate set is finite.
 *
 * @reference [Ramer, 1972](https://quaoar.su/files/papers/misc/ramer1972.pdf)
 * motivates subdivision at the worst discrepancy, here shared by every cut.
 */
export function discoverGuides(input: AutoMovieRecoveryGuideFitting.IRequest): IAutoMovieRecoveryResult<AutoMovieRecoveryGuideFitting.IFit> {
  const operator: string = "radial-guides/1";
  const { sections, toleranceMm, maxGuides, heldOut } = input;
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const validTolerance: boolean = toleranceMm > 0 && toleranceMm < Infinity && toleranceMm - toleranceMm === 0;
  if (!validTolerance)
    errors.push(recoveryAdmissionFinding("$input.toleranceMm", toleranceMm, "Positive millimetres.",
      "The fitting tolerance must be positive.", "Specify the allowed radial error."));
  if (maxGuides !== undefined && (!Number.isSafeInteger(maxGuides) || maxGuides < 0))
    errors.push(recoveryAdmissionFinding("$input.maxGuides", maxGuides, "A nonnegative safe integer.",
      "The guide budget is invalid.", "Give a whole number of profiles or omit the budget."));
  if (sections.length < 2)
    errors.push(recoveryAdmissionFinding("$input.sections", sections.length, "At least two sections.",
      "One section cannot establish a longitudinal profile.", "Supply distinct cuts."));
  const rows: IGuideRow[] = [];
  for (const [i, section] of sections.entries()) {
    const path: string = `$input.sections[${i}]`;
    // A translated pair of stations can span more than the binary64 range.
    const ordered: boolean = Math.abs(section.stationMm) < Infinity && (i === 0 ||
      (section.stationMm > sections[i - 1]!.stationMm && section.stationMm - sections[0]!.stationMm < Infinity));
    if (!ordered)
      errors.push(recoveryAdmissionFinding(path + ".stationMm", section.stationMm, "Increasing stations.",
        "The station interval is reversed, repeated or overflows.", "Use ordered local coordinates."));
    const row: IGuideRow | null = polarRow(section);
    if (row === null)
      errors.push(recoveryAdmissionFinding(path + (section.closed ? ".pointsMm" : ".closed"),
        section.closed ? section.pointsMm.length : false, "A closed loop strictly star-shaped about the axis.",
        "The boundary does not define a single positive radius in each direction.",
        "Isolate a continuous band with a common interior axis."));
    else rows.push(row);
  }
  let heldOutRows: IGuideRow[] = [];
  const trainingStationsMm: number[] = sections.map((section) => section.stationMm);
  if ((heldOut?.length ?? 0) > 0) {
    const admitted = validateGuideHeldOut(heldOut!, trainingStationsMm, "$input.heldOut");
    errors.push(...admitted.errors);
    heldOutRows = admitted.rows;
  }
  if (errors.length) return interruptedRecovery(operator, { success: false, value: null, errors });

  const reference: IGuideRow = rows[Math.floor(rows.length / 2)]!;
  // Fit the rays callers will actually decode. Keep the original Cartesian
  // directions on the measured side to expose losses in angle encoding.
  const template: IRadialPoint[] = reference.points.map(({ angle, radiusMm }): IRadialPoint =>
    ({ ...guideDirection(angle), radiusMm }));
  const work: Pick<AutoMovieRecoveryGuideFitting.IFit, "boundaryChecks" | "profileChecks"> = { boundaryChecks: 0, profileChecks: 0 };
  const sites: Map<number, AutoMovieRecoveryGuideFitting.IRay> = new Map();
  for (const { angle, radiusMm } of template) sites.set(angle, { angle, radiusMm });
  const arcs: IGuideArc[] = [measureGuideArc(rows, template, template[0]!, template[0]!, work)];
  const added: number[] = [];
  let count: number = 0;
  let worst: IGuideArc = arcs[0]!;
  let best: IGuideArc = worst;
  let retained: number = 0;
  while (worst.miss < Infinity && worst.miss > toleranceMm && count !== maxGuides) {
    const { angle } = worst.witness;
    if (sites.get(angle)?.profile) break;
    const direction: IDirection = guideDirection(angle);
    const ray: IRadialPoint = { ...direction, radiusMm: radiusAt(template, direction) };
    if (ray.radiusMm === Infinity) break;
    // Reserve half the discrepancy for height reduction. The final arc check
    // also measures any amplification of the radial scale between guide rays.
    const profile: [number, number][] = heightProfile(rows, ray, toleranceMm / 2, work);
    if (profile.some(([, radius]): boolean => radius === Infinity)) break;
    const site: IGuideSite = { ...ray, profile };
    sites.set(angle, { angle, radiusMm: ray.radiusMm, profile });
    added.push(angle);
    if (count === 0) arcs[0] = measureGuideArc(rows, template, site, site, work);
    else {
      arcs[arcs.indexOf(worst)] = measureGuideArc(rows, template, worst.start, site, work);
      arcs.push(measureGuideArc(rows, template, site, worst.end, work));
    }
    ++count;
    worst = arcs[0]!;
    for (const arc of arcs) if (arc.miss > worst.miss) worst = arc;
    if (worst.miss < best.miss) {
      best = worst;
      retained = count;
    }
  }
  // A new scale constraint can worsen another part of its sector. Roll back
  // just the extra rays on interruption, without copying prior polygons.
  if (retained < count) {
    for (let i: number = retained; i < count; ++i) sites.delete(added[i]!);
    for (const { angle, radiusMm } of template)
      if (!sites.has(angle)) sites.set(angle, { angle, radiusMm });
    worst = best;
  }

  // A later split can make an earlier guide redundant. Recheck the two
  // neighboring sectors as one, keeping each removal only at equal accuracy.
  if (count > 1 && worst.miss <= toleranceMm) {
    arcs.sort((a: IGuideArc, b: IGuideArc): number => a.start.angle - b.start.angle);
    const original: Set<number> = new Set(template.map((ray: IRadialPoint): number => ray.angle));
    let kept: number = 0;
    let i: number = 0;
    while (arcs.length > 1 && kept < arcs.length) {
      const prev: number = i === 0 ? arcs.length - 1 : i - 1;
      const arc: IGuideArc = arcs[i]!;
      const merged: IGuideArc = measureGuideArc(rows, template, arcs[prev]!.start, arc.end, work);
      if (merged.miss <= toleranceMm) {
        const { angle, radiusMm } = arc.start;
        if (original.has(angle)) sites.set(angle, { angle, radiusMm });
        else sites.delete(angle);
        arcs[prev] = merged;
        arcs.splice(i, 1);
        i = i === 0 ? arcs.length - 1 : i - 1;
        kept = 0;
      } else {
        i = (i + 1) % arcs.length;
        ++kept;
      }
    }
    worst = arcs[0]!;
    for (const arc of arcs) if (arc.miss > worst.miss) worst = arc;
  }
  const value: AutoMovieRecoveryGuideFitting.IFit = {
    model: {
      intervalMm: [rows[0]!.stationMm, rows[rows.length - 1]!.stationMm],
      clockwise: reference.clockwise,
      rays: [...sites.values()].sort((a: AutoMovieRecoveryGuideFitting.IRay, b: AutoMovieRecoveryGuideFitting.IRay): number => a.angle - b.angle),
    },
    templateMm: reference.stationMm,
    errorMm: worst.miss,
    ...work,
    trainingStationsMm,
    heldOutErrorsMm: [],
    heldOutErrorMm: null,
  };
  const held = heldOutRows.length > 0
    ? measureGuideCuts(value.model, heldOutRows, toleranceMm, "$input.heldOut")
    : null;
  if (held !== null) {
    value.heldOutErrorsMm = held.errorsMm;
    value.heldOutErrorMm = held.errorMm;
  }
  const validationFindings = held?.findings ?? [];
  if (worst.miss <= toleranceMm) {
    return completeRecovery(operator, validationFindings.length ? "partial" : "complete", value, [], validationFindings);
  }
  const { errors: undecided } = undecidedRecoveryFinding("$input.sections",
    { termination: count === maxGuides ? "exhausted" : "stalled", residual: worst.miss, bound: toleranceMm, unit: "mm" },
    "Each observed polygon meets the requested tolerance.",
    `Tried ${count} guides and retained ${retained} with ${worst.miss} mm paired discrepancy.`,
    "Check the available profiles and the section axis.");
  return {
    success: false,
    operator,
    type: "undecided",
    value,
    errors: [...undecided, ...validationFindings],
    undecided,
  };
}
