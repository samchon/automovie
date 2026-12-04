import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanPutDownAperture,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IPutDownRoute } from "./IPutDownRoute";
import { preparePutDownTarget } from "../../compose/internal/preparePutDownTarget";
import { preparePutDownPlan } from "./preparePutDownPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { PUT_DOWN_FAMILY } from "./PUT_DOWN_FAMILY";
import { PUT_DOWN_LEGACY_INTERRUPTS } from "./PUT_DOWN_LEGACY_INTERRUPTS";
import { readPutDownDemands } from "./readPutDownDemands";

/*
 * Register and stage an aligned solid-object insertion and seated handoff.
 *
 * Use with AutoMovieMotionHumanChain.extend({ putDownAperture }) and supply the law to
 * AutoMovieMotionHumanPerformance. The receptacle must hold its opening and seat fixed until
 * the empty hand has withdrawn through the opening. The authored corridor must
 * clear the prop and hand.
 *
 * Adult shape-sorter trials distinguish transport to the opening from
 * insertion, with orientation primarily adjusted during transport (Ossmy et al.
 * 2020, Figures 1 and 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6851484/).
 *
 * A load set onto a seat it does not mate with (no `via`, no guide) rests
 * wholly past the seat's socket, which marks where the receptacle's floor
 * begins behind the opening: the load's own extent behind its origin, along
 * the passage inward, decides how far.
 *
 * A receptacle with a guide (`onto.guide`) carries the object itself from the
 * opening to the seat: the object rides the guide's socket while the placement
 * drives the guide's slider back to the seat, as a scabbard guides its blade
 * home, and the hand follows on its grip.
 */
export const putDownAperture: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPutDownAperture> =
  {
    name: "putDownAperture",
    family: PUT_DOWN_FAMILY,
    // Over a carrier, a seated rider sheathing: the hand's work alone.
    overlay: true,
    interrupts: PUT_DOWN_LEGACY_INTERRUPTS,
    demands: readPutDownDemands,
    plan,
  };

