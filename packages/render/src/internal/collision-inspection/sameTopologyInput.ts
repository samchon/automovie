import type { ITopologyInput } from "./ITopologyInput";

/** Whether two topology snapshots describe the exact same resident geometry buffers and draw range. */
export function sameTopologyInput(
  before: ITopologyInput | undefined,
  input: ITopologyInput,
): boolean {
  return (
    before !== undefined &&
    before.positions === input.positions &&
    before.positionArray === input.positionArray &&
    before.positionsVersion === input.positionsVersion &&
    before.positionStride === input.positionStride &&
    before.positionOffset === input.positionOffset &&
    before.positionCount === input.positionCount &&
    before.positionItemSize === input.positionItemSize &&
    before.positionNormalized === input.positionNormalized &&
    before.index === input.index &&
    before.indexArray === input.indexArray &&
    before.indexVersion === input.indexVersion &&
    before.indexCount === input.indexCount &&
    before.indexItemSize === input.indexItemSize &&
    before.indexNormalized === input.indexNormalized &&
    before.start === input.start &&
    before.count === input.count
  );
}
