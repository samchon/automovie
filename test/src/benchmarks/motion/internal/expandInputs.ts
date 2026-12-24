import type { IMotionWorkload } from "../IMotionWorkload.ts";

/**
 * Every combination of the values of each block, once each.
 *
 * @param blocks A workload's inputs.
 * @param chosen Values that replace a block's own, by the argument's name.
 * @throws {Error} When no block has a chosen argument.
 */
export function expandInputs(
  blocks: readonly IMotionWorkload.IInputs[],
  chosen: IMotionWorkload.IInputs = {},
): IMotionWorkload.IInput[] {
  for (const name of Object.keys(chosen))
    if (
      !blocks.some((block: IMotionWorkload.IInputs): boolean => Object.hasOwn(block, name))
    )
      throw new Error(`The workload has no input ${name}. It has ${[...new Set(blocks.flatMap(Object.keys))].join(", ")}.`);
  const cases: Map<string, IMotionWorkload.IInput> = new Map();
  for (const block of blocks) {
    let rows: IMotionWorkload.IInput[] = [{}];
    for (const [name, own] of Object.entries(block))
      rows = rows.flatMap((
        row: IMotionWorkload.IInput,
      ): IMotionWorkload.IInput[] =>
        (chosen[name] ?? own).map((value: string): IMotionWorkload.IInput => ({ ...row, [name]: value })));
    for (const row of rows) cases.set(JSON.stringify(row), row);
  }
  return [...cases.values()];
}
