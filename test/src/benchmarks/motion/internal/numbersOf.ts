import type { IMotionRow } from "../IMotionRow.ts";

/**
 * Numbers for medians and paired ratios. Preserve the raw times for diagnosis,
 * but keep every millisecond field of an instrumented run out of comparisons.
 */
export function numbersOf(row: IMotionRow): Map<string, number> {
  const numbers: Map<string, number> = new Map();
  const add = (path: string, value: number): void => {
    if (
      row.work === undefined ||
      (!path.endsWith("Ms") && !/(?:^|\.)missedFrames$/u.test(path)) ||
      path.startsWith("calls.") ||
      path.startsWith("work.")
    )
      numbers.set(path, value);
  };
  for (const [name, value] of Object.entries(row))
    if (typeof value === "number") add(name, value);
    else if (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      name !== "input"
    )
      for (const [inner, number] of Object.entries(value))
        if (typeof number === "number") add(`${name}.${inner}`, number);
  // The completed search calls firstTouch once per link. Its enclosing
  // wall span already includes the nested gap reads and solver work.
  if (row.workload === "first-touch" && row.work === undefined && typeof row.links === "number") {
    const wall = numbers.get("search.wallMs");
    if (wall !== undefined && row.links > 0)
      numbers.set("search.secondsPerCall", wall / 1000 / row.links);
  }
  return numbers;
}
