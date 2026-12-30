import type { AutoMovieBodySide } from "@automovie/interface";

/** Joint targets in degrees, in the order of the thumb and the four fingers. */
const DEGREES = {
  cupped: [[10, 15, 15], [20, 30, 20, 15], [22, 32, 20], [22, 32, 20, 6], [20, 30, 20, 16]],
  flat: [[0, 10, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
  horns: [[0, 40, 50], [0, 0, 0, 10], [85, 95, 60], [85, 95, 60], [0, 0, 0, 14]],
} as const;

/** Expected opening of the staged hand, independent of the catalogue and its selectors. */
export function gripOpening(side: AutoMovieBodySide, shape: keyof typeof DEGREES) {
  return ["Thumb", "Index", "Middle", "Ring", "Little"].flatMap((digit, i) => {
    const joints = i === 0 ? ["Metacarpal", "Proximal", "Distal"] : ["Proximal", "Intermediate", "Distal"];
    return DEGREES[shape][i]!.map((value, j) => ({
      coordinate: { body: "a", of: side + digit + joints[j === 3 ? 0 : j], axis: j === 3 ? "abduction" : "flexion" },
      value, spread: 3,
    }));
  });
}
