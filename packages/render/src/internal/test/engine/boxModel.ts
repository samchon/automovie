import type { IAutoMovieMaterial, IAutoMovieModel } from "@automovie/interface";

/**
 * A generated numerical model containing the requested number of identical
 * unit-box parts.
 *
 */
export function boxModel(props: {
  id: string;
  parts?: number;
  materials?: IAutoMovieMaterial[];
}): IAutoMovieModel {
  return {
    id: props.id,
    name: null,
    origin: "generated",
    parts: Array.from(
      { length: props.parts ?? 1 },
      (_: unknown, index: number): IAutoMovieModel["parts"][number] => ({
        id: `${props.id}-part-${index}`,
        name: null,
        geometry: {
          type: "primitive" as const,
          shape: { type: "box" as const, width: 1, height: 1, depth: 1 },
        },
        material: (props.materials ?? [])[index]?.id ?? null,
        attachedBone: null,
        transform: null,
      }),
    ),
    skeleton: null,
    body: null,
    materials: props.materials ?? [],
    asset: null,
  };
}
