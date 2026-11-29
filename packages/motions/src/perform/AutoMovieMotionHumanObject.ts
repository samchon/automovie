import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidCarrierSample,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionObstacleAperture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { HumanObjectCord } from "./internal/HumanObjectCord";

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
   * @param placement The placement.
   * @returns The frame.
   */
  export function frame(
    placement: IAutoMovieMotionHumanObject.Placement,
  ): IAutoMovieRigidTransform {
    const selected: IAutoMovieMotionHumanObject.PlacementSelection =
      admitPlacement(placement);
    return selected.type === "rigid"
      ? { position: selected.position, rotation: selected.rotation }
      : {
          position: selected.at,
          rotation: AutoMovieEngineQuaternion.fromAxisAngle(
            { x: 0, y: 1, z: 0 },
            selected.yaw,
          ),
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
   * @param placement Where the scene puts it.
   * @returns Fresh placed openings in affordance order.
   */
  export function apertures(
    model: IAutoMovieMotionHumanObject.IModel,
    placement: IAutoMovieMotionHumanObject.Placement,
  ): IAutoMovieMotionObstacleAperture[] {
    const placed: IAutoMovieRigidTransform = frame(placement);
    const out: IAutoMovieMotionObstacleAperture[] = [];
    for (const affordance of model.affordances ?? []) {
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
   *   itself, such as a vehicle on its course; it stays at its placement when
   *   absent.
   * @param contact The world frame of one of its contacts at a film second, for
   *   an object whose parts move within it, such as a pedal on its crank (an
   *   archetype ride's `frame`), with the performance's articulation state at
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
    placement: IAutoMovieMotionHumanObject.Placement,
    motion?: (seconds: number) => IAutoMovieMotionHumanObject.Placement,
    contact?: (
      id: string,
      seconds: number,
      state: Readonly<Record<string, number>>,
    ) => IAutoMovieTransform,
    tracks?: readonly IAutoMovieMotionHumanProp.ITrack[],
    modelAt?: (
      seconds: number,
      state: Readonly<Record<string, number>>,
    ) => IAutoMovieMotionHumanObject.IModel,
  ): IAutoMovieMotionHumanProp {
    const affordances: readonly IAutoMovieAffordance[] =
      model.affordances ?? [];
    const ids: ReadonlySet<string> = new Set(
      affordances.map(
        (affordance: IAutoMovieAffordance): string => affordance.id,
      ),
    );
    const shapes: IAutoMoviePhysicalShape[] | undefined = model.shapes?.();
    const articulate: IAutoMovieMotionHumanProp["articulate"] =
      model.articulate === undefined
        ? undefined
        : (
            state: Readonly<Record<string, number>>,
          ): IAutoMovieMotionHumanProp.IPosed =>
            posedModel(model.articulate!(state));
    const articulateSite: IAutoMovieMotionHumanProp["articulateSite"] =
      model.prepareArticulateSite?.();
    if (articulate !== undefined && articulateSite !== undefined)
      ARTICULATE_SITES.set(articulate, articulateSite);
    const prop: IAutoMovieMotionHumanProp = {
      subject,
      frame: frame(placement),
      points: Object.fromEntries(
        affordances.map((affordance: IAutoMovieAffordance) => [
          affordance.id,
          {
            point: affordance.frame.translation,
            normal: AutoMovieEngineQuaternion.rotateVector(
              affordance.frame.rotation,
              {
                x: 0,
                y: 1,
                z: 0,
              },
            ),
          },
        ]),
      ),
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
              seconds: number,
              state: Readonly<Record<string, number>>,
            ): IAutoMovieMotionHumanProp.IPosed =>
              posedModel(modelAt(seconds, state)),
          }),
      ...(motion === undefined
        ? {}
        : {
            motion: (seconds: number): IAutoMovieRigidTransform =>
              frame(motion(seconds)),
          }),
      ...(contact === undefined
        ? {}
        : {
            point: (
              id: string,
              seconds: number,
              state: Readonly<Record<string, number>>,
            ): IAutoMovieMotionHumanProp.IPlacedPoint | undefined => {
              if (!ids.has(id)) return undefined;
              const at: IAutoMovieTransform = contact(id, seconds, state);
              return {
                point: at.translation,
                rotation: at.rotation,
                normal: AutoMovieEngineQuaternion.rotateVector(at.rotation, {
                  x: 0,
                  y: 1,
                  z: 0,
                }),
              };
            },
          }),
    };
    AutoMovieEngineRigidCarrierSample.adapt(prop, model, motion, contact);
    return prop;
  }

  /**
   * Resolve a prop's explicit site reader or the narrow projection prepared
   * from its bound articulation provider. A copy that keeps the provider keeps
   * its projection. Recreating the prop also recreates the projection.
   */
  export function articulateSite(
    prop: Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">,
  ): IAutoMovieMotionHumanProp["articulateSite"] {
    return (
      prop.articulateSite ??
      (prop.articulate === undefined
        ? undefined
        : ARTICULATE_SITES.get(prop.articulate))
    );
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
   * of its front edge, the heading a sitter faces, and the depth and backrest
   * it declares.
   *
   * @param model The object.
   * @param placement Where the scene puts it.
   * @param id The seat's affordance id; the object's only seat when absent.
   * @param carrier The subject of the prop the object is, when it may move, so
   *   a sit follows the seat in its frame and the seat's own contact within it
   *   (`IAutoMovieMotionHumanSeated.ISeat.carrier` and `point`); absent for a
   *   seat in the world.
   * @returns The seat.
   * @throws {AutoMovieMotionHumanRefusal} When the object has no such seat, or
   *   several and none is named, listing its seats.
   */
  export function seat(
    model: IAutoMovieMotionHumanObject.IModel,
    placement: IAutoMovieMotionHumanObject.Placement,
    id?: string,
    carrier?: string,
  ): IAutoMovieMotionHumanSeated.ISeat {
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
    const world: IAutoMovieRigidTransform = frame(placement);
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(world.rotation, found.frame.rotation),
      { x: 0, y: 0, z: 1 },
    );
    const rests: ReturnType<typeof footrests> = footrests(
      model.affordances ?? [],
      found,
      world,
    );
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
      ...(Object.keys(rests.at).length === 0
        ? {}
        : {
            footrests: rests.at,
            ...(carrier === undefined ? {} : { footrestPoints: rests.ids }),
          }),
      ...(carrier === undefined ? {} : { carrier, point: found.id }),
    };
  }

  /*
   * Where the feet rest on an object while its seat is sat on: the tread
   * nearest the seat on each side among the object's pedals and stirrups, or,
   * when it has none below the seat, two points of the nearest bar below it, a
   * quarter of the bar's length to each side of its middle.
   *
   * A point counts as below the seat when it lies under the sitting surface in
   * the seat's own frame, whose `+X` is the sitter's left. Whether a leg
   * reaches a rest is the sitting law's to judge on the body that sits.
   */
  function footrests(
    affordances: readonly IAutoMovieAffordance[],
    seat: IAutoMovieAffordance,
    world: IAutoMovieRigidTransform,
  ): ISeatFootrests {
    const inverse: IAutoMovieTransform["rotation"] =
      AutoMovieEngineQuaternion.inverse(seat.frame.rotation);
    function seated(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, seat.frame.translation),
      );
    }
    function placed(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(world.rotation, point),
      );
    }
    function below(kinds: readonly string[]): IAutoMovieAffordance[] {
      return affordances
        .filter(
          (affordance: IAutoMovieAffordance): boolean =>
            kinds.includes(affordance.kind) &&
            seated(affordance.frame.translation).y < 0,
        )
        .sort(
          (a: IAutoMovieAffordance, b: IAutoMovieAffordance): number =>
            AutoMovieEngineVector3.length(seated(a.frame.translation)) -
            AutoMovieEngineVector3.length(seated(b.frame.translation)),
        );
    }
    const out: ISeatFootrests = { at: {}, ids: {} };

    // The nearest tread on each side comes first in the sorted list.
    for (const tread of below(["pedal", "stirrup"])) {
      const side: AutoMovieHumanSide =
        seated(tread.frame.translation).x > 0 ? "left" : "right";
      if (out.ids[side] !== undefined) continue;
      out.at[side] = placed(tread.frame.translation);
      out.ids[side] = tread.id;
    }
    if (Object.keys(out.at).length !== 0) return out;
    const bar: IAutoMovieAffordance | undefined = below(["bar"])[0];
    if (bar === undefined || bar.length === undefined) return out;
    const reach: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      bar.frame.rotation,
      { x: bar.length / 4, y: 0, z: 0 },
    );
    const ends: IAutoMovieVector3[] = [
      AutoMovieEngineVector3.add(bar.frame.translation, reach),
      AutoMovieEngineVector3.subtract(bar.frame.translation, reach),
    ].sort(
      (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
        seated(b).x - seated(a).x,
    );
    return {
      at: { left: placed(ends[0]!), right: placed(ends[1]!) },
      ids: { left: bar.id, right: bar.id },
    };
  }
}

