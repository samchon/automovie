import { AutoMovieCoreRigidCarrierSample } from "@automovie/core";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionObstacleAperture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftCollider,
  IAutoMovieSoftSolver,
} from "@automovie/interface";

import { createHumanObjectProp } from "../../../internal/object-articulation/createHumanObjectProp";
import { createHumanObjectCord } from "../../../internal/object-cords/createHumanObjectCord";
import { createHumanObjectTextile } from "../../../internal/object-cords/createHumanObjectTextile";
import { prepareHumanGripFrame } from "../../../internal/object-grips/prepareHumanGripFrame";
import {
  prepareHumanObjectApertures,
} from "../../../internal/object-placement/prepareHumanObjectApertures";
import { prepareHumanObjectFrame } from "../../../internal/object-placement/prepareHumanObjectFrame";
import { prepareHumanObjectSeat } from "../../../internal/object-placement/prepareHumanObjectSeat";

/**
 * Place a model in a performance so that actions can name its affordances.
 *
 * The object is any model that declares affordances in its own space. Its place
 * is where the scene puts it. A sit, a grasp, a touch or a look then goes to the
 * contact the object names.
 *
 * A gripped prop stays in the hand through later actions until a set-down, a
 * toss, a drop or a hand-over releases it.
 */
export namespace AutoMovieMotionHumanObject {
  /**
   * A placement as a rigid world frame.
   *
   * @returns The reader of the frame of a placement.
   */
  export function prepareFrame(): (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ) => IAutoMovieRigidTransform {
    return prepareHumanObjectFrame();
  }

  /**
   * The openings an object declares, placed in the world.
   *
   * Each `aperture` affordance keeps its width along the contact's `+X` and its
   * height along `+Y`. An aperture without a width or a height is left out, and
   * so is one whose width axis stands vertical.
   *
   * @param model The object.
   * @returns The reader, at where the scene puts it, of fresh placed openings in
   *   affordance order.
   */
  export function prepareApertures(
    model: IAutoMovieMotionHumanObject.IModel,
  ): (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ) => IAutoMovieMotionObstacleAperture[] {
    return prepareHumanObjectApertures(model);
  }

  /**
   * An object as a prop of a performance: actions aim at its contacts by their
   * ids, hands grasp its handles, and it rides the hand that holds it.
   *
   * Every affordance is also a named point of the prop, at the contact with the
   * contact's `+Y` as its outward normal, so `{ kind: "prop", subject, point:
   * "pull" }` is a target.
   *
   * @param subject The prop's subject id in the performance.
   * @param model The object.
   * @param placement Where it rests before any hand takes it.
   * @param motion Where it is at a film second, for an object that moves by
   *   itself, such as a vehicle on its trajectory; it stays at its placement when
   *   absent.
   * @param contact The reader of one of its contacts, by its id, giving the
   *   world frame at a film second, for an object whose parts move within it,
   *   such as a pedal on its crank, with the performance's articulation state at
   *   that second composed on the object's own movement
   *   (`IAutoMovieMotionHumanProp.point`): an articulation the state names is
   *   set on the moved model, one it leaves out keeps the travel the movement
   *   gives it. Each contact moves rigidly with the object when absent.
   * @param tracks The object's own movements after a trigger, each an
   *   articulation's travel from its start (`IHumanProp.tracks`); none when
   *   absent.
   * @param modelAt The model posed in its own frame at a film second, with the
   *   performance's articulation state composed on it as for `contact`, read
   *   when action preparation asks for a material snapshot.
   * @returns The prop with the pose readers supplied by the model and its
   *   track.
   */
  export function prop(
    subject: string,
    model: IAutoMovieMotionHumanObject.IModel,
    placement: IAutoMovieMotionHumanObject.IPlacement,
    motion?: (t: number) => IAutoMovieMotionHumanObject.IPlacement,
    contact?: AutoMovieCoreRigidCarrierSample.Point,
    tracks?: readonly IAutoMovieMotionHumanProp.ITrack[],
    modelAt?: (
      t: number,
      state: Readonly<Record<string, number>>,
    ) => IAutoMovieMotionHumanObject.IModel,
  ): IAutoMovieMotionHumanProp {
    return createHumanObjectProp(
      subject,
      model,
      placement,
      motion,
      contact,
      tracks,
      modelAt,
    );
  }

