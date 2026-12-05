import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanTravelCarExit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMaterialContactFace } from "../material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../material-contact/geometry/IHumanMaterialContactSite";
import {
  prepareHumanMaterialContact,
} from "../material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactPosture } from "../material-contact/posture/prepareHumanMaterialContactPosture";
import { prepareHumanMaterialContactWorld } from "../material-contact/geometry/prepareHumanMaterialContactWorld";
import { LOWER_LEGS as CROSSING_CLEARANCE_LOWER_LEGS } from "../terrain/crossing-clearance/LOWER_LEGS";

/**
 * Admit the resolved toes, feet and shanks crossing the sill. Evaluate the
 * authored transition at its lift and lower knots and interior seconds.
 */
export function verifyCarExitSill(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelCarExit.IParams>,
    "body" | "params" | "prop" | "offset"
  >,
  posture: IAutoMovieMotionHumanActionPlan["posture"],
  duration: number,
  marks: readonly number[],
): void {
  const { sill, through }: IAutoMovieMotionHumanTravelCarExit.IParams =
    context.params;
  const name: string =
    sill === undefined ? through.id : `${sill.subject}/${sill.point}`;
  function refuse(reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "sill",
      value: name,
      reason,
      fix: "raise or reposition the swing through the sill opening",
    });
  }
  const prepared: IHumanMaterialContactSite | undefined =
    sill === undefined
      ? undefined
      : prepareHumanMaterialContact(
          context.prop(sill.subject),
          sill.point,
        )(context.offset);
  if (sill !== undefined && prepared === undefined)
    return refuse(name + " declares no sill surface");
  const initial: IHumanMaterialContactFace | undefined = prepared?.at(
    context.offset,
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    through.across,
    UP,
  );
  if (initial !== undefined) {
    const world: ReturnType<typeof prepareHumanMaterialContactWorld> =
      prepareHumanMaterialContactWorld(initial);
    const positions: IAutoMovieVector3[] = initial.outline.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(world(point), through.at),
    );
    const depth: number[] = positions.map((p: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.dot(p, normal),
    );
    const across: number[] = positions.map((p: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.dot(p, through.across),
    );
    if (
      AutoMovieEngineQuaternion.rotateVectorY(initial.frame.rotation, UP) <
        1 - 1e-8 ||
      Math.abs(initial.frame.position.y - through.at.y) > ALLOWANCE ||
      Math.min(...depth) > ALLOWANCE ||
      Math.max(...depth) < -ALLOWANCE ||
      Math.min(...across) >= through.width / 2 ||
      Math.max(...across) <= -through.width / 2
    )
      return refuse(
        name + " is outside the selected aperture's level threshold",
      );
  }
  const fallback: IHumanMaterialContactFace = {
    frame: {
      position: through.at,
      rotation: AutoMovieEngineMath.quaternionFromBasis(
        through.across,
        UP,
        normal,
      ),
    },
    outline: [
      { x: -through.width / 2, y: 0, z: -ALLOWANCE / 2 },
      { x: through.width / 2, y: 0, z: -ALLOWANCE / 2 },
      { x: through.width / 2, y: 0, z: ALLOWANCE / 2 },
      { x: -through.width / 2, y: 0, z: ALLOWANCE / 2 },
    ],
  };
  const site: IHumanMaterialContactSite = prepared ?? {
    support: { kind: "ground" },
    prepareContact: () =>
      AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
        {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        fallback.outline,
      ),
    at: (): IHumanMaterialContactFace => fallback,
  };
  const read: ReturnType<typeof prepareHumanMaterialContactPosture> =
    prepareHumanMaterialContactPosture(
      context.body,
      site,
      CROSSING_CLEARANCE_LOWER_LEGS,
    );
  let lowest: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
  let at: number = 0;
  // A second named twice reads the same clearance twice, and a clearance
  // replaces the lowest only when it is strictly lower, so the repeat changes
  // neither `lowest` nor `at`: the list is not made unique.
  for (const t of [
    ...AutoMovieMotionHumanSignature.times(0, duration, 240),
    ...marks,
    duration,
  ]) {
    const face: IHumanMaterialContactFace = site.at(context.offset + t);
    const clearance: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      read(posture(t), face.frame);
    if (
      clearance !== undefined &&
      clearance.clearance < (lowest?.clearance ?? -ALLOWANCE)
    ) {
      lowest = clearance;
      at = t;
    }
  }
  if (lowest !== undefined)
    refuse(
      `${lowest.bone} crosses ${name} ${(-1000 * lowest.clearance).toFixed(1)} mm below its top at ${at.toFixed(3)} s`,
    );
}

/**
 * Position tolerance below the sill's top, metres.
 */
const ALLOWANCE: number = 0.001;

/**
 * World up for an aperture whose author supplied no separate material.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
