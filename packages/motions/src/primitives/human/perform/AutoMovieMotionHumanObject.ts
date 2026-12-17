import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSoftTextile,
  IAutoMovieMotionMovement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Stage a model in a performance so that actions can name its affordances.
 *
 * The object is any model that declares affordances in its own space. A sit, a
 * grasp, a touch or a look then goes to the contact the object names.
 *
 * A gripped prop stays in the hand through later actions until a set-down, a
 * toss, a drop or a hand-over releases it.
 */
export namespace AutoMovieMotionHumanObject {
  /** Resolution, material contact and boundaries of a textile. */
  export type ITextile = Omit<IAutoMovieMotionHumanSoftTextile, "type" | "model">;

  /**
   * Stage an object as a prop.
   *
   * Every affordance is also a named point of the prop, its normal along the
   * affordance's `+Y`, so `{ kind: "prop", subject, point: "pull" }` is a
   * target.
   *
   * @param subject The prop's subject.
   * @param model The object.
   * @param placement Where it rests until something takes it.
   * @param movement What carries the object and turns its joints, such as a
   *   vehicle's drive or a door's swing; nothing but hands move it when absent.
   */
  export function prop(
    subject: string,
    model: IAutoMovieMotionHumanObject.IModel,
    placement: IAutoMovieMotionHumanObject.IPlacement,
    movement?: IAutoMovieMotionMovement,
  ): IAutoMovieMotionHumanProp {
    const affordances: readonly IAutoMovieAffordance[] = model.affordances ?? [];
    return {
      subject,
      model,
      movement,
      frame: stand(placement),
      fixed: placement.fixed,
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
      shapes: model.shapes?.(),
      body: model.body ?? undefined,
      hasArticulations: model.hasArticulations,
    };
  }

  /**
   * Hang a soft cord between the two ends of a span of another prop's model.
   *
   * No point of the cord runs farther from an end, or from a hand that grips it,
   * than the cord's length between them.
   *
   * @param span The span's id on the owner's model, one with a rest length.
   * @param props The cord, its owner, its mass and its contact.
   */
  export function cord(
    span: string,
    props: IAutoMovieMotionHumanObject.ICord,
  ): IAutoMovieMotionHumanProp {
    const { subject, owner, ...soft } = props;
    return {
      subject,
      frame: owner.frame,
      points: {},
      soft: { type: "cord", owner: owner.subject, span, ...soft },
    };
  }

  /**
   * Lay a cloth panel or a cord out as a prop that bends.
   *
   * Its size, mass and thickness are the model's. A flag follows its staff along
   * its whole hoist. The rest moves under contact, gravity and the hands that
   * grip it.
   *
   * @param subject The prop's subject.
   * @param model The cloth or cord.
   * @param placement Where it begins.
   * @param props Its resolution, contact, solver and boundaries.
   */
  export function textile(
    subject: string,
    model: IAutoMovieMotionHumanSoftTextile["model"],
    placement: IAutoMovieMotionHumanObject.IPlacement,
    props: ITextile,
  ): IAutoMovieMotionHumanProp {
    return {
      ...prop(subject, { affordances: model.affordances }, placement),
      soft: { type: "textile", model, ...props },
    };
  }

  /**
   * Name an opening of a staged object, such as a doorway, for a body to fit
   * through.
   *
   * @param subject The object's subject.
   * @param id The `aperture` affordance; the object's only one when absent.
   */
  export function aperture(
    subject: string,
    id?: string,
  ): IAutoMovieMotionHumanPartKeepClear.IAperture {
    return { type: "aperture", entity: subject, id };
  }

  /**
   * Name an object's seat for the actions that sit on one.
   *
   * The sitter follows the seat wherever the object goes, and takes the foot
   * rests and hand holds the seat declares.
   *
   * @param model The object.
   * @param id The seat's affordance; the object's only seat when absent.
   * @param carrier The subject the object is staged as.
   */
  export function prepareSeat(
    model: IAutoMovieMotionHumanObject.IModel,
    id: string | undefined,
    carrier: string,
  ): IAutoMovieMotionHumanSeated.ISeat {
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
  }

  /**
   * Name the place on a performer that carries a prop: the grip of a hand, or
   * the bone a prop is worn on.
   *
   * @param grip The hand or the bone.
   * @param performer The performer's subject; the acting one when absent.
   */
  export function prepareGrip(
    grip: IAutoMovieMotionHumanObject.IGrip,
    performer?: string,
  ): IAutoMovieMotionFrameTarget {
    return grip.bone === undefined
      ? {
          type: "site",
          entity: performer,
          site: grip.side === "left" ? "gripLeft" : "gripRight",
        }
      : { type: "link", entity: performer, link: grip.bone };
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
}
