import type { ILooseSystem } from "./ILooseSystem";
import type { ILooseWorkspace } from "./ILooseWorkspace";

/**
 * Bind a fresh mutable numeric workspace (`values`, `right`, `forces`, `scratch`) to an
 * immutable symbolic loose-system layout so callers never alias live buffers across transitions.
 */
export function bindSystemWorkspace(
  layout: Omit<ILooseSystem, "values" | "right" | "forces" | "scratch">,
  massCount: number,
  storage?: ILooseWorkspace,
): ILooseSystem {
  const { points, rigids, activeRigids, joints, relations, pulls, twists, holds } = layout;
  // A flight or a prescribed ride can consult the active nodes without
  // ever solving. Only the first numeric access needs a mutable buffer.
  let releases: (() => void)[] | undefined;
  function allocate(size: number): Float64Array {
    if (size && storage)
      (releases ??= []).push(storage.retain(size * Float64Array.BYTES_PER_ELEMENT));
    return new Float64Array(size);
  }
  let values: Float64Array | undefined;
  let right: Float64Array | undefined;
  let forces: Float64Array | undefined;
  let scratch: Float64Array | undefined;
  return {
    points, rigids, joints, relations, pulls, twists, holds,
    ...(activeRigids === undefined ? {} : { activeRigids }),
    release(): void {
      if (releases) for (const finish of releases) finish();
      releases = undefined;
      values = undefined;
      right = undefined;
      forces = undefined;
      scratch = undefined;
    },
    get elimination() { return layout.elimination; },
    get values() {
      values ??= allocate(layout.elimination.numbers);
      return values;
    },
    get right() {
      right ??= allocate(layout.elimination.unknowns);
      return right;
    },
    get forces() {
      forces ??= allocate(3 * massCount);
      return forces;
    },
    get scratch() {
      if (!scratch) {
        const { maxBlock } = layout.elimination;
        scratch = allocate(3 * maxBlock + 2 * Math.sqrt(maxBlock));
      }
      return scratch;
    },
  };
}
