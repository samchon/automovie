import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionMovement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { readFilmPropModel } from "../../internal/motion-compiler/film/readFilmPropModel";

/** Compile object placement and seat references before binding a model. */
export namespace AutoMovieMotionObjectCompiler {
  /** Resolve the placement once and bind each model's own local contacts. */
  export function stage(
    subject: string,
    placement: IAutoMovieMotionHumanObject.IPlacement,
    movement?: IAutoMovieMotionMovement,
  ): (model: IAutoMovieMotionHumanObject.IModel) => IAutoMovieMotionHumanProp {
    const frame: IAutoMovieRigidTransform = stand(placement);
    const fixed: boolean | undefined = placement.fixed;
    return (model: IAutoMovieMotionHumanObject.IModel): IAutoMovieMotionHumanProp => {
      const { affordances, shapes } = readFilmPropModel(model);
      return {
        subject,
        model,
        movement,
        frame: { position: { ...frame.position }, rotation: { ...frame.rotation } },
        fixed,
        affordances,
        points: Object.fromEntries(
          affordances.map(
            ({ id, frame }): [string, IAutoMovieMotionHumanProp.IPointsEntry] => [
              id,
              {
                point: frame.translation,
                normal: AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
                  x: 0,
                  y: 1,
                  z: 0,
                }),
              },
            ],
          ),
        ),
        shapes,
        body: model.body ?? undefined,
        hasArticulations: model.hasArticulations,
      };
    };
  }

  /** Bind a named seat or the first seat of each supplied model. */
  export function seat(
    carrier: string,
    id?: string,
  ): (model: IAutoMovieMotionHumanObject.IModel) => IAutoMovieMotionHumanSeated.ISeat {
    return (model: IAutoMovieMotionHumanObject.IModel): IAutoMovieMotionHumanSeated.ISeat => {
      const seat: IAutoMovieAffordance | undefined = model.affordances?.find(
        (affordance: IAutoMovieAffordance): boolean =>
          affordance.kind === "seat" && (id ?? affordance.id) === affordance.id,
      );
      return {
        carrier,
        point: id,
        depth: seat?.depth,
        back: seat?.back,
        workingSeat: seat?.workingSeat,
        astride: seat?.astride,
        mount: seat?.mount,
        footrestPoints: seat?.footrests,
        handholdPoints: seat?.handholds,
      };
    };
  }
}
/** A placement as the world frame a prop states. */
function stand(
  placement: IAutoMovieMotionHumanObject.IPlacement,
): IAutoMovieRigidTransform {
  return placement.position === undefined
    ? {
        position: placement.at,
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle({
          x: 0,
          y: 1,
          z: 0,
        })(placement.yaw),
      }
    : { position: placement.position, rotation: placement.rotation };
}
