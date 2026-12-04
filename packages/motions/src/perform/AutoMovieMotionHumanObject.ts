import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEnginePlanarRegion,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidCarrierSample,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieAffordanceKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectChecked,
  IAutoMovieMotionHumanObjectOver,
  IAutoMovieMotionHumanObjectPlacementSelection,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionObstacleAperture,
  IAutoMoviePhysicalShape,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeadingAngles } from "../posture/internal/humanPostureHeadingAngles";
import { HumanObjectCord } from "./internal/HumanObjectCord";
import { HumanObstacle } from "./internal/HumanObstacle";
import { HumanPropHold } from "./internal/HumanPropHold";

/**
 * Attach actions to an object: an object says where a person meets it through
 * its affordances (a seat, a handle, a surface), and this gives the actions
 * what they read of it, placed in the world.
 *
 * The object is any model that declares affordances in its own space, such as
 * an archetype; nothing here depends on how it was made. Its place is where the
 * scene puts it. A sitting action then sits on the seat the chair declares, at
 * the height and depth the chair has, and a grasp, a touch or a look goes to
 * the contact the object names instead of to coordinates written by hand.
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
    const turn: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    return (
      placement: IAutoMovieMotionHumanObject.IPlacement,
    ): IAutoMovieRigidTransform => {
      const selected: IAutoMovieMotionHumanObjectPlacementSelection =
        admitPlacement(placement);
      return selected.type === "rigid"
        ? { position: selected.position, rotation: selected.rotation }
        : { position: selected.at, rotation: turn(selected.yaw) };
    };
  }

  /**
   * The openings an object declares, placed in the world.
   *
   * Each `aperture` affordance keeps its width along the contact's `+X` and its
   * height along `+Y`, as the affordance record states them. An aperture that
   * states no width or no height is left out, since nothing says how much it
   * clears, and so is one whose width axis stands vertical.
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
    const affordances: readonly IAutoMovieAffordance[] =
      model.affordances ?? [];
    const frame: ReturnType<typeof prepareFrame> = prepareFrame();
    return (
      placement: IAutoMovieMotionHumanObject.IPlacement,
    ): IAutoMovieMotionObstacleAperture[] => {
      const placed: IAutoMovieRigidTransform = frame(placement);
      const out: IAutoMovieMotionObstacleAperture[] = [];
      for (const affordance of affordances) {
        if (
          affordance.kind !== "aperture" ||
          affordance.width === undefined ||
          affordance.height === undefined
        )
          continue;
        const local: IAutoMovieAffordance["frame"] = affordance.frame;
        const origin: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          placed.rotation,
          local.translation,
        );
        const x: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          placed.rotation,
          AutoMovieEngineQuaternion.rotateVector(local.rotation, {
            x: 1,
            y: 0,
            z: 0,
          }),
        );
        const level: number = Math.hypot(x.x, x.z);
        // A vertical width axis can acquire a horizontal component from rounding.
        if (level <= 1e-9) continue;
        out.push({
          id: affordance.id,
          at: {
            x: placed.position.x + origin.x,
            y: placed.position.y + origin.y,
            z: placed.position.z + origin.z,
          },
          across: { x: x.x / level, y: 0, z: x.z / level },
          width: affordance.width,
          height: affordance.height,
        });
      }
      return out;
    };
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
   *   such as a pedal on its crank (an archetype ride's `frame`), with the
   *   performance's articulation state at that second composed on the object's
   *   own movement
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
    contact?: AutoMovieEngineRigidCarrierSample.Point,
    tracks?: readonly IAutoMovieMotionHumanProp.ITrack[],
    modelAt?: (
      t: number,
      state: Readonly<Record<string, number>>,
    ) => IAutoMovieMotionHumanObject.IModel,
  ): IAutoMovieMotionHumanProp {
    const affordances: readonly IAutoMovieAffordance[] =
      model.affordances ?? [];
    const frame: ReturnType<typeof prepareFrame> = prepareFrame();
    const ids: readonly string[] = affordances.map(
      (affordance: IAutoMovieAffordance): string => affordance.id,
    );
    const points: Record<string, IAutoMovieMotionHumanProp.IPointsEntry> = {};
    for (const affordance of affordances)
      points[affordance.id] = {
        point: affordance.frame.translation,
        normal: AutoMovieEngineQuaternion.rotateVector(
          affordance.frame.rotation,
          { x: 0, y: 1, z: 0 },
        ),
      };
    const shapes: IAutoMoviePhysicalShape[] | undefined = model.shapes?.();
    const articulateSite: IAutoMovieMotionHumanProp["articulateSite"] =
      model.prepareArticulateSite?.();
    const articulate: IAutoMovieMotionHumanProp["articulate"] =
      model.articulate === undefined
        ? undefined
        : Object.assign(
            (
              state: Readonly<Record<string, number>>,
            ): IAutoMovieMotionHumanProp.IPosed =>
              posedModel(model.articulate!(state)),
            articulateSite === undefined ? {} : { site: articulateSite },
          );
    const prop: IAutoMovieMotionHumanProp = {
      subject,
      frame: frame(placement),
      points,
      affordances,
      ...(placement.fixed === true ? { fixed: true } : {}),
      ...(shapes === undefined ? {} : { shapes }),
      ...(tracks === undefined || tracks.length === 0 ? {} : { tracks }),
      ...(articulate === undefined && articulateSite !== undefined
        ? { articulateSite }
        : {}),
      ...(model.body === undefined || model.body === null
        ? {}
        : { body: model.body }),

      ...(model.hasArticulations === undefined
        ? {}
        : { hasArticulations: model.hasArticulations }),
      // An object whose parts move is posed by the performance's state.
      ...(articulate === undefined ? {} : { articulate }),
      ...(modelAt === undefined
        ? {}
        : {
            poseAt: (
              t: number,
              state: Readonly<Record<string, number>>,
            ): IAutoMovieMotionHumanProp.IPosed =>
              posedModel(modelAt(t, state)),
          }),
      ...(motion === undefined
        ? {}
        : {
            motion: (t: number): IAutoMovieRigidTransform => frame(motion(t)),
          }),
      ...(contact === undefined
        ? {}
        : {
            point: (
              id: string,
            ): ((
              t: number,
              state: Readonly<Record<string, number>>,
            ) => IAutoMovieMotionHumanProp.IPlacedPoint | undefined) => {
              if (!ids.includes(id)) return (): undefined => undefined;
              const read: ReturnType<typeof contact> = contact(id);
              return (
                t: number,
                state: Readonly<Record<string, number>>,
              ): IAutoMovieMotionHumanProp.IPlacedPoint => {
                const placed: IAutoMovieTransform = read(t, state);
                return {
                  point: placed.translation,
                  rotation: placed.rotation,
                  normal: AutoMovieEngineQuaternion.rotateVector(
                    placed.rotation,
                    { x: 0, y: 1, z: 0 },
                  ),
                };
              };
            },
          }),
    };
    return AutoMovieEngineRigidCarrierSample.adapt(
      prop,
      model,
      motion,
      contact,
    );
  }

  /**
   * Resolve a prop's explicit site reader or the narrow projection prepared
   * from its bound articulation provider. A copy that keeps the provider keeps
   * its projection. Recreating the prop also recreates the projection.
   */
  export function articulateSite(
    prop: Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">,
  ): IAutoMovieMotionHumanProp["articulateSite"] {
    return prop.articulateSite ?? prop.articulate?.site;
  }

  /**
   * Create a soft cord on a model span's own endpoints and rest length. The
   * owning prop and returned cord both belong in the performance props.
   *
   * The cord declares geodesic tethers at its rest length, so no particle runs
   * farther from the model's attachments, or from a gripping hand while it
   * holds, than the cord's length between them, however few sweeps its solver
   * runs.
   */
  export function cord(
    model: IAutoMovieMotionHumanObject.ISpanModel,
    span: string,
    props: IAutoMovieMotionHumanObject.ICord,
  ): IAutoMovieMotionHumanProp {
    return HumanObjectCord(model, span, props);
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
   * @returns The reader of the seat where the scene puts the object.
   * @throws {AutoMovieMotionHumanRefusal} When the object has no such seat, or
   *   several and none is named, listing its seats.
   */
  export function prepareSeat(
    model: IAutoMovieMotionHumanObject.IModel,
    id?: string,
    carrier?: string,
  ): (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ) => IAutoMovieMotionHumanSeated.ISeat {
    const seats: IAutoMovieAffordance[] = (model.affordances ?? []).filter(
      (affordance: IAutoMovieAffordance): boolean => affordance.kind === "seat",
    );
    const found: IAutoMovieAffordance | undefined =
      id === undefined
        ? seats.length === 1
          ? seats[0]
          : undefined
        : seats.find(
            (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
          );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "seat",
        value: id,
        feasible: {
          kind: "alternatives",
          values: seats.map(
            (affordance: IAutoMovieAffordance): string => affordance.id,
          ),
        },
        reason:
          id !== undefined
            ? `the object has no seat named ${id}`
            : seats.length === 0
              ? "the object declares no seat"
              : `the object has ${seats.length} seats, and none is named`,
        fix: "name one of the object's seats, or sit on an object that has one",
      });
    const footrests: (world: IAutoMovieRigidTransform) => ISeatDeclared =
      prepareDeclared(model.affordances ?? [], found, "footrests");
    const handholds: (world: IAutoMovieRigidTransform) => ISeatDeclared =
      prepareDeclared(model.affordances ?? [], found, "handholds");
    const frame: ReturnType<typeof prepareFrame> = prepareFrame();
    return (
      placement: IAutoMovieMotionHumanObject.IPlacement,
    ): IAutoMovieMotionHumanSeated.ISeat => {
      const world: IAutoMovieRigidTransform = frame(placement);
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(world.rotation, found.frame.rotation),
        { x: 0, y: 0, z: 1 },
      );
      const rests: ISeatDeclared = footrests(world);
      const holds: ISeatDeclared = handholds(world);
      return {
        at: AutoMovieEngineVector3.add(
          world.position,
          AutoMovieEngineQuaternion.rotateVector(
            world.rotation,
            found.frame.translation,
          ),
        ),
        yaw: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
        ...tilted(
          AutoMovieEngineQuaternion.multiply(
            world.rotation,
            found.frame.rotation,
          ),
        ),
        ...(found.depth === undefined ? {} : { depth: found.depth }),
        ...(found.back === undefined ? {} : { back: found.back }),
        ...(found.workingSeat === undefined
          ? {}
          : { workingSeat: found.workingSeat }),
        ...(found.astride === undefined ? {} : { astride: found.astride }),
        ...(found.mount === undefined ? {} : { mount: found.mount }),
        ...(rests.at.left === undefined && rests.at.right === undefined
          ? {}
          : {
              footrests: rests.at,
              ...(carrier === undefined ? {} : { footrestPoints: rests.ids }),
            }),
        ...(holds.at.left === undefined && holds.at.right === undefined
          ? {}
          : {
              handholds: holds.frames,
              ...(carrier === undefined ? {} : { handholdPoints: holds.ids }),
            }),
        ...(carrier === undefined ? {} : { carrier, point: found.id }),
      };
    };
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
    return HumanPropHold.prepareFrame(body, grip);
  }

  /** Bind the displayed grip at closure to measure a prop's fixed hand-local offset. */
  export function prepareClosure(
    hand: IAutoMovieRigidTransform,
  ): (prop: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    return AutoMovieEngineRigidTransform.prepareRelative(hand);
  }
  /**
   * Bind the fixed offsets for a two-handed prop fit.
   *
   * For each grip, take `inverse(handWorld) · propWorld` at closure. The fit
   * snapshots these offsets for the hold. It centers the prop's grip points on
   * the socket midpoint and preserves their spacing.
   *
   * The fit blends the two implied rotations halfway, then turns the grip line
   * onto the socket line. A span shorter than 1 nm leaves the blend. Directions
   * whose angle has sine below 1e-9 count as collinear. Parallel directions
   * leave the blend. Opposed directions turn about the blended prop's +Y
   * projected across the line, with +X as fallback.
   *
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
    return HumanPropHold.prepareFit(
      HumanPropHold.prepareOffset<[]>(offsetA),
      HumanPropHold.prepareOffset<[]>(offsetB),
    );
  }

  /**
   * The first obstacle that blocks a straight stretch of floor path for a body
   * of the given size, if any.
   *
   * An obstacle whose underside is at or above `need.height` is passed under,
   * and one whose underside is above the floor but below it blocks for
   * `headroom`. A footprint standing on the floor blocks as a `solid` unless
   * the path passes through one of its apertures, and an aperture blocks when
   * it is narrower than `need.breadth` (`narrow`) or lower than `need.height`
   * (`headroom`). Only the footprint as given and the heights are read, never
   * an obstacle's `motion`.
   *
   * @param obstacles The scene's obstacles.
   * @param need The breadth and height the body needs to pass, metres.
   * @returns The reader of a stretch, from where it starts on the floor to where
   *   it ends, world metres, `y` not read: the nearest block along it, or `null`
   *   when it is free.
   */
  export function prepareBlocking(
    obstacles: readonly IAutoMovieMotionHumanObstacle[],
    need: IAutoMovieMotionHumanObstacle.INeed,
  ): (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanObstacle.IBlock | null {
    return HumanObstacle.prepareBlocking(obstacles, need);
  }

  /**
   * Read a site a prop declares, or refuse it with the sites of that kind the
   * prop has.
   *
   * Use it for a site's data, such as a grip's aperture or a surface's extent.
   * For its world frame at a second, give `AutoMovieMotionHumanFrame.at` the
   * site as its target. Inputs: `prop`, the prop; `site`, the affordance's id;
   * `kinds`, the kinds the act can use, any when absent; `axis`, the
   * template's input that named the site. Skill and seed change nothing.
   *
   * Modeled on Unreal `UStaticMeshComponent::GetSocketByName`, which looks up a
   * mesh's own sockets by name.
   *
   * @param context The occurrence's context.
   * @param props The prop, its site, the kinds and the axis.
   * @returns The affordance, in the prop's own space at rest.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `axis` when the prop
   *   declares no such site or declares it as another kind.
   */
  export function site(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanObject.ISite,
  ): IAutoMovieAffordance {
    const usable: IAutoMovieAffordance[] = (
      context.prop(props.prop).prop.affordances ?? []
    ).filter(
      (affordance: IAutoMovieAffordance): boolean =>
        props.kinds === undefined || props.kinds.includes(affordance.kind),
    );
    const found: IAutoMovieAffordance | undefined = usable.find(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === props.site,
    );
    if (found !== undefined) return found;
    const what: string =
      props.kinds === undefined ? "site" : props.kinds.join(" or ");
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: props.axis,
      value: props.site,
      feasible: {
        kind: "alternatives",
        values: usable.map(
          (affordance: IAutoMovieAffordance): string => affordance.id,
        ),
      },
      reason: `${props.prop} declares no ${what} "${props.site}"`,
      fix: `name a ${what} of ${props.prop}, or declare one on it`,
    });
  }

  /**
   * Check that a prop is what an act needs: its kind, its sites, its joints'
   * travels and the hand that holds it.
   *
   * Use it before composing, in place of comparing a prop's data with a number of
   * one's own. Omitted inputs are not checked, and the first that fails is
   * reported. Nothing moves, and skill and seed change nothing.
   *
   * - `kind`: `fixture` is a prop declared `fixed`; `portable` is any other;
   *   `ball` is a portable prop of exactly one sphere shape.
   * - `sites`: each must name one of the prop's points or affordances.
   * - `joints`: each articulation's travel at the second must lie within the
   *   film's site tolerance of the one given: 5 degrees for a `hinge`, `knob`,
   *   `wheel` or `crank`, 5 mm for a `slider`, `button`, `pedal` or `trigger`.
   *   An articulation the performance has not moved stands at 0.
   * - `held`: the performer's hand that holds the prop at the second, or
   *   `none` when no hand of anyone holds it.
   *
   * Modeled on MoveIt `RobotState::getAttachedBody`
   * (`moveit_core/robot_state/include/moveit/robot_state/robot_state.hpp` at
   * 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b): what is attached is read from
   * the state, never inferred from distances.
   *
   * @param context The occurrence's context.
   * @param props The prop, what it must be, and the second, seconds since the
   *   action's start (0 when absent).
   * @returns Success, or an `affordance` failure on the first input the prop
   *   fails, with the prop's own value and what passes: `prop` for a subject
   *   the performance lacks, `kind`, `sites[i]`, `joints[i].articulation` for
   *   an articulation it lacks, `joints[i].travel` for a travel outside the
   *   tolerance, or `held`.
   */
  export function check(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanObject.ICheck,
  ):
    | IAutoMovieMotionHumanObjectChecked
    | IAutoMovieMotionHumanMeasureFailure {
    const t: number = context.offset + (props.time ?? 0);
    let reader: IAutoMovieMotionHumanPropReader;
    try {
      reader = context.prop(props.prop);
    } catch {
      // The context throws for a subject it lacks; the check reports it as
      // the measure's own failure instead.
      return failure({
        axis: "prop",
        value: props.prop,
        feasible: null,
        reason: `the performance has no prop "${props.prop}"`,
        fix: "name a prop the performance places",
      });
    }
    const prop: IAutoMovieMotionHumanProp = reader.prop;
    if (props.kind !== undefined) {
      const kind: "ball" | "portable" | "fixture" = kindOf(prop);
      if (props.kind !== kind && !(props.kind === "portable" && kind === "ball"))
        return failure({
          axis: "kind",
          value: kind,
          feasible: { kind: "alternatives", values: [props.kind] },
          reason: `"${props.prop}" is a ${kind}, not a ${props.kind}`,
          fix: `give the act a ${props.kind}, or declare "${props.prop}" as one`,
        });
    }
    const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
    const sites: string[] = [
      ...Object.keys(prop.points),
      ...affordances.map(
        (affordance: IAutoMovieAffordance): string => affordance.id,
      ),
    ];
    for (const [i, site] of (props.sites ?? []).entries())
      if (!sites.includes(site))
        return failure({
          axis: `sites[${i}]`,
          value: site,
          feasible: { kind: "alternatives", values: sites },
          reason: `"${props.prop}" declares no site "${site}"`,
          fix: "name one of the prop's sites, or declare the site on it",
        });
    const travels: Readonly<Record<string, number>> =
      reader.state?.(t) ?? {};
    for (const [i, joint] of (props.joints ?? []).entries()) {
      const articulation: IAutoMovieAffordance | undefined = affordances.find(
        (affordance: IAutoMovieAffordance): boolean =>
          affordance.id === joint.articulation &&
          TRAVEL[affordance.kind] !== undefined,
      );
      if (articulation === undefined)
        return failure({
          axis: `joints[${i}].articulation`,
          value: joint.articulation,
          feasible: {
            kind: "alternatives",
            values: affordances
              .filter(
                (affordance: IAutoMovieAffordance): boolean =>
                  TRAVEL[affordance.kind] !== undefined,
              )
              .map((affordance: IAutoMovieAffordance): string => affordance.id),
          },
          reason: `"${props.prop}" has no articulation "${joint.articulation}"`,
          fix: "name one of the prop's articulations",
        });
      const tolerance: ITravelTolerance = TRAVEL[articulation.kind]!;
      const travel: number = travels[joint.articulation] ?? 0;
      if (Math.abs(travel - joint.travel) > tolerance.within)
        return failure({
          axis: `joints[${i}].travel`,
          value: travel,
          feasible: {
            kind: "range",
            minimum: joint.travel - tolerance.within,
            maximum: joint.travel + tolerance.within,
            unit: tolerance.unit,
          },
          reason: `"${props.prop}"'s ${joint.articulation} stands at ${travel} ${tolerance.unit}, beyond ${tolerance.within} ${tolerance.unit} of ${joint.travel} ${tolerance.unit}`,
          fix: "move the articulation to the travel first, or check the travel it stands at",
        });
    }
    if (props.held !== undefined) {
      const holder: IAutoMovieMotionHumanPropReader.IHolder | undefined =
        reader.holderAt?.(t);
      const held: AutoMovieHumanSide | "none" | undefined =
        holder === undefined
          ? "none"
          : holder.subject === context.subject
            ? holder.side
            : undefined;
      if (held !== props.held)
        return failure({
          axis: "held",
          value: held ?? holder!.subject,
          feasible:
            held === undefined
              ? null
              : { kind: "alternatives", values: [held] },
          reason:
            held === undefined
              ? `"${props.prop}" is held by ${holder!.subject}`
              : held === "none"
                ? `no hand holds "${props.prop}"`
                : `the ${held} hand holds "${props.prop}"`,
          fix: "take the prop in the hand the act needs first, or check the hand that holds it",
        });
    }
    return { success: true };
  }

  /**
   * Read where a point lies over a prop's surface: its height, and how far inside
   * the outline it is, metres.
   *
   * Use it to see that a hand, a foot or a landing lies on a surface's top. Use
   * `AutoMovieMotionHumanFrame.face` for the outline itself. Nothing moves, and
   * skill and seed change nothing.
   *
   * The point is the target's origin at the second, carried into the surface's
   * frame (`AutoMovieMotionHumanFrame.face`): its height runs along the
   * surface's +Y, and its place is tested against the outline in the frame's
   * XZ plane, the boundary counting as inside. `inside` is its distance to the
   * outline's nearest edge.
   *
   * Modeled on Godot `Geometry2D::is_point_in_polygon`
   * (`core/math/geometry_2d.h` at 7c97c297793ce4711679491d34693a5719a79ebe), as
   * `AutoMovieEnginePlanarGeometry.pointInPolygon` holds it.
   *
   * @param context The occurrence's context.
   * @param props The surface, the frame whose origin is read, and the second,
   *   seconds since the action's start.
   * @returns The place, or `affordance` (axis `site`) for a surface the prop
   *   lacks or one with a missing or invalid outline: name a surface with a
   *   simple outline of nonzero area; or
   *   `reach` (axis `target`) for a point outside it, its value the metres to
   *   the outline's nearest edge: move the point onto the surface.
   * @throws {Error} When the performance has no prop of that subject, as
   *   `AutoMovieMotionHumanFrame.face` throws.
   */
  export function over(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanObject.IOver,
  ): IAutoMovieMotionHumanObjectOver | IAutoMovieMotionHumanMeasureFailure {
    const face: IAutoMovieMotionHumanFrame.IFace | null =
      AutoMovieMotionHumanFrame.prepareFace(context, {
        prop: props.prop,
        site: props.site,
      })(props.time);
    if (face === null)
      return failure({
        axis: "site",
        value: props.site,
        feasible: null,
        reason: `"${props.prop}" has no surface "${props.site}" with an extent`,
        fix: "name a surface affordance of the prop that states its outline or extent",
      });
    const outline: readonly IAutoMoviePlanarPoint[] = face.outline.map(
      ({ x, z }: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x, y: z }),
    );
    const invalid: string | null = AutoMovieEnginePlanarRegion.failure({
      outer: outline,
    });
    if (invalid !== null)
      return failure({
        axis: "site",
        value: props.site,
        feasible: null,
        reason: invalid,
        fix: "give the surface a simple outline with nonzero area",
      });
    const local: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(
      face.frame,
    )(
      AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target })(
        props.time,
      ).position,
    );
    const flat: IAutoMovieVector3 = { x: local.x, y: 0, z: local.z };
    const edge: number = Math.min(
      ...face.outline.map((corner: IAutoMovieVector3, i: number): number => {
        const next: IAutoMovieVector3 =
          face.outline[(i + 1) % face.outline.length]!;
        return AutoMovieEngineMath.preparePointSegmentDistance(
          { x: corner.x, y: 0, z: corner.z },
          { x: next.x, y: 0, z: next.z },
        )(flat);
      }),
    );
    if (
      !AutoMovieEnginePlanarGeometry.pointInPolygon(
        { x: local.x, y: local.z },
        outline,
      )
    )
      return {
        success: false,
        kind: "reach",
        axis: "target",
        value: edge,
        feasible: null,
        reason: `the point lies ${edge} m outside the outline of "${props.prop}"'s ${props.site}`,
        fix: "move the point onto the surface, or read another surface",
      };
    return { success: true, height: local.y, inside: edge };
  }

  /*
   * The affordances a seat names for its sitter's sides, placed in the world:
   * where its feet rest (`IAutoMovieAffordance.footrests`) or what its hands
   * hold (`IAutoMovieAffordance.handholds`), each of any kind. A seat states
   * its own: one that names none rests the feet and holds the hands on
   * nothing of the object, and whether a leg or an arm reaches what it names
   * is the sitting law's to judge on the body that sits.
   * Throws: A refusal when the seat names an id the object does not have,
   * listing the ids it has.
   */
  function prepareDeclared(
    affordances: readonly IAutoMovieAffordance[],
    seat: IAutoMovieAffordance,
    field: "footrests" | "handholds",
  ): (world: IAutoMovieRigidTransform) => ISeatDeclared {
    const names: Partial<Record<AutoMovieHumanSide, string>> =
      (field === "footrests" ? seat.footrests : seat.handholds) ?? {};
    const left: ISeatNamed | undefined = prepareNamed(
      affordances,
      seat,
      field,
      "left",
      names.left,
    );
    const right: ISeatNamed | undefined = prepareNamed(
      affordances,
      seat,
      field,
      "right",
      names.right,
    );
    return (world: IAutoMovieRigidTransform): ISeatDeclared => {
      const l: IAutoMovieMotionHumanSeated.IHandhold | undefined =
        left?.frame(world);
      const r: IAutoMovieMotionHumanSeated.IHandhold | undefined =
        right?.frame(world);
      return {
        at: {
          ...(l === undefined ? {} : { left: l.position }),
          ...(r === undefined ? {} : { right: r.position }),
        },
        ids: {
          ...(left === undefined ? {} : { left: left.id }),
          ...(right === undefined ? {} : { right: right.id }),
        },
        frames: {
          ...(l === undefined ? {} : { left: l }),
          ...(r === undefined ? {} : { right: r }),
        },
      };
    };
  }

  /*
   * One affordance a seat names for a side of its sitter, resolved once; none
   * where it names none.
   */
  function prepareNamed(
    affordances: readonly IAutoMovieAffordance[],
    seat: IAutoMovieAffordance,
    field: "footrests" | "handholds",
    side: AutoMovieHumanSide,
    id: string | undefined,
  ): ISeatNamed | undefined {
    if (id === undefined) return undefined;
    const named: IAutoMovieAffordance | undefined = affordances.find(
      (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
    );
    if (named === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: field,
        value: id,
        feasible: {
          kind: "alternatives",
          values: affordances.map(
            (affordance: IAutoMovieAffordance): string => affordance.id,
          ),
        },
        reason: `the seat ${seat.id} names ${id} for its sitter's ${side} ${field === "footrests" ? "foot" : "hand"}, and the object has no such affordance`,
        fix: "name one of the object's affordances, or give the object the one it names",
      });
    return {
      id: named.id,
      frame: (
        world: IAutoMovieRigidTransform,
      ): IAutoMovieMotionHumanSeated.IHandhold => ({
        position: AutoMovieEngineVector3.add(
          world.position,
          AutoMovieEngineQuaternion.rotateVector(
            world.rotation,
            named.frame.translation,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          world.rotation,
          named.frame.rotation,
        ),
        ...(named.aperture === undefined
          ? {}
          : { aperture: named.aperture }),
      }),
    };
  }
}

