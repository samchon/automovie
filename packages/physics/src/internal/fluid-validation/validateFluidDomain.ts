import {
  AutoMovieGeometryVector3,
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryValidationDiagnosticsOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintValidation,
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrain,
  IAutoMovieFluidEmitter,
  IAutoMovieFluidSource,
  IAutoMovieValidateFluidDomain,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { fluidCourantNumber } from "../fluid-courant/fluidCourantNumber";
import { identity } from "./identity";
import { integer } from "./integer";
import { length } from "./length";
import { positive } from "./positive";
import { site } from "./site";
import { window } from "./window";

const lengthVector3 = AutoMovieGeometryVector3.length;

/**
 * Validate a fluid domain's lattice, scalars, design-depth
 * Courant stability, per-cell arrays, and declared sources, drains and emitters.
 */
export function validateFluidDomain(
  props: IAutoMovieValidateFluidDomain.IProps,
): IAutoMovieConstraintValidation {
  const domain: IAutoMovieFluidDomain = props.domain;
  const out: IAutoMovieViolationCollector = new AutoMovieGeometryViolationCollector();
  const root: string = "$input";

  const columns: number = domain.grid.columns;
  const rows: number = domain.grid.rows;
  integer(out, `${root}.grid.columns`, "grid columns", columns, 1, Infinity);
  integer(out, `${root}.grid.rows`, "grid rows", rows, 1, Infinity);
  positive(out, `${root}.grid.cellX`, "cell size x", domain.grid.cellX);
  positive(out, `${root}.grid.cellZ`, "cell size z", domain.grid.cellZ);
  const cells: number = columns * rows;

  const solver: IAutoMovieFluidDomain["solver"] = domain.solver;
  positive(
    out,
    `${root}.solver.fixedStepDuration`,
    "fixed step",
    solver.fixedStepDuration,
  );
  positive(out, `${root}.solver.gravity`, "gravity", solver.gravity);
  AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
    solver.drag,
    `${root}.solver.drag`,
    0,
    Infinity,
    "drag",
    out.items,
  );
  AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
    solver.dryDepth,
    `${root}.solver.dryDepth`,
    0,
    Infinity,
    "dry depth",
    out.items,
  );
  positive(
    out,
    `${root}.solver.referenceDepth`,
    "reference depth",
    solver.referenceDepth,
  );
  integer(
    out,
    `${root}.solver.maxSteps`,
    "max steps",
    solver.maxSteps,
    1,
    Infinity,
  );

  // The preceding scalar checks own the findings for nonpositive operands.
  const courant: number | null = [
    solver.fixedStepDuration,
    solver.gravity,
    solver.referenceDepth,
    domain.grid.cellX,
    domain.grid.cellZ,
  ].every((value: number): boolean => value > 0)
    ? fluidCourantNumber(domain)
    : null;
  if (courant !== null && courant > 1)
    out.push(
      "range",
      `${root}.solver.fixedStepDuration`,
      `the explicit shallow-water step is stable only while dt·sqrt(g·referenceDepth)·sqrt(1/dx² + 1/dz²) <= 1, but the Courant number is ${courant}`,
      solver.fixedStepDuration,
      courant - 1,
    );

  length(out, `${root}.bed`, "bed", domain.bed.length, cells);
  length(out, `${root}.depth`, "depth", domain.depth.length, cells);
  length(out, `${root}.solid`, "solid", domain.solid.length, cells);
  // A broken design depth is named at its own field, not again at every cell.
  const deepest: number =
    solver.referenceDepth > 0 ? solver.referenceDepth : Infinity;
  domain.depth.forEach((value: number, index: number): void => {
    AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
      value,
      `${root}.depth[${index}]`,
      0,
      deepest,
      "fluid depth",
      out.items,
    );
    if (domain.solid[index] === true && value !== 0)
      out.push(
        "type",
        `${root}.depth[${index}]`,
        "a solid cell must hold no fluid",
        value,
      );
  });

  const sourceIds: Set<string> = new Set<string>();
  domain.sources.forEach(
    (source: IAutoMovieFluidSource, index: number): void => {
      const path: string = `${root}.sources[${index}]`;
      identity(out, path, "source", source.id, sourceIds);
      site(out, path, domain, source.column, source.row);
      AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
        source.flowRate,
        `${path}.flowRate`,
        0,
        Infinity,
        "source flow rate",
        out.items,
      );
      window(out, path, source.start, source.end);
    },
  );

  const drainIds: Set<string> = new Set<string>();
  domain.drains.forEach((drain: IAutoMovieFluidDrain, index: number): void => {
    const path: string = `${root}.drains[${index}]`;
    identity(out, path, "drain", drain.id, drainIds);
    site(out, path, domain, drain.column, drain.row);
    AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
      drain.flowRate,
      `${path}.flowRate`,
      0,
      Infinity,
      "drain flow rate",
      out.items,
    );
    window(out, path, drain.start, drain.end);
  });

  const emitterIds: Set<string> = new Set<string>();
  domain.emitters.forEach((
    emitter: IAutoMovieFluidEmitter,
    index: number,
  ): void => {
    const path: string = `${root}.emitters[${index}]`;
    identity(out, path, "emitter", emitter.id, emitterIds);
    site(out, path, domain, emitter.column, emitter.row);
    positive(out, `${path}.rate`, "emitter rate", emitter.rate);
    positive(out, `${path}.lifetime`, "emitter lifetime", emitter.lifetime);
    AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
      emitter.speed,
      `${path}.speed`,
      0,
      Infinity,
      "emitter speed",
      out.items,
    );
    AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
      emitter.spread,
      `${path}.spread`,
      0,
      1,
      "emitter spread",
      out.items,
    );
    positive(out, `${path}.size`, "drop size", emitter.size);

    // Match the sampler's norm helper, including its hypot fallback for failed
    // squares.
    const axis: IAutoMovieFluidEmitter["direction"] = emitter.direction;
    if (lengthVector3(axis) === 0)
      out.push(
        "type",
        `${path}.direction`,
        "emitter direction must be a non-zero vector",
        axis,
      );
  });

  return out.toValidation();
}