/*
 * The tagged frame of a placement, for authored props and sampled placement
 * callbacks alike. Untagged frames predate the tag; the type gives each the
 * other frame's fields as `never`, so its `position` tells them apart. The
 * caller's nested rigid components and options are retained.
 */
function admitPlacement(
  placement: IAutoMovieMotionHumanObject.Placement,
): IAutoMovieMotionHumanObject.PlacementSelection {
  if (placement.type !== undefined) return placement;
  return placement.position === undefined
    ? { ...placement, type: "floor" }
    : { ...placement, type: "rigid" };
}
/*
 * One model's derived projection belongs to its full articulation provider.
 */
const ARTICULATE_SITES: WeakMap<
  NonNullable<IAutoMovieMotionHumanProp["articulate"]>,
  NonNullable<IAutoMovieMotionHumanProp["articulateSite"]>
> = new WeakMap();

/*
 * Where each footrest is placed and which affordance carries it.
 */
interface ISeatFootrests {
  /*
   * The footrest points from the seat reader's world frame.
   */
  at: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

  /*
   * The model affordance serving each footrest.
   */
  ids: Partial<Record<AutoMovieHumanSide, string>>;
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
  const angles: ReturnType<typeof humanPostureHeading.angles> =
    humanPostureHeading.angles(rotation);
  return Math.abs(angles.pitch) < 1e-6 && Math.abs(angles.roll) < 1e-6
    ? {}
    : { pitch: angles.pitch, roll: angles.roll };
}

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
