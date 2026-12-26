import type { IAutoMovieMesh } from "@automovie/interface";

/** Copy both rows and source identities before publishing owned metadata. */
export function copyGeometryPhysicalVertices(
  input: NonNullable<IAutoMovieMesh["physicalVertices"]>,
): NonNullable<IAutoMovieMesh["physicalVertices"]> {
  const sources: NonNullable<IAutoMovieMesh["physicalVertices"]>["sources"] =
    input.sources.map(
      (
        source: NonNullable<
          IAutoMovieMesh["physicalVertices"]
        >["sources"][number],
      ): NonNullable<
        IAutoMovieMesh["physicalVertices"]
      >["sources"][number] => {
        if (source.id < 0)
          throw new Error("Physical sources need nonnegative IDs.");
        return { domain: source.domain, id: source.id, ...(source.count !== undefined && { count: source.count }) };
      },
    );
  return { sources, vertices: input.vertices.slice() };
}
