import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentSolver,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { bearGarments } from "./bearGarments";

/**
 * Keep the bearing skin of each wearer and each worn garment by what it depends on.
 *
 * A garment knows only its own cut, its support and the layers beneath it, so an edit of one
 * layer leaves those inside it as they are worn.
 *
 * @returns For a request, the reduction of a wearer and the solver, both read through what is kept.
 */
export function registerGarmentWear(
  registry: IAutoMovieCompilerRegistry,
  solver: IAutoMovieGarmentSolver,
): (context: IAutoMovieCompilerQueryContext) => {
  readonly bear: typeof bearGarments;
  readonly solver: IAutoMovieGarmentSolver;
} {
  const bearing = registry.register<IBearing, IBorne, IAutoMovieModelReader.Finding, IBorne>(
    {
      name: "human.bearing",
      execute: (_context, { input }) => ({
        success: true,
        value: bearGarments(input.wearer, input.deviation),
      }),
    },
  );
  const worn = registry.register<IWear, IWorn, IAutoMovieModelReader.Finding, IWorn>({
    name: "human.worn",
    // The findings name no layer yet, so they are part of the answer.
    execute: (_context, { input }) => ({
      success: true, value: solver.wear(input.cut, input.support, input.left, input.under),
    }),
  });
  return (context) => ({
    bear: (wearer, deviation) => bearing(context, { input: { wearer, deviation } }).value,
    solver: {
      ...solver,
      wear: (cut, support, left, under) => worn(context, { input: { cut, support, left, under } }).value,
    },
  });
}

type IBorne = ReturnType<typeof bearGarments>;

type IWorn = ReturnType<IAutoMovieGarmentSolver["wear"]>;

interface IBearing {
  readonly wearer: IAutoMovieModelProducts["wearer"];
  readonly deviation: number;
}

interface IWear {
  readonly cut: Parameters<IAutoMovieGarmentSolver["wear"]>[0];
  readonly support: Parameters<IAutoMovieGarmentSolver["wear"]>[1];
  readonly left: Parameters<IAutoMovieGarmentSolver["wear"]>[2];
  readonly under: Parameters<IAutoMovieGarmentSolver["wear"]>[3];
}
