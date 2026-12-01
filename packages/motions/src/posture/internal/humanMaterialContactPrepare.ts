import type { IAutoMovieMotionHumanPropReader, IAutoMovieAffordance, IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";
import type { IHumanMaterialContactSite } from "./IHumanMaterialContactSite";
import { humanMaterialContactPerimeter } from "./humanMaterialContactPerimeter";
import { AutoMovieEnginePhysics, AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";

/*
 * Snapshot a named face's perimeter. A point-only site has no material
 * perimeter. Seat depth runs back from the front edge; a surface or tread is
 * centered. Site reads follow the displayed articulation at the same film
 * second without rebuilding the perimeter.
 */
export function humanMaterialContactPrepare(
  reader: IAutoMovieMotionHumanPropReader,
  id: string,
): (t: number) => IHumanMaterialContactSite | undefined {
  return (t: number): IHumanMaterialContactSite | undefined => {
    const declarations: readonly IAutoMovieAffordance[] =
      reader.snapshot?.(t).posed.affordances ??
      reader.prop.affordances ??
      [];
    const named: IAutoMovieAffordance | undefined = declarations.find(
      (item: IAutoMovieAffordance): boolean => item.id === id,
    );
    if (named === undefined) return undefined;
    const outline: readonly IAutoMovieVector3[] | undefined = humanMaterialContactPerimeter(named);
    if (outline === undefined) return undefined;
    const query: ReturnType<
      typeof AutoMovieEnginePhysics.physicalShapeFaceContactPrepare
    > = AutoMovieEnginePhysics.physicalShapeFaceContactPrepare(
      {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      outline,
    );
    const local: IAutoMovieRigidTransform = {
      position: named.frame.translation,
      rotation: named.frame.rotation,
    };
    return {
      support: { kind: "prop", subject: reader.prop.subject, point: id },
      at: (t: number): IHumanMaterialContactFace => ({
        frame:
          reader.site?.(id, t) ??
          AutoMovieEngineRigidTransform.compose(reader.frame(t), local),
        outline,
        query,
      }),
    };
  };
}
