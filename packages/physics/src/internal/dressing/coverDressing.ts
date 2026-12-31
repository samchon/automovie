import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { UpdateDressing } from "./UpdateDressing";
import { bindDressingFit } from "./bindDressingFit";
import { bounds } from "./bounds";
import { dressingFinding } from "./dressingFinding";

/**
 * Draw the clothes on the skin at rest, and find which triangles of the skin they cover.
 *
 * Without an admitted fit the layers are drawn where they were placed, and what is wrong stands beside them.
 */
export function coverDressing(
  { neutral, declared, placed, coverage, vertices }: coverDressing.IInput,
  solver?: IAutoMovieGarmentSolver,
  work?: IAutoMovieWorkObserver,
): IAutoMovieResult<coverDressing.IOutput, IFinding, coverDressing.IOutput> {
  const errors: IFinding[] = [];
  const contributors: Map<number, Set<string>> = new Map();
  const faces: string[] = [];
  const binding = bindDressingFit(
    neutral,
    declared,
    placed,
    coverage,
    vertices,
    (triangle, layer): void => {
      const names: Set<string> = contributors.get(triangle) ?? new Set<string>();
      names.add(layer);
      contributors.set(triangle, names);
    },
    solver,
  );
  if (!binding.success) errors.push(...binding.errors);
  const held: (() => void)[] | undefined = work && [];
  try {
    const buffers = binding.value.layers.map(({ positions }) => {
      if (work) {
        const bytes = positions.length * Float32Array.BYTES_PER_ELEMENT;
        held!.push(work.reserve(bytes));
        // This query owns its temporary draw. Staged callers account for their own output.
        work.debit("operations", positions.length);
        work.debit("traversed", bytes);
      }
      return new Float32Array(positions.length);
    });
    return draw(buffers);
  } finally {
    if (held) for (let i = held.length - 1; i >= 0; --i) held[i]!();
  }

  function draw(buffers: Float32Array[]): IAutoMovieResult<coverDressing.IOutput, IFinding, coverDressing.IOutput> {
    const drawn: ReadonlyMap<string, Float32Array> = new Map(
      binding.value.layers.map(({ name }, i) => [name, buffers[i]!]),
    );
    const { obstacles } = neutral;
    const update: UpdateDressing = binding.value.update;
    const report: IAutoMovieGarmentStretchFit.IReport = update(
      neutral.positions,
      buffers,
      false,
      obstacles?.length
        ? new Map(obstacles.map(({ id, mesh }) => [id, mesh.positions]))
        : undefined,
      work, faces,
    );
    if (!report.success) {
      const reasons = [...report.findings ?? []];
      for (const [i, region] of report.regions.entries()) {
        if (region.success) continue;
        reasons.push(describeRegion(region));
        if (faces[i]) reasons.push(faces[i]!);
      }
      errors.push(
        dressingFinding(
          "human.dressed",
          "uncertain",
          ["coverage"],
          "fully covered skin regions",
          reasons.join(" ") || "The draw buffers do not preserve the admitted fit.",
        ),
      );
    }
    const value: coverDressing.IOutput = {
      report,
      layers: !report.success ? placed : placed.map((
        layer,
      ): IAutoMovieModelProducts.ILayer => {
        const draw: Float32Array | undefined = drawn.get(layer.id);
        if (!draw) return layer;
        work?.debit("operations", draw.length);
        work?.debit("traversed", draw.byteLength + draw.length * Float64Array.BYTES_PER_ELEMENT);
        return {
          ...layer, surface: {
            ...layer.surface, bounds: bounds(draw, work),
            mesh: { ...layer.surface.mesh, positions: Array.from(draw), normals: null },
          },
        };
      }),
      coverage: Array.from(contributors, (
        [triangle, names],
      ): IAutoMovieModelProducts.ICoverage =>
        ({ mesh: "body.0", triangle, layers: [...names] })),
    };
    return errors.length
      ? { success: false, value, errors }
      : { success: true, value };
  }
}

/** Keep the original metre values for comparing the drawing with the placed layers. */
function describeRegion(
  { name, reason, required, uncovered, unresolved, bare }: IAutoMovieGarmentStretchFit.IRegion,
): string {
  if (reason !== null) return reason;
  const area = `${name}: uncovered ${uncovered}, unresolved ${unresolved} square metres. Required ${required} square metres.`;
  if (!bare) return area;
  const { at: { x, y, z }, gap } = bare;
  const cloth = gap === null
    ? "no nearby cloth along the normal"
    : `signed cloth gap ${gap} m`;
  return `${area} Largest uncovered face at (${x}, ${y}, ${z}) m, ${cloth}.`;
}

export namespace coverDressing {
  export interface IInput {
    readonly neutral: IAutoMovieModelProducts["wearer"];
    readonly declared: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>;
    readonly placed: IAutoMovieModelProducts["layers"];
    readonly coverage: IAutoMovieDressing["coverage"];
    readonly vertices: readonly number[] | undefined;
  }

  export type IOutput = Pick<IAutoMovieModelProducts["dressed"], "layers" | "report" | "coverage">;
}

type IFinding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