/*
 * One affordance a seat names for a side of its sitter.
 */
interface ISeatNamed {
  /*
   * Its id.
   */
  id: string;

  /*
   * Its frame in the world, where the object is.
   */
  frame: (
    world: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanSeated.IHandhold;
}

/*
 * The tagged frame of a placement, for authored props and sampled placement
 * callbacks alike. Untagged frames predate the tag; the type gives each the
 * other frame's fields as `never`, so its `position` tells them apart. The
 * caller's nested rigid components and options are retained.
 */
function admitPlacement(
  placement: IAutoMovieMotionHumanObject.IPlacement,
): IAutoMovieMotionHumanObjectPlacementSelection {
  if (placement.type !== undefined) return placement;
  return placement.position === undefined
    ? { ...placement, type: "floor" }
    : { ...placement, type: "rigid" };
}
/*
 * The affordances a seat names for its sitter's sides: where each is placed,
 * which affordance it is and its world frame.
 */
interface ISeatDeclared {
  /*
   * Each named affordance's point in the world.
   */
  at: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

  /*
   * Each named affordance's id.
   */
  ids: Partial<Record<AutoMovieHumanSide, string>>;

  /*
   * Each named affordance's frame in the world and the width across its grip.
   */
  frames: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanSeated.IHandhold>
  >;
}

/*
 * The alternatives of `TiltedResult`'s site.
 */
type TiltedResult = "pitch" | "roll";

/*
 * A seat's pitch and roll in the world, as a posture's, when the seat is not
 * level.
 * Parameter rotation: The seat's world rotation.
 * Returns: The tilt, empty for a level seat.
 */
function tilted(
  rotation: IAutoMovieQuaternion,
): Pick<IAutoMovieMotionHumanSeated.ISeat, TiltedResult> {
  const angles: ReturnType<typeof humanPostureHeadingAngles> =
    humanPostureHeadingAngles(rotation);
  return Math.abs(angles.pitch) < 1e-6 && Math.abs(angles.roll) < 1e-6
    ? {}
    : { pitch: angles.pitch, roll: angles.roll };
}

/*
 * An `affordance` failure of a measure (`check`, `over`).
 */
function failure(
  props: Omit<IAutoMovieMotionHumanMeasureFailure, "success" | "kind">,
): IAutoMovieMotionHumanMeasureFailure {
  return { success: false, kind: "affordance", ...props };
}

/*
 * What a prop is to a hand: a fixture when declared fixed, a ball when it is
 * one sphere, and portable otherwise.
 */
function kindOf(
  prop: IAutoMovieMotionHumanProp,
): "ball" | "portable" | "fixture" {
  if (prop.fixed === true) return "fixture";
  return prop.shapes?.length === 1 && prop.shapes[0]!.kind === "sphere"
    ? "ball"
    : "portable";
}

/*
 * How far an articulation's travel may stand from the one checked, in its own
 * unit (`IAutoMovieAffordance.travel`): the film's site attitude for a turn,
 * its site distance for a run.
 */
interface ITravelTolerance {
  /* The tolerance. */
  within: number;

  /* Its unit. */
  unit: "deg" | "m";
}

/*
 * The tolerance of each articulation kind; none for a kind that does not
 * articulate.
 */
const TRAVEL: Readonly<Partial<Record<AutoMovieAffordanceKind, ITravelTolerance>>> = {
  hinge: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  knob: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  wheel: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  crank: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  slider: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  button: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  pedal: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  trigger: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
};

/*
 * Read the posed affordances, colliders and span endpoints in model space.
 */
function posedModel(
  model: IAutoMovieMotionHumanObject.IModel,
): IAutoMovieMotionHumanProp.IPosed {
  const shapes: IAutoMoviePhysicalShape[] | undefined = model.shapes?.();
  return {
    affordances: model.affordances ?? [],
    ...(shapes === undefined ? {} : { shapes }),
    ...(model.span === undefined ? {} : { span: model.span.bind(model) }),
  };
}
