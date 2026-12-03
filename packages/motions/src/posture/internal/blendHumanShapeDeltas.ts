function blend(
  a: readonly [number, number, number],
  x: number,
  y: number,
  z: number,
  weight: number,
): readonly [number, number, number] {
  return [a[0] + x * weight, a[1] + y * weight, a[2] + z * weight];
}

export { blend as blendHumanShapeDeltas };