/*
 * Resolve the distinct, aligned receiver frames and ask placement to join them.
 * Parameter context: The action entry state, grip and authored receptacle.
 * Returns: The staged placement plan with an aperture event before seating.
 * If the named grip, opening or seat cannot be used.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDownAperture>,
): IAutoMovieMotionHumanActionPlan {
  const { hand, onto, prop } = context.params;
  const side: AutoMovieHumanSide = hand ?? "right";
  if (context.entry.holds[side] !== prop || !prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "prop",
      value: prop,
      feasible: {
        kind: "alternatives",
        values: [context.entry.holds[side] ?? "none"],
      },
      reason: "aperture placement starts with the object in the selected hand",
      fix: "grasp the object with that hand before placing it",
    });
  if (
    onto === undefined ||
    !onto.prop ||
    !onto.aperture ||
    !onto.point ||
    onto.prop === prop
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "onto",
      value: onto?.prop ?? "absent",
      feasible: { kind: "alternatives", values: ["a separate receptacle"] },
      reason:
        "aperture placement needs an opening and a seat on a separate prop",
      fix: "name a receptacle and both of its affordances",
    });

  const seat: IAutoMovieRigidTransform = preparePutDownTarget(context)(
    (): IAutoMoviePose => context.entry.pose,
  )!;
  function through(point: string): IAutoMovieRigidTransform {
    return preparePutDownTarget({
      ...context,
      params: { prop, onto: { ...onto, point } },
    })((): IAutoMoviePose => context.entry.pose)!;
  }
  const mouth: IAutoMovieRigidTransform = through(onto.aperture);
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    mouth.position,
    seat.position,
  );

  // Preserve the original straight passage and its admission.
  if (
    AutoMovieEngineVector3.length(offset) <= Number.EPSILON ||
    AutoMovieEngineQuaternion.angle(mouth.rotation, seat.rotation) > 1e-6
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "onto.aperture",
      value: onto.aperture,
      feasible: {
        kind: "alternatives",
        values: ["a distinct aligned opening"],
      },
      reason:
        "the opening and seat must share an attitude at distinct positions",
      fix: "author the opening and seat in the same attitude at distinct positions",
    });

  // Named approach and insertion sockets turn the straight passage into a
  // route of fixed, aligned waypoints relative to the seat.
  const approach: readonly string[] = onto.approach ?? [];
  const insertion: readonly string[] = onto.insertion ?? [];
  let route: IPutDownRoute | undefined;
  if (approach.length !== 0 || insertion.length !== 0) {
    const ids: string[] = [
      ...approach,
      onto.aperture,
      ...insertion,
      onto.point,
    ];
    const reader: IAutoMovieMotionHumanPropReader = context.prop(onto.prop);
    const offsets: IAutoMovieVector3[] = [];
    for (const [index, id] of ids.entries()) {
      const posed: IAutoMovieRigidTransform =
        id === onto.aperture ? mouth : id === onto.point ? seat : through(id);
      const next: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        posed.position,
        seat.position,
      );
      const previous: IAutoMovieVector3 | undefined = offsets[index - 1];
      if (
        reader.prop.affordances?.find(
          (item: IAutoMovieAffordance): boolean => item.id === id,
        )?.rides !== undefined ||
        AutoMovieEngineQuaternion.angle(posed.rotation, seat.rotation) > 1e-6 ||
        (previous !== undefined &&
          AutoMovieEngineVector3.distance(previous, next) <= Number.EPSILON)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "onto",
          value: `${onto.prop}.${id}`,
          reason:
            "the insertion path needs fixed, aligned consecutive frames at distinct positions",
          fix: "name fixed sockets with the seat's attitude in the order the hand travels",
        });
      offsets.push(next);
    }
    route = {
      approach: offsets.slice(0, approach.length),
      insertion: offsets.slice(approach.length + 1, -1),
    };
  }

  // A load set through the opening onto a seat it does not mate with (no
  // `via`, no guide) rests wholly past the seat's socket, the place where the
  // receptacle's floor begins behind the opening: moved along the passage's
  // inward direction (the opening to its first stop past it) by the load's
  // own extent behind its origin there, its colliders' support read exactly.
  // The stops past the opening move with it; the opening and the approach
  // stay where the receptacle declares them.
  const rested: IAutoMovieVector3 | undefined =
    onto.via === undefined && onto.guide === undefined
      ? restedPast(
          context.prop(prop).prop.shapes ?? [],
          seat.rotation,
          AutoMovieEngineVector3.subtract(
            (insertion.length === 0 ? seat : through(insertion[0]!)).position,
            mouth.position,
          ),
        )
      : undefined;
  const plan: IAutoMovieMotionHumanActionPlan =
    rested === undefined
      ? preparePutDownPlan(context, offset, route)
      : preparePutDownPlan(
          context,
          AutoMovieEngineVector3.subtract(offset, rested),
          route === undefined
            ? undefined
            : {
                approach: route.approach.map(
                  (stop: IAutoMovieVector3): IAutoMovieVector3 =>
                    AutoMovieEngineVector3.subtract(stop, rested),
                ),
                insertion: route.insertion,
              },
          rested,
        );
  // The placing arm is laid as one admitted trajectory by the planner it shares
  // (`putDownPlan`): the passage held on its route, the transports to it and
  // back from it planned; over a carrier the carried hand keeps its riding
  // goal.
  if (onto.guide === undefined) return plan;

  // A guided receptacle carries the object from the opening to the seat: the
  // object rides the guide's socket while the slider runs back to the seat,
  // on the insertion's own minimum-jerk clock, until the seat mount takes it.
  function share(name: string): number {
    return plan.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === name,
    )!.time / plan.end;
  }
  const entry: number = share("aperture");
  const placed: number = share("placed");
  const length: number = AutoMovieEngineVector3.length(offset);
  const duration: number = plan.end;
  const span: number = placed - entry;
  const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    ...plan,
    mounts: [
      { prop, onto: onto.prop, point: onto.guide.slide, start: entry },
      ...(plan.mounts ?? []),
    ],
    drives: [
      ...(plan.drives ?? []),
      {
        prop: onto.prop,
        articulation: onto.guide.slider,
        start: entry,
        end: placed,
        travel: (t: number): number =>
          length *
          (1 -
            profile(Math.min(1, Math.max(0, (t / duration - entry) / span))).s),
      },
    ],
  };
}

/*
 * How far from its seat's socket a load set through an opening rests, world
 * metres: along the passage's inward direction, by the load's extent behind its
 * origin there, so the whole load lies past the socket.
 * Parameter shapes: The load's colliders, in its own frame.
 * Parameter rotation: The load's attitude on the seat, world.
 * Parameter inward: The passage's direction past the opening, world; any
 * length.
 * Returns: The rest's offset from the socket; zero for a load with no
 * colliders.
 */
function restedPast(
  shapes: readonly IAutoMoviePhysicalShape[],
  rotation: IAutoMovieQuaternion,
  inward: IAutoMovieVector3,
): IAutoMovieVector3 {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(inward);
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    along,
  );
  let behind: number = 0;
  for (const shape of shapes)
    behind = Math.max(
      behind,
      -AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape)(
        {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        local,
      )[0],
    );
  return AutoMovieEngineVector3.scale(along, behind);
}
