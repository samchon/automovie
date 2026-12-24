import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanSex,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/** The complete record of a person of whom only the sex is known, for what edits or saves a whole one. */
export function sdkParameters(
  sex: AutoMovieHumanSex,
): IAutoMovieHumanParameters {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const prepared = compiler.model.product(
      {
        type: "skin",
        id: "record",
        piecesChord: 0.001,
        detail: "draw",
        human: { type: "human", id: "person", parameters: { body: { anatomy: { sex } } } },
      },
      { type: "skinPreparation" },
    );
    if (!prepared.success) throw new Error(JSON.stringify(prepared.errors));
    return structuredClone(prepared.value.parameters);
  } finally {
    compiler.close();
  }
}
