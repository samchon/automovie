import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineMath,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMaterialContactFace } from "../material-contact/geometry/IHumanMaterialContactFace";
import { humanMaterialContactPerimeter } from "../material-contact/geometry/humanMaterialContactPerimeter";
import { prepareHumanMaterialContact } from "../material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactWorld } from "../material-contact/geometry/prepareHumanMaterialContactWorld";
import type { IGlideSlope } from "./IGlideSlope";
import type { IGlideSlopeEdge } from "./IGlideSlopeEdge";

/**
 * Resolve a finite, fixed ski deck at the start of the glide.
 *
 * The authored heading and grade must match the deck's tangent plane.
 */
export function prepareGlideSlope(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "offset">,
  subject: string,
  expected: IAutoMovieQuaternion,
): IGlideSlope {
  function refuse(reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "slope",
      value: subject,
      reason,
      fix: "stage both boots on a deck whose grade matches the glide",
    });
  }
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const faces: IAutoMovieAffordance[] = (read.prop.affordances ?? []).filter(
    (site: IAutoMovieAffordance): boolean =>
      site.kind === "surface" &&
      humanMaterialContactPerimeter(site) !== undefined,
  );
  const named: IAutoMovieAffordance | undefined =
    faces.find((site: IAutoMovieAffordance): boolean => site.id === "top") ??
    (faces.length === 1 ? faces[0] : undefined);
  if (
    named === undefined ||
    read.prop.fixed !== true ||
    read.prop.motion !== undefined ||
    read.prop.hasArticulations === true
  )
    return refuse(`${subject} needs one fixed bearing surface`);
  const face: IHumanMaterialContactFace | undefined =
    prepareHumanMaterialContact(read, named.id)(context.offset)?.at(
      context.offset,
    );
  if (face === undefined)
    return refuse(`${subject} has no face at ${named.id}`);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    face.frame.rotation,
    UP,
  );
  if (
    AutoMovieEngineVector3.dot(
      normal,
      AutoMovieEngineQuaternion.rotateVector(expected, UP),
    ) < NORMAL
  )
    return refuse(
      `${subject}/${named.id} does not match the authored grade and heading`,
    );
  const heading: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    expected,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const right: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(normal, heading),
  );
  const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.cross(right, normal);
  const rotation: IAutoMovieQuaternion =
    AutoMovieEngineMath.quaternionFromBasis(right, normal, ahead);
  const world: ReturnType<typeof prepareHumanMaterialContactWorld> =
    prepareHumanMaterialContactWorld(face);
  const bounds: IGlideSlopeEdge[] = face.outline.map(
    (a: IAutoMovieVector3, index: number): IGlideSlopeEdge => {
      const b: IAutoMovieVector3 =
        face.outline[(index + 1) % face.outline.length]!;
      const x: number = a.z - b.z;
      const z: number = b.x - a.x;
      const local: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x,
        y: 0,
        z,
      });
      const oriented: number[] = face.outline.map(
        (point: IAutoMovieVector3): number =>
          AutoMovieEngineVector3.dot(
            local,
            AutoMovieEngineVector3.subtract(point, a),
          ),
      );
      const positive: boolean = oriented.every(
        (value: number): boolean => value >= -1e-9,
      );
      if (
        !positive &&
        !oriented.every((value: number): boolean => value <= 1e-9)
      )
        return refuse(
          `${subject}/${named.id} needs a convex supporting outline`,
        );
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        face.frame.rotation,
        positive ? local : AutoMovieEngineVector3.scale(local, -1),
      );
      return {
        point: world(a),
        normal,
        across: AutoMovieEngineVector3.dot(normal, right),
        along: AutoMovieEngineVector3.dot(normal, ahead),
      };
    },
  );
  return {
    rotation,
    point: named.id,
    enter: (position: IAutoMovieVector3): IAutoMovieVector3 => {
      const distance: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(position, face.frame.position),
        normal,
      );
      if (Math.abs(distance) > AutoMovieEngineFilmTolerance.SITE)
        return refuse(
          `an entering sole is ${(Math.abs(distance) * 1000).toFixed(1)} mm from ${named.id}`,
        );
      return AutoMovieEngineVector3.addScaled(position, normal, -distance);
    },
    travel: (start, local, distance, curvature): void => {
      const turn: number = curvature * distance;
      for (const edge of bounds) {
        const x: number = edge.across;
        const z: number = edge.along;
        const base: number = AutoMovieEngineVector3.dot(
          edge.normal,
          AutoMovieEngineVector3.subtract(start, edge.point),
        );
        const from: number = base + x * local.x + z * local.z;
        let minimum: number = Math.min(from, from + z * distance);
        if (curvature !== 0) {
          const radial: number = local.x - 1 / curvature;
          const cos: number = x * radial + z * local.z;
          const sin: number = x * local.z - z * radial;
          function signed(angle: number): number {
            return (
              from +
              cos * (-2 * Math.sin(angle / 2) ** 2) +
              sin * Math.sin(angle)
            );
          }
          minimum = Math.min(from, signed(turn));
          const extremum: number = Math.atan2(sin, cos);
          for (let half: number = -2; half <= 2; ++half) {
            const angle: number = extremum + half * Math.PI;
            if (Math.min(0, turn) < angle && angle < Math.max(0, turn))
              minimum = Math.min(minimum, signed(angle));
          }
        }
        if (minimum < -1e-8)
          return refuse(
            `a sole's path leaves the surface ${subject}/${named.id}`,
          );
      }
    },
  };
}

/**
 * World up for the heading and reference slope.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * How far the entering boots' material may lie off the slope's plane, metres:
 * a contact site's placement bound (`AutoMovieEngineFilmTolerance.SITE`).
 */

/**
 * Angular agreement required between the material and authored plane.
 */
const NORMAL: number = Math.cos(0.25 * AutoMovieEngineQuaternion.DEG2RAD);
