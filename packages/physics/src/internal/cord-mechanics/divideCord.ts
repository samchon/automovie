import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";

/** A bend needs two segments. A ring needs at least three distinct points. */
export function divideCord({
  lengths,
  bending,
  limit,
  type,
}: AutoMoviePhysicsCordMechanics.IDivideProps): IAutoMovieStagingResult<AutoMoviePhysicsCordMechanics.IDivision> {
  const errors: IFinding[] = [];
  const spans: number = type === "line" ? 3 : 1;
  if (lengths.length < spans)
    errors.push(createFinding(
      PRODUCER, "range", lengths.length, `at least ${spans} spans`,
      `The cord has ${lengths.length} spans.`,
      type === "line"
        ? "Supply the leading end, the held spans and the trailing end."
        : "Supply the length of each span.",
    ));
  for (const [index, span] of lengths.entries())
    if (span < 0 || span === Infinity)
      errors.push(createFinding(
        PRODUCER, "range", span, "a finite nonnegative span length in m",
        `Span ${index} is ${span} m long.`, "Check the span length.",
      ));
  if (bending <= 0) errors.push(pieceFinding("bending", bending));
  if (typeof limit === "number") {
    if (limit <= 0) errors.push(pieceFinding("deviation", limit));
  } else {
    if (limit.length !== lengths.length)
      errors.push(createFinding(
        PRODUCER, "conflict", limit.length, `${lengths.length} segment lengths`,
        `The cord states ${limit.length} segment lengths for ${lengths.length} spans.`,
        "Supply one segment length for each span.",
      ));
    for (const piece of limit)
      if (piece <= 0) errors.push(pieceFinding("deviation", piece));
  }
  if (errors.length > 0) return { success: false, value: null, errors };

  const least: number = type === "line"
    ? 1
    : Math.ceil((type === "closed" ? 3 : 2) / lengths.length);
  const last: number = lengths.length - 1;
  const counts: number[] = new Array(lengths.length);
  let points: number = type === "closed" ? 0 : 1;
  for (let index = 0; index <= last; ++index) {
    const piece: number = Math.min(
      bending,
      typeof limit === "number" ? limit : limit[index]!,
    );
    const end: boolean = type === "line" && (index === 0 || index === last);
    // One held span alone must supply the interior point of the bend.
    const minimum: number = end ? 0 : type === "line" && last === 2 ? 2 : least;
    const count: number = Math.max(minimum, Math.ceil(lengths[index]! / piece));
    counts[index] = count;
    points += count;
  }
  return { success: true, value: { counts, points } };
}

function pieceFinding(name: string, value: number): IFinding {
  return createFinding(
    PRODUCER, "range", value, `a positive segment length for ${name} in m`,
    `The segment length for ${name} is ${value} m.`,
    `Supply a positive segment length for ${name}.`,
  );
}

const PRODUCER: string = "AutoMoviePhysicsCordMechanics.divide";
