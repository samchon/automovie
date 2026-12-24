import type { AutoMoviePhysicsLooseHanding } from "../../services/AutoMoviePhysicsLooseHanding";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseMesh } from "./ILooseMesh";
import { unpackMesh } from "./unpackMesh";
import { writeMesh } from "./writeMesh";

/** Cut the memory of a state down to the mesh of its part, which is empty where that is the one of the rig. */
export function handLoose(
  { state, continues }: AutoMoviePhysicsLooseHanding.IProps,
): AutoMoviePhysicsLooseSimulation.IState {
  // Links have places of seven numbers and speeds of six, and no mesh.
  const mesh: ILooseMesh | null = state.part.loose !== null && state.places.length === state.speeds.length
    ? (unpackMesh(state.memory)?.mesh ?? null)
    : null;
  return {
    ...state,
    memory: Float64Array.from(
      mesh === null
        ? []
        : writeMesh(
            continues ? mesh : { ...mesh, sides: [], laid: [], parted: [] },
          ),
    ),
  };
}
