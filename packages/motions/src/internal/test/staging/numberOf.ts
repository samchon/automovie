import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieNumberShared, IAutoMovieNumberSum, IAutoMovieStagingNumber } from "@automovie/interface";
import assert from "node:assert/strict";

/** What a number of a declaration comes to that is stated outright, as a sum of authored numbers or under a shared name. */
export function numberOf(value: unknown): number {
  if (typeof value === "number") return value;
  if (isShared(value)) return numberOf(value.number);
  if (!isSum(value)) assert.fail(`${JSON.stringify(value)} is no authored number`);
  const { by = [], ...own } = value;
  return by.reduce((product, group) => product * groupOf(group), groupOf(own));
}

function groupOf({ terms, factor, power = 1, wrap }: IAutoMovieNumberSum.IGroup<IAutoMovieStagingNumber>): number {
  assert.equal(wrap, undefined, "a heading is not read");
  const value = terms.reduce((all, { value, factor: scale }) => all + scaled(termOf(value), scale), 0);
  return AutoMovieGeometryMath.pow(value * scaled(1, factor), power);
}

function termOf(value: IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>["value"]): number {
  if (typeof value === "number" || (value.type !== "least" && value.type !== "greatest")) return numberOf(value);
  return Math[value.type === "least" ? "min" : "max"](...value.terms.map(({ value: one, factor }) => scaled(numberOf(one), factor)));
}

function scaled(value: number, factor: IAutoMovieStagingNumber | readonly IAutoMovieStagingNumber[] = []): number {
  return [factor].flat().reduce<number>((product, one) => product * numberOf(one), value);
}

function isShared(value: unknown): value is IAutoMovieNumberShared {
  return typeof value === "object" && value !== null && "type" in value && value.type === "shared";
}

function isSum(value: unknown): value is IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return typeof value === "object" && value !== null && "type" in value && value.type === "sum";
}