  /**
   * Create a soft cord on a model span's own endpoints and rest length. The
   * owning prop and returned cord both belong in the performance props.
   *
   * No point of the cord runs farther from the model's attachments, or from a
   * hand that grips it, than the cord's length between them.
   */
  export function cord(
    model: IAutoMovieMotionHumanObject.ISpanModel,
    span: string,
    props: IAutoMovieMotionHumanObject.ICord,
  ): IAutoMovieResult<IAutoMovieMotionHumanProp, IAutoMovieMotionError, null> {
    return createHumanObjectCord(model, span, props);
  }

  /** Material and integration settings for a placed textile. */
  export interface ITextile {
    /** Particles across a panel's width, or one for a cord. */
    columns: number;
    /** Particles along the panel's length or the cord, including its ends. */
    rows: number;
    /** Fixed-step integration, constraint response and budget. */
    solver: IAutoMovieSoftSolver;
    /** Coulomb coefficient for contact with the boundaries and itself. */
    friction: number;
    /** Additional static or moving material anchors. */
    anchors?: readonly IAutoMovieSoftAnchor[];
    /** World or actor-bound collision boundaries. */
    colliders?: readonly IAutoMovieSoftCollider[];
    /** A flag's separate rigid staff, with the same model origin at rest. */
    staff?: string;
  }

  /**
   * Place a published cloth panel or cord as a deformable performance prop.
   * Rest positions, mass and thickness come from the supplied model. A flag
   * follows its separate staff along every particle of its hoist. The other
   * particles move under native soft-body contact and hand grips.
   *
   * @param subject The unique prop subject.
   * @param model The model and its published `cloth` or `cord` record.
   * @param placement Where the textile begins, in world metres.
   * @param props Resolution, material contact, integration and named boundaries.
   * @returns The performance prop with its validated world-space lattice, or
   *   the authored material and solver findings.
   * @mechanics delegated
   */
  export function textile(
    subject: string,
    model: IAutoMovieMotionHumanObject.IModel & ITextileObjectRecord,
    placement: IAutoMovieMotionHumanObject.IPlacement,
    props: ITextile,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanProp,
    IAutoMovieMotionError | IAutoMovieConstraintError,
    null
  > {
    return createHumanObjectTextile(
      prop(subject, model, placement),
      model.record,
      props,
    );
  }

  /**
   * An object's seat in the world, for the actions that sit on one: the middle
   * of its front edge, the heading a sitter faces, the depth and backrest it
   * declares, where its sitter's feet rest and what its sitter's hands hold
   * (`IAutoMovieAffordance.footrests` and `handholds`).
   *
   * @param model The object.
   * @param id The seat's affordance id; the object's only seat when absent.
   * @param carrier The subject of the prop the object is, whenever the sit
   *   reads anything of it (its moving frame, its declared rests and holds), so
   *   a sit follows the seat in its frame and the seat's own contact within it
   *   (`IAutoMovieMotionHumanSeated.ISeat.carrier` and `point`); absent for a
   *   seat in the world that reads nothing of its object.
   * @returns The reader of the seat where the scene puts the object, or the
   *   findings about its seat identity and linked supports.
   */
  export function prepareSeat(
    model: IAutoMovieMotionHumanObject.IModel,
    id?: string,
    carrier?: string,
  ): IAutoMovieResult<IAutoMovieMotionHumanObject.SeatReader, IAutoMovieMotionError, null> {
    return prepareHumanObjectSeat(model, id, carrier);
  }

  /**
   * Bind a prop attachment to its displayed bone.
   *
   * The reader requires this body's resolved bones with the selected slot
   * present. A grip socket places its local point on its declared bone and
   * uses that bone's world rotation. Each result owns its position and rotation.
   */
  export function prepareGrip(
    body: IAutoMovieMotionHumanBody,
    grip: IAutoMovieMotionHumanObject.IGrip,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform {
    return prepareHumanGripFrame(body, grip);
  }

  /** The published shape and material data of a textile prop. */
  interface ITextileObjectRecord {
    readonly record?: unknown;
  }
}
