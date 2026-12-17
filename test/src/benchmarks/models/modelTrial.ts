import type { AutoMovieArchetype } from "@automovie/archetypes";
import type {
  IAutoMovieError,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import { createHash } from "node:crypto";

import type { IModelTrial } from "./IModelTrial";

/** Record one full model and the requested downstream physical facts. */
export function modelTrial(
  revision: string,
  input: unknown,
  model: AutoMovieArchetype,
  warnings: readonly IAutoMovieError[] | undefined,
  cache: IModelTrial["cache"] = "cold",
): IModelTrial {
  function digest(value: unknown): string {
    return createHash("sha256").update(JSON.stringify(value)).digest("hex");
  }
  const shapes: IAutoMoviePhysicalShape[] = model.shapes();
  const cells: ReadonlyArray<readonly [string, unknown]> = [
    ...model.convexCells,
  ];
  const topology: string = digest(
    model.parts.map(({ geometry }) =>
      geometry.type === "primitive"
        ? geometry.shape.type
        : geometry.type === "mesh"
          ? [geometry.mesh.positions.length, geometry.mesh.indices]
          : geometry.type,
    ),
  );
  const contacts: string[] = model.affordances.map((row): string => row.id);
  const diagnostics: string[] = (warnings ?? []).map((row) =>
    JSON.stringify(row),
  );
  const sites: ReturnType<typeof model.siteResult>[] = contacts.map((
    id: string,
  ) => {
    const result: ReturnType<typeof model.siteResult> = model.siteResult(id);
    if (!result.success)
      for (const error of result.errors)
        diagnostics.push(JSON.stringify([id, error]));
    for (const warning of result.warnings ?? [])
      diagnostics.push(JSON.stringify([id, warning]));
    return result;
  });
  return {
    revision,
    subject: model.id,
    stage: "construction",
    threads: 1,
    cache,
    inputs: digest([input, model.archetype, model.dimensions, model.provenance]),
    requests: ["model", "properties", "colliders", "sites"],
    parts: model.parts.map((part): string => part.id),
    instances: 1,
    primitives: model.parts.length,
    topology,
    detail: digest(shapes.map((shape) => shape.kind === "hull"
      ? [shape.kind, shape.points.length, shape.hull?.faces.length]
      : shape.kind)),
    contacts,
    backend: null,
    camera: null,
    diagnostics,
    // The model's rest getters and Map entries do not appear in JSON.
    output: digest([
      model, model.provenance, model.masses, model.properties, shapes,
      model.record, cells, model.spans, model.physicalMaterial,
      model.parts.map(({ id }) => model.surface(id)),
    ]),
    witnesses: [
      digest(model.parts.map((part) => part.transform)),
      digest(sites),
      digest(shapes.map((shape) => shape.transform)),
      digest(model.parts.map(({ geometry }) => geometry)),
    ],
  };
}
