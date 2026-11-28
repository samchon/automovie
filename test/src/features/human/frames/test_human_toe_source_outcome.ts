import { AutoMovieHumanToePart } from "@automovie/human";
import type {
  IAutoMovieHumanDigitWalk,
  IAutoMovieHumanToePart,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A toe source reports its outcome by `success`, and the production entry
 * points return the plain definition or realization. Scenarios:
 *
 * 1. An affine toe is admitted with its name, a parallel section axis and its
 *    end offsets; `define` and `create` keep the section without a status.
 * 2. A repeated foot-along station and a centre off the affine origin are
 *    refused with their contracts, and `define` and `create` return the same
 *    refusal record without its status.
 */
export function test_human_toe_source_outcome(): void {
  const input: IAutoMovieHumanToePart.IInput = {
    name: "toe.left.1",
    centres: [
      [0, 5, 0],
      [10, 5, 1],
      [20, 5, 2],
    ],
    apex: [30, 5, 3],
    along: [1, 0, 0],
    height: 5,
    law: (): IAutoMovieHumanDigitWalk.ISiteLaw => ({
      breadth: 8,
      depth: 10,
      dorsal: 0.5,
      shoulder: 0.4,
    }),
    ranges: undefined,
    order: 16,
    gap: 4,
  };
  const source: IAutoMovieHumanToePart.ISourceResult =
    AutoMovieHumanToePart.source(input);
  if (!source.success)
    throw new Error("The affine toe source must be admitted");
  TestValidator.equals("source name", source.name, input.name);
  TestValidator.equals(
    "constant foot section plane",
    source.axis.type,
    "parallel",
  );
  TestValidator.predicate(
    "source ends at the 30 mm axial and 3 mm lateral offsets",
    nclose(source.origin.x.knots[1]!.station, 30) &&
      nclose(source.origin.z.knots[1]!.value, 3),
  );
  const definition = AutoMovieHumanToePart.define(input);
  const realized = AutoMovieHumanToePart.create(input);
  TestValidator.predicate(
    "both production entry points retain the section without a source status",
    definition.part !== null &&
      realized.part !== null &&
      realized.loft !== null &&
      !("success" in definition) &&
      !("success" in realized),
  );

  expectFailure(
    { ...input, apex: [20, 5, 3] },
    "toe source stations",
    "increasing foot-along clock: [0,10,20,20] mm",
  );
  expectFailure(
    {
      ...input,
      centres: [
        [0, 5, 0],
        [10, 5, 2],
        [20, 5, 2],
      ],
    },
    "affine toe origin",
    "centre 1 misses the declared source origin by 1 mm",
  );
}

function expectFailure(
  input: IAutoMovieHumanToePart.IInput,
  contract: string,
  message: string,
): void {
  const source: IAutoMovieHumanToePart.ISourceResult =
    AutoMovieHumanToePart.source(input);
  if (source.success)
    throw new Error("The invalid toe source must be refused");
  TestValidator.predicate(
    "source refusal retains the original null payload",
    source.part === null && source.loft === null && source.view === null,
  );
  TestValidator.equals(
    "precise refusal contract",
    source.diagnostics[0]?.contract,
    contract,
  );
  TestValidator.predicate(
    "precise refusal reason",
    source.diagnostics[0]?.detail.includes(message) === true,
  );
  const { success: _success, ...previous } = source;
  TestValidator.equals(
    "define returns the original refusal record",
    AutoMovieHumanToePart.define(input),
    previous,
  );
  TestValidator.equals(
    "create returns the original refusal record",
    AutoMovieHumanToePart.create(input),
    previous,
  );
}
