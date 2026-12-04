import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMaterialContactFace } from "../../internal/material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../internal/material-contact/geometry/IHumanMaterialContactSite";
import {
  prepareHumanMaterialContact,
} from "../../internal/material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactPoint } from "../../internal/material-contact/geometry/prepareHumanMaterialContactPoint";
import { AquaticPosture } from "./AquaticPosture";

/*
 * The performance's named pool edge at the action's start.
 * When no support is named, or it declares no edge.
 */
export function AquaticEdge(
  context: AquaticPosture.Context,
): AquaticEdge.IEdge {
  const id: string | undefined = context.params.support;
  if (id === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "support",
      value: null,
      reason: "an exit is made over a named edge",
      fix: "give the pool edge's subject id in support",
    });
  const edge: IAutoMovieMotionHumanPropReader = context.prop(id);
  const frame: IAutoMovieRigidTransform = edge.frame(context.offset);
  const contact: IAutoMovieAffordance | undefined = (
    edge.prop.affordances ?? []
  ).find((a: IAutoMovieAffordance): boolean => a.id === "edge");
  if (contact === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: id,
      reason: "the support declares no edge",
      fix: "use a pool edge with an `edge` contact",
    });
  return {
    id,
    lip: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        contact.frame.translation,
      ),
    ),
    out: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
    across: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 1,
      y: 0,
      z: 0,
    }),
  };
}

/*
 * A pool edge as the exits read it: the lip, where the deck meets the wall
 * face, and the edge's own directions, out over the water and along the wall.
 * The named support must declare an `edge` contact; the edge prop's frame puts
 * the water toward its `+Z` (`createPoolEdge`).
 */
export namespace AquaticEdge {
  /*
   * Bind the actual receiving deck when the stage declares its perimeter.
   */
  export function deck(
    context: AquaticPosture.Context,
    edge: IEdge,
  ): IHumanMaterialContactSite | undefined {
    const prop: IAutoMovieMotionHumanPropReader = context.prop(edge.id);
    return (
      prepareHumanMaterialContact(prop, "deckFace")(context.offset) ??
      prepareHumanMaterialContact(prop, "deck")(context.offset)
    );
  }

  /*
   * Refuse an expected receiving footprint outside the named material.
   */
  export function admit(
    edge: IEdge,
    face: IHumanMaterialContactFace,
    points: readonly IAutoMovieVector3[],
    part: string,
  ): void {
    const contact: ReturnType<typeof prepareHumanMaterialContactPoint> =
      prepareHumanMaterialContactPoint(face);
    if (
      points.some(
        (point: IAutoMovieVector3): boolean => contact(point) === undefined,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "support",
        value: edge.id,
        reason: `the ${part} projects outside the receiving pool deck`,
        fix: "use a wider or deeper deck at the named pool edge",
      });
  }

  /*
   * A pool edge in the world.
   */
  export interface IEdge {
    /*
     * The edge prop's subject id.
     */
    id: string;

    /*
     * Where the deck meets the wall face, world metres.
     */
    lip: IAutoMovieVector3;

    /*
     * The unit horizontal direction out from the wall over the water.
     */
    out: IAutoMovieVector3;

    /*
     * The unit horizontal direction along the wall.
     */
    across: IAutoMovieVector3;
  }

  /*
   * A world point `out` metres out from the lip over the water (negative: back
   * on the deck), `side` along it and `up` above it.
   */
  export function prepareAt(
    edge: IEdge,
  ): (out: number, side: number, up: number) => IAutoMovieVector3 {
    return (out: number, side: number, up: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        edge.lip,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(edge.out, out),
            AutoMovieEngineVector3.scale(edge.across, side),
          ),
          { x: 0, y: up, z: 0 },
        ),
      );
  }
}
