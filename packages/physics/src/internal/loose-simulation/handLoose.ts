import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseHanding } from "../../services/AutoMoviePhysicsLooseHanding";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import type { ILooseMesh } from "./ILooseMesh";
import { unpackMesh } from "./unpackMesh";
import { writeMesh } from "./writeMesh";

/** Cut the memory of a state down to the mesh of its part, which is empty where that is the one of the rig. */
export function handLoose(
  { state, continues }: AutoMoviePhysicsLooseHanding.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.IState, AutoMoviePhysicsLooseSimulation.IState> {
  const { part: { body, loose }, places, speeds, memory } = state;
  // Links have places of seven numbers and speeds of six, and no mesh.
  const read: ReturnType<typeof unpackMesh> = loose !== null && memory.length > 0 && places.length === speeds.length
    ? unpackMesh(memory)
    : { mesh: null, memory };
  const mesh: ILooseMesh | null = read?.mesh ?? null;
  return answerWith(
    {
      ...state,
      memory: mesh === null
        ? new Float64Array(0)
        : continues
          ? memory.slice(0, 1 + memory[0]!)
          : Float64Array.from(writeMesh({ ...mesh, sides: [], laid: [], parted: [] })),
    },
    read === null
      ? [createFinding(
          "AutoMoviePhysicsLooseHanding.hand",
          "conflict",
          [body, loose!, memory.length],
          "a memory as a request handed it out",
          `The memory of loose part ${loose} of body ${body} begins with no mesh that can be read, so nobody knows how the part was cut. It goes on with the points and cells of its rig.`,
          "Hand on the state as the request gave it, or leave its memory empty.",
        )]
      : [],
  );
}
