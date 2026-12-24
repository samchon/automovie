import type { IAutoMovieHumanInput } from "@automovie/interface";

/** A man of whom nothing but the weight is known, so every measure is the likeliest one. */
export function sdkBody(id: string): IAutoMovieHumanInput {
  return {
    type: "human",
    id,
    parameters: { body: { anatomy: { sex: "male" } } },
    massKg: 78.4,
  };
}
