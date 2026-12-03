import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanArmTrajectoryBoxGap } from "./humanArmTrajectoryBoxGap";

/** Bind each audit part's geometry once, then prepare its signed pair contact. */
export function prepareHumanPartContacts(
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
): (first: number, second: number) => IHumanPartContact {
  const geometry: readonly (readonly Shape[])[] = model.parts.map(
    ({ shapes }) => shapes.map(AutoMovieEnginePhysics.prepareShapeContact),
  );
  const rest: readonly IPlacedPart[] = place(model.rest);
  const stance: readonly IPlacedPart[] = place(model.stance);
  function place(
    parts: IAutoMovieMotionHumanAuditTangleModel.IModel["rest"],
  ): (IPlacedPart)[] {
    return parts.map(
      ({ pose }, i): IPlacedPart => ({
        pose,
        bounds: geometry[i]!.map((shape: Shape): Box => shape.bounds(pose)),
      }),
    );
  }
  return (first: number, second: number): IHumanPartContact => {
    const a: readonly Shape[] = geometry[first]!;
    const b: readonly Shape[] = geometry[second]!;
    function read(
      poseA: IAutoMovieRigidTransform,
      poseB: IAutoMovieRigidTransform,
      boundsA?: readonly Box[],
      boundsB?: readonly Box[],
      below: number = Infinity,
    ): IAutoMoviePhysicalShapePairContact | undefined {
      let least: IAutoMoviePhysicalShapePairContact | undefined;
      for (const [i, one] of a.entries())
        for (const [j, two] of b.entries()) {
          const boxes: readonly [Box, Box] | undefined =
            boundsA === undefined || boundsB === undefined
              ? undefined
              : [boundsA[i]!, boundsB[j]!];
          if (boxes !== undefined) {
            const gap: number = humanArmTrajectoryBoxGap(boxes[0], boxes[1]);
            if (gap > 0 && gap >= (least?.distance ?? below)) continue;
          }
          const found: IAutoMoviePhysicalShapePairContact =
            AutoMovieEnginePhysics.readShapePairContact(
              one,
              two,
              poseA,
              poseB,
              boxes,
            );
          if (found.distance < (least?.distance ?? below)) least = found;
        }
      return least;
    }
    function deformation(one: IPlacedPart, two: IPlacedPart): number {
      return -(read(one.pose, two.pose, one.bounds, two.bounds, 0)?.distance ?? 0);
    }
    const depth: number = Math.max(
      0,
      deformation(rest[first]!, rest[second]!),
      deformation(stance[first]!, stance[second]!),
    );
    return {
      reference: depth > AutoMovieEngineFilmTolerance.SELF ? Infinity : depth,
      read,
    };
  };
}

type Shape = ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
type Box = IAutoMoviePhysicalShapeBounds.IResult;

interface IPlacedPart {
  pose: IAutoMovieRigidTransform;
  bounds: readonly Box[];
}

interface IHumanPartContact {
  /** A pair joined by its build uses only the audit's bone-axis probes. */
  reference: number;

  /** The least signed contact at the two current poses, if they have shapes. */
  read: (
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
    boundsA?: readonly Box[],
    boundsB?: readonly Box[],
    below?: number,
  ) => IAutoMoviePhysicalShapePairContact | undefined;
}
