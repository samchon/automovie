import type { IAutoMovieModel } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawingGroup } from "../../scene/mesh/IAutoMovieRenderDrawingGroup";
import { bindCollisionAssembly } from "../collision-inspection/bindCollisionAssembly";
import { readCollisionAssemblyContacts } from "../collision-inspection/readCollisionAssemblyContacts";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IModelAssembly } from "./IModelAssembly";
import { readModelFits } from "./readModelFits";
import { tellPartOverlaps } from "./tellPartOverlaps";

/**
 * Bind the parts of a model without a rig as one rigid assembly, and tell the
 * overlaps that its fits do not state and the pairs that are not decided, by
 * {@link tellPartOverlaps}.
 *
 * @param known What this gave for another copy of the model, whose parts stand alike.
 *   Only the first copy compares its parts.
 */
export function bindModelAssembly(
  model: Pick<IAutoMovieModel, "id" | "parts" | "materials" | "fits" | "outputs">,
  group: THREE.Object3D,
  parts: ReadonlyMap<string, THREE.Object3D>,
  known?: IModelAssembly,
  drawingGroups?: readonly IAutoMovieRenderDrawingGroup[],
): IModelAssembly {
  const assembly: IModelAssembly = known === undefined ? read() : follow(known);
  for (const fault of assembly.overlaps) setDrawFault(group, fault);
  return assembly;

  function read(): IModelAssembly {
    const ids: ReadonlyMap<string, string> = new Map(
      Array.from(parts, ([id, { uuid }]): readonly [string, string] => [
        uuid,
        id,
      ]),
    );
    const depthOf: ReturnType<typeof readModelFits> = readModelFits(
      model,
      drawingGroups,
    );
    const overlaps = bindCollisionAssembly(
      group, parts.values(), 0, (first, second) => depthOf(ids.get(first)!, ids.get(second)!),
    ).map(({ first, second, depth }) => ({ first: ids.get(first)!, second: ids.get(second)!, depth }));
    return {
      contacts: Array.from(
        readCollisionAssemblyContacts(group) ?? [],
        (pair): readonly [string, string] => {
          const [first, second] = pair.split("|");
          return [ids.get(first!)!, ids.get(second!)!];
        },
      ),
      overlaps: tellPartOverlaps(model.id, overlaps),
    };
  }

  function follow(assembly: IModelAssembly): IModelAssembly {
    const contacts: ReadonlySet<string> = new Set(
      assembly.contacts.map(([first, second]): string => {
        const a: string = parts.get(first)!.uuid;
        const b: string = parts.get(second)!.uuid;
        return a < b ? `${a}|${b}` : `${b}|${a}`;
      }),
    );
    bindCollisionAssembly(group, parts.values(), 0, undefined, contacts);
    return assembly;
  }
}
