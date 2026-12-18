import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSoftTextile,
  IAutoMovieMotionMovement,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanObjectArticulateSite } from "../../../internal/object-articulation/readHumanObjectArticulateSite";
import { prepareHumanGripFrame } from "../../../internal/object-grips/prepareHumanGripFrame";
import { prepareHumanObstacleBlocking } from "../../../internal/object-obstacles/prepareHumanObstacleBlocking";
import { prepareHumanObjectHeldFit } from "../../../internal/object-placement/prepareHumanObjectHeldFit";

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
  ): IAutoMovieMotionFrameTarget;

  /**
   * Bind a prop attachment to its displayed bone.
   *
   * The reader requires this body's resolved bones with the selected slot
   * present. A grip socket places its local point on its declared bone and
   * uses that bone's world rotation. Each result owns its position and
   * rotation.
   *
   * @param body The performer's body.
   * @param grip The hand or the bone.
   * @returns The reader of the attachment's world frame from resolved bones.
   */
  export function prepareGrip(
    body: IAutoMovieMotionHumanBody,
    grip: IAutoMovieMotionHumanObject.IGrip,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform;

  export function prepareGrip(
    first: IAutoMovieMotionHumanObject.IGrip | IAutoMovieMotionHumanBody,
    second?: string | IAutoMovieMotionHumanObject.IGrip,
  ):
    | IAutoMovieMotionFrameTarget
    | ((bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform) {
    if ("skeleton" in first)
      return prepareHumanGripFrame(first, second as IAutoMovieMotionHumanObject.IGrip);
    const grip: IAutoMovieMotionHumanObject.IGrip = first;
    const performer: string | undefined = second as string | undefined;
    return grip.bone === undefined
      ? {
          type: "site",
          entity: performer,
          site: grip.side === "left" ? "gripLeft" : "gripRight",
        }
      : { type: "link", entity: performer, link: grip.bone };
  }

  /**
   * Resolve a prop's explicit site reader or the narrow projection prepared
   * from its bound articulation provider.
   *
   * @param prop The prop's articulation provider and site reader.
   * @returns The site reader, or none.
   */
  export function articulateSite(
    prop: Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">,
  ): IAutoMovieMotionHumanProp["articulateSite"] {
    return readHumanObjectArticulateSite(prop);
  }

  /**
   * Bind the fixed offsets for a two-handed prop fit.
   *
   * For each grip, take `inverse(handWorld) · propWorld` at closure. The fit
   * centers the prop's grip points on the socket midpoint and preserves their
   * spacing.
   *
   * @param offsetA The first hand's fixed offset.
   * @param offsetB The second hand's fixed offset.
   * @returns A reader from the two displayed world grip frames, in offset
   *   order, to a fresh world prop frame.
   */
  export function prepareHeld(
    offsetA: IAutoMovieRigidTransform,
    offsetB: IAutoMovieRigidTransform,
  ): (
    handA: IAutoMovieRigidTransform,
    handB: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform {
    return prepareHumanObjectHeldFit(offsetA, offsetB);
  }

  /**
   * The first obstacle that blocks a straight stretch of floor path for a body
   * of the given size, if any.
   *
   * @param obstacles The scene's obstacles.
   * @param need The breadth and height the body needs to pass, metres.
   * @returns The reader of a stretch, from where it starts on the floor to
   *   where it ends, world metres: the nearest block along it, or `null` when
   *   it is free.
   */
  export function prepareBlocking(
    obstacles: readonly IAutoMovieMotionHumanObstacle[],
    need: IAutoMovieMotionHumanObstacle.INeed,
  ): (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanObstacle.IBlock | null {
    return prepareHumanObstacleBlocking(obstacles, need);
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
