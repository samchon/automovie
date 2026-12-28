import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieNumberSum } from "@automovie/interface";
import assert from "node:assert/strict";

/** What a number of a declaration comes to that is stated outright or as a sum of authored numbers. */
export function numberOf(value: unknown): number {
  if (typeof value === "number") return value;
  if (!isSum(value)) assert.fail(`${JSON.stringify(value)} is no authored number`);
  const { by = [], ...own } = value;
  return by.reduce((product, group) => product * groupOf(group), groupOf(own));
}

function groupOf({ terms, factor, power = 1, wrap }: IAutoMovieNumberSum.IGroup): number {
  assert.equal(wrap, undefined, "a heading is not read");
  const value = terms.reduce((all, { value, factor: scale }) => all + scaled(typeof value === "number" ? value : endpointOf(value), scale), 0);
  return AutoMovieGeometryMath.pow(value * scaled(1, factor), power);
}

function endpointOf({ type, terms }: IAutoMovieNumberSum.IExtremum): number {
  return Math[type === "least" ? "min" : "max"](...terms.map(({ value, factor }) => scaled(value, factor)));
}

function scaled(value: number, factor: number | readonly number[] = []): number {
  return [factor].flat().reduce((product, one) => product * one, value);
}

function isSum(value: unknown): value is IAutoMovieNumberSum {
  return typeof value === "object" && value !== null && "type" in value && value.type === "sum";
}
