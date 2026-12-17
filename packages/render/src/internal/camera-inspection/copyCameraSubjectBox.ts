import type { IAutoMovieSubjectBox } from "@automovie/interface";
import { Box3, Vector3 } from "three";

/** Copy the certified envelope and refuse a box with inverted bounds. */
export function copyCameraSubjectBox(
  input: IAutoMovieSubjectBox,
): Box3 | undefined {
  const box = new Box3(
    new Vector3(input.min.x, input.min.y, input.min.z),
    new Vector3(input.max.x, input.max.y, input.max.z),
  );
  return box.isEmpty() ? undefined : box;
}
