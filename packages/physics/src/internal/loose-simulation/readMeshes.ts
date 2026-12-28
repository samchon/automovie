import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IPartMesh } from "./IPartMesh";
import { readStartStates } from "./readStartStates";
import { unpackMesh } from "./unpackMesh";

/** Read the meshes of the parts that were cut before a request goes on, from the memories of their states. */
export function readMeshes(
  start: AutoMoviePhysicsLooseSimulation.IProps["start"],
): readonly IPartMesh[] {
  const states = readStartStates(start);
  if (!states) return [];
  return states.flatMap(
    ({ part: { body, loose }, memory }): readonly IPartMesh[] => {
      const mesh = loose === null ? null : (unpackMesh(memory)?.mesh ?? null);
      return mesh ? [{ body, loose: loose!, mesh }] : [];
    },
  );
}
