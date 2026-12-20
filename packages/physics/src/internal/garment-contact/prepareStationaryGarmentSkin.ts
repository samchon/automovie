import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";
import type { IStationaryGarmentSkin } from "./IStationaryGarmentSkin";
import { garmentContact } from "./garmentContact";
import { readGarmentBank } from "./readGarmentBank";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Keep the original face order and skip only whole, disjoint ranges. */
export function prepareStationaryGarmentSkin(
  positions: ArrayLike<number>,
  faces: ArrayLike<number>,
  clothParticles: number,
): IAutoMovieResult<Contact.IStationary, IAutoMovieGeometryError, null> {
  const offset: number = 3 * clothParticles;
  if (!(Number.isSafeInteger(clothParticles) && clothParticles > 0 &&
      offset + positions.length <= 0xffffffff))
    return refuseGeometry("mesh", "Expected a representable packed particle count.", { path: "clothParticles" });
  const position: Float64Array = new Float64Array(offset + positions.length);
  position.set(positions, offset);
  const start: Float64Array = position.subarray(offset);
  const indices: Uint32Array = new Uint32Array(faces.length);
  const errors: IAutoMovieGeometryError[] = [];
  const { scale } = readGarmentBank(
    { start, end: start, indices: faces, deviation: 0 },
    "wearer",
    0,
    true,
    (path, reason) => {
      errors.push(...refuseGeometry("mesh", reason, { path }).errors);
    },
    indices,
  );
  if (errors.length) return { success: false, value: null, errors };
  const wearer: Contact.IMotion = { start, end: start, indices, deviation: 0 };
  // The stream can contain millions of skin triangles. Keep six bounds
  // per 32 consecutive faces, with no assumptions about spatial order.
  const stride: number = 3 * 32;
  const boxes: Float64Array = new Float64Array(
    6 * Math.ceil(indices.length / stride),
  );
  for (
    let j: number = 0, b: number = 0;
    j < indices.length;
    j += stride, b += 6
  ) {
    const end: number = Math.min(j + stride, indices.length);
    for (let axis: number = 0; axis < 3; ++axis) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let i: number = j; i < end; ++i) {
        const value: number = start[3 * indices[i]! + axis]!;
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      boxes[b + axis] = low;
      boxes[b + 3 + axis] = high;
    }
  }
  function visit(
    end: Float64Array,
    margin: number,
    run: (from: number, to: number) => void,
  ): void {
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    for (let i: number = 0; i < offset; i += 3)
      for (let axis: number = 0; axis < 3; ++axis) {
        low[axis] = Math.min(low[axis]!, position[i + axis]!, end[i + axis]!);
        high[axis] = Math.max(high[axis]!, position[i + axis]!, end[i + axis]!);
      }
    blocks: for (
      let j: number = 0, b: number = 0;
      j < indices.length;
      j += stride, b += 6
    ) {
      for (let axis: number = 0; axis < 3; ++axis)
        if (
          boxes[b + axis]! > high[axis]! + margin ||
          low[axis]! > boxes[b + 3 + axis]! + margin
        )
          continue blocks;
      run(j, Math.min(j + stride, indices.length));
    }
  }
  const skin: IStationaryGarmentSkin = {
    scale,
    position,
    predicted: position.slice(),
    visit,
  };
  let busy: boolean = false;
  function check(trial: Contact.ITrial & { wearer?: never }): Contact.Result {
    const input: Contact.ITrial = { ...trial, wearer };
    // Nested reads and different cloth sizes cannot share scratch storage.
    // Keep the ordinary cloth-first traversal when the wearer is smaller.
    if (
      busy ||
      trial.cloth.start.length !== offset ||
      trial.cloth.indices.length >= indices.length
    )
      return garmentContact(input);
    busy = true;
    try {
      return garmentContact(input, skin);
    } finally {
      busy = false;
    }
  }
  return { success: true, value: { check } };
}
