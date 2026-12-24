import { pushOfPlate } from "./pushOfPlate";

/**
 * Find the push of a stream on each face of a solid that it meets squarely.
 *
 * A face along one of the solid's own axes is a plate with the two other extents as its sides. One
 * that leans lies between them by the squares of its normal along the axes, which add up to 1.
 *
 * @param faces Corners, unit normal and area, 13 numbers for each face.
 * @param axes Axes of the solid as the columns of a rotation, row by row.
 * @param half Half extents along these axes, metres.
 * @returns One number for each face, as a multiple of half the density times the squared speed
 *   and the area.
 */
export function squareFaces(
  faces: Float64Array,
  axes: Float64Array,
  [x, y, z]: readonly [number, number, number],
): Float64Array {
  const plates: readonly number[] = [
    pushOfPlate(y, z),
    pushOfPlate(z, x),
    pushOfPlate(x, y),
  ];
  return Float64Array.from({ length: faces.length / 13 }, (_, face) =>
    plates.reduce((sum, plate, axis) => {
      const along: number = [0, 1, 2].reduce(
        (dot, row) => dot + faces[13 * face + 9 + row] * axes[3 * row + axis],
        0,
      );
      return sum + along * along * plate;
    }, 0),
  );
}
