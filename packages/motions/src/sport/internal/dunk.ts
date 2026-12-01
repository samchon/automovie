import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDunk,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { DunkData } from "./DunkData";
import { dunkPhases } from "./dunkPhases";
import { dunkPlace } from "./dunkPlace";

/*
 * A basketball dunk from the take-off plant (`IAutoMovieMotionHumanDunk`).
 *
 * The body loads on the plant and leaves the floor: off both feet after a jump
 * stop, or off one with the other knee driven up after a stride (Vint and
 * Hinrichs 1996, J Appl Biomech 12:338, one- against two-foot running jumps).
 * The gather raises the ball before the chest as the legs load. The body
 * rises on one ballistic arc from the plant to the hang
 * (`AutoMovieMotionHumanFlight.arc`, meeting the hang stance), peaking at the
 * performer's jump: at the apex the hands are highest and carry the ball
 * above the opening, and as the body falls they throw it down through it
 * (`AutoMovieMotionHumanCustody.launch`), then hook the ring
 * (`AutoMovieMotionHumanGrip.on`) and the body hangs below it with the arms
 * straight (`AutoMovieMotionHumanBase.hang`). It lets go, drops on a second
 * arc and lands with its knees giving, facing the court.
 *
 * The leap is the performer's: the centre-of-mass rise of a running jump at
 * the performer's skill (`DunkData.RISE`), which must clear the rise the
 * hands need from their reach at the plant to the ring (`dunkPlace`) by
 * `DunkData.APEX`. A dunk the performer cannot jump is refused, as most adults
 * cannot dunk on a regulation ring. The release is reached in the air, on the
 * body the arc carries, so it takes no trunk recourse from the plant.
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

  // The leap: the performer's jump at their skill (a range without scatter,
  // so the refusal never depends on the seed). The hands are highest at the
  // apex, where they release the ball above the opening; the body then falls
  // until the hands meet the ring, so the jump must clear the hang by at
  // least `APEX`.
  const need: number = place.hung.y - place.root.y + read(DunkData.APEX);
  const jump: number = read(DunkData.RISE);
  if (need > jump)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hoop",
      value: need,
      feasible: { kind: "range", minimum: null, maximum: jump, unit: "m" },
      reason: `hanging from the ring needs a ${need.toFixed(2)} m rise, beyond this performer's ${jump.toFixed(2)} m jump`,
      fix: "dunk with a taller or more skilled performer, or on a lower ring",
    });

  // The phases: the load, the rise to the apex and the release, the fall to
  // the ring while the ball goes through it, the hang, the drop and the
  // landing's give. The flight from the plant to the hang is one parabola
  // peaking `jump` above the plant (`apex` seconds after take-off).
  const apex: number = AutoMovieMotionHumanFlight.solve(context, {
    from: { type: "root" },
    to: world({ ...place.root, y: place.root.y + jump }),
    apex: jump,
  }).seconds;
  const rising: number = AutoMovieMotionHumanFlight.solve(context, {
    from: { type: "root" },
    to: world(place.hung),
    apex: jump,
  }).seconds;
  const dropping: number = AutoMovieMotionHumanFlight.solve(context, {
    from: world(place.hung),
    to: world({ ...place.landed, y: place.landed.y - read(DunkData.CROUCH) }),
    apex: read(DunkData.PUSH_OFF),
  }).seconds;
  const { phases, throwing }: dunkPhases.IResult = dunkPhases(context, {
    stride,
    hang,
    rising,
    dropping,
    throwing: rising - apex,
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

  // The gather's raise, in the root's frame (the rig's origin on the floor):
  // below and ahead of the lead shoulder joint by shares of the arm, centred
  // between the shoulders for two hands, before the lead shoulder for one.
  const shoulder = (side: AutoMovieHumanSide): IAutoMovieVector3 =>
    AutoMovieMotionHumanFrame.relative(context, {
      target: { type: "link", link: `${side}UpperArm` },
      in: { type: "root" },
      seconds: 0,
    }).position;
  const arm: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  const lifted: IAutoMovieVector3 = shoulder(lead);
  const raised: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "root" },
    transform: {
      position: {
        x:
          sides.length === 2
            ? (shoulder("left").x + shoulder("right").x) / 2
            : lifted.x,
        y: lifted.y - read(DunkData.RAISE_BELOW) * arm,
        z: lifted.z + read(DunkData.RAISE_AHEAD) * arm,
      },
      rotation: IDENTITY,
    },
  };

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
            // The release above the ring is reached in the air: the leap
            // carries the shoulders to it, so no trunk recourse judged on the
            // standing entry applies.
            recourse: [],
            // The gather raises the ball before the chest while the legs
            // load, clear of the thighs the take-off drives up.
            from: "plant",
            stages: [
              {
                type: "goal",
                goal: {
                  effector: { type: "held", prop: params.ball },
                  target: raised,
                  track: "live",
                },
                at: "takeoff",
              },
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
          tolerance: 0,
        },
      }),
      AutoMovieMotionHumanAuthoring.part({ variations: uses }),
    ],
  };
}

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
