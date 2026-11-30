import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDunk,
  IAutoMovieMotionHumanPhases,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { DunkData } from "./DunkData";
import { dunkPlace } from "./dunkPlace";

/*
 * A basketball dunk from the take-off plant (`IAutoMovieMotionHumanDunk`).
 *
 * The body loads on the plant and leaves the floor: off both feet after a jump
 * stop, or off one with the other knee driven up after a stride (Vint and
 * Hinrichs 1996, J Appl Biomech 12:338, one- against two-foot running jumps).
 * It rises on the ballistic arc that brings its hands to the ring
 * (`AutoMovieMotionHumanFlight.arc`, meeting the hang stance), the hands carry
 * the ball above the opening and throw it down through it
 * (`AutoMovieMotionHumanCustody.launch`), then hook the ring
 * (`AutoMovieMotionHumanGrip.on`) and the body hangs below it with the arms
 * straight (`AutoMovieMotionHumanBase.hang`). It lets go, drops on a second
 * arc and lands with its knees giving, facing the court.
 *
 * The leap is the performer's: the rise the hands need, from their reach at
 * the plant to the ring (`dunkPlace`), against the centre-of-mass rise of a
 * running jump at the performer's skill (`DunkData.RISE`). A dunk the
 * performer cannot jump is refused, as most adults cannot dunk on a
 * regulation ring.
 *
 * The dunk follows the approach cut at the take-off foot's strike: a `run`
 * toward the ring cut at that foot's contact (the penultimate step already
 * taken), or a gather that stops the body there. It reads the body where it
 * plants, so the flight's horizontal speed is the plant's distance from the
 * hang over the flight's time: a plant far from the ring makes a long, low
 * leap, one under it a vertical one.
 *
 * Its timings are the discipline's ranges, read at the performer's skill and
 * reported in the plan's variations; its placements are provisional, each
 * naming the measurement it lacks (`DunkData`).
 */
export const dunk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDunk.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "dunk",
    // The flight cannot be broken off once the feet leave the floor.
    interrupts: {},
    discipline: { name: "dunk", ranges: DunkData.RANGES },
    plan: act,
  });

/*
 * The dunk's act.
 * Parameter context: The plant, the ball held and the hoop.
 * Returns: The act.
 * Refuses a take-off foot without a stride, a hang below a slap, and a rise
 * beyond the performer's jump.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDunk.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanDunk.IParams = context.params;
  const lead: AutoMovieHumanSide = params.hand ?? "right";
  const stride: boolean = params.gather === "stride";
  if (params.takeoff !== undefined && !stride)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "takeoff",
      value: params.takeoff,
      reason:
        "a jump stop leaves the floor off both feet, so it has no take-off foot",
      fix: 'give gather: "stride" with the take-off foot, or leave takeoff out',
    });
  const plant: AutoMovieHumanSide = params.takeoff ?? other(lead);
  // Every quantity the dunk varies, read at the performer's skill and
  // reported in the plan's variations.
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  const read = (range: IAutoMovieMotionHumanVariation.IRange): number => {
    const quantified: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range });
    uses.push(quantified.use);
    return quantified.value;
  };
  const hang: number = HumanBound.least(
    "hang",
    params.hang ?? read(DunkData.HANG),
    DunkData.SLAP,
    "s",
  );
  const sides: readonly AutoMovieHumanSide[] =
    (params.hands ?? 2) === 2 ? ["left", "right"] : [lead];
  const place: dunkPlace.IPlace = dunkPlace(context, {
    hoop: params.hoop,
    sides,
    lead,
    hangOut: read(DunkData.HANG_OUT),
    landOut: read(DunkData.LAND_OUT),
  });

  // The leap the hang needs against the performer's jump at their skill (a
  // range without scatter, so the refusal never depends on the seed).
  const rise: number = place.hung.y - place.root.y + read(DunkData.APEX);
  const jump: number = read(DunkData.RISE);
  if (rise > jump)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hoop",
      value: rise,
      feasible: { kind: "range", minimum: null, maximum: jump, unit: "m" },
      reason: `hanging from the ring needs a ${rise.toFixed(2)} m rise, beyond this performer's ${jump.toFixed(2)} m jump`,
      fix: "dunk with a taller or more skilled performer, or on a lower ring",
    });

  // The phases: the load, the rise to the release, the throw through the
  // ring, the hang, the drop and the landing's give.
  const rising: number = AutoMovieMotionHumanFlight.solve(context, {
    from: { type: "root" },
    to: world(place.hung),
    apex: rise,
  }).seconds;
  const dropping: number = AutoMovieMotionHumanFlight.solve(context, {
    from: world(place.hung),
    to: world({ ...place.landed, y: place.landed.y - read(DunkData.CROUCH) }),
    apex: read(DunkData.PUSH_OFF),
  }).seconds;
  const throwing: number = read(DunkData.THROW);
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "plant",
          length: {
            type: "range",
            range: stride ? DunkData.STRIDE_BRAKE : DunkData.STOP_BRAKE,
          },
          event: false,
        },
        {
          name: "load",
          length: {
            type: "range",
            range: stride ? DunkData.STRIDE_PUSH : DunkData.STOP_PUSH,
          },
          event: false,
        },
        {
          name: "takeoff",
          length: Math.max(rising - throwing, DunkData.MIN_RISE),
        },
        { name: "release", length: throwing },
        { name: "grab", length: hang },
        { name: "letGo", length: dropping },
        { name: "land", length: { type: "range", range: DunkData.ABSORB } },
      ],
      manner: params.manner,
    });

  // The stances: the plant loaded and extended, the hang, the landing and the
  // recovery (`dunkPlace.stances`).
  const base: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.hang(
    context,
    {
      phases,
      stances: dunkPlace.stances(place, {
        sides,
        plant: stride ? plant : undefined,
        feetApart: read(DunkData.FEET_APART),
      }),
    },
  );

  // The ball: carried above the opening, thrown down through the net.
  const opening = (y: number): IAutoMovieMotionFrameTarget => ({
    type: "offset",
    of: { type: "site", entity: params.hoop, site: "rimOpening" },
    axes: "world",
    transform: { position: { x: 0, y, z: 0 }, rotation: IDENTITY },
  });
  return {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanFlight.arc(context, {
        phases,
        from: "takeoff",
        to: "grab",
      }),
      AutoMovieMotionHumanFlight.arc(context, {
        phases,
        from: "letGo",
        to: "land",
      }),
      ...sides.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart =>
          AutoMovieMotionHumanGrip.on(context, {
            phases,
            side,
            target: place.bars.get(side)!,
            grip: "hook",
            from: "takeoff",
            stages: [
              {
                type: "goal",
                goal: {
                  effector: { type: "held", prop: params.ball },
                  target: opening(read(DunkData.LIFT)),
                },
                at: "release",
              },
            ],
            at: "grab",
            release: "letGo",
            back: "end",
          }),
      ),
      AutoMovieMotionHumanCustody.launch(context, {
        phases,
        prop: params.ball,
        sides,
        at: "release",
        aim: {
          type: "target",
          target: opening(-DunkData.NET),
          seconds: throwing,
        },
      }),
      {
        primitives: [],
        modifiers: [],
        events: [],
        claims: [],
        defaults: [],
        leans: [],
        attachments: [],
        variations: uses,
      },
    ],
  };
}

/*
 * The dunk's instants.
 */
type Instant =
  | "start"
  | "plant"
  | "load"
  | "takeoff"
  | "release"
  | "grab"
  | "letGo"
  | "land"
  | "end";

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The other side.
 */
function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/*
 * A fixed world point as a frame target.
 */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: IDENTITY } };
}
