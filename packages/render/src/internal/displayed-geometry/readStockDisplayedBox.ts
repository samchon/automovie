import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import type { IStockBoxGeometry } from "./IStockBoxGeometry";
import type { IStockBoxReading } from "./IStockBoxReading";
import type { IStockBoxSlot } from "./IStockBoxSlot";
import { STOCK_BOX } from "./STOCK_BOX";
import { readDisplayedBox } from "./readDisplayedBox";

export function readStockDisplayedBox(geometry: IStockBoxGeometry): IStockBoxReading | undefined {
  if (
    !Object.is(geometry.constructor, THREE.BoxGeometry) ||
    geometry.getAttribute !== THREE.BufferGeometry.prototype.getAttribute ||
    geometry.getIndex !== THREE.BufferGeometry.prototype.getIndex ||
    geometry.drawRange.start !== 0 ||
    !(geometry.drawRange.count >= 36) ||
    geometry.morphAttributes.position?.length
  )
    return undefined;
  const positions = geometry.getAttribute("position");
  const index: THREE.BufferAttribute | null = geometry.getIndex();
  if (
    !AutoMovieRenderThreeKind.isBufferAttribute(positions) ||
    !(positions.array instanceof Float32Array) ||
    positions.array.length !== 72 ||
    positions.count !== 24 ||
    positions.itemSize !== 3 ||
    positions.normalized ||
    positions.getX !== THREE.BufferAttribute.prototype.getX ||
    positions.getY !== THREE.BufferAttribute.prototype.getY ||
    positions.getZ !== THREE.BufferAttribute.prototype.getZ ||
    index === null ||
    !(index.array instanceof Uint16Array) ||
    index.array.length !== 36 ||
    index.count !== 36 ||
    index.itemSize !== 1 ||
    index.normalized ||
    index.getX !== THREE.BufferAttribute.prototype.getX
  )
    return undefined;
  const positionValues: Float32Array = positions.array;
  const indexValues: Uint16Array = index.array;
  let slot: IStockBoxSlot | undefined = geometry[STOCK_BOX];
  if (slot === undefined) {
    if (!Object.isExtensible(geometry)) return undefined;
    slot = {};
    Object.defineProperty(geometry, STOCK_BOX, { value: slot });
  }
  const previous: IStockBoxReading | undefined = slot.current;
  if (
    previous?.positions === positions &&
    sameValues(previous.positionValues, positionValues) &&
    sameValues(previous.indexValues, indexValues)
  )
    return previous;
  return (slot.current = {
    positions,
    positionValues: new Float32Array(positionValues),
    indexValues: new Uint16Array(indexValues),
    localBox: readDisplayedBox(geometry),
  });
}

function sameValues(
  before: ArrayLike<number>,
  after: ArrayLike<number>,
): boolean {
  for (let i: number = 0; i < before.length; ++i)
    if (!Object.is(before[i], after[i])) return false;
  return true;
}
