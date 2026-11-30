import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDunk,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * The centre-of-mass rise of a running jump, metres: a novice's countermovement
 * jump (0.40 m, physically active male students, Markovic et al. 2004, J
 * Strength Cond Res 18:551) to an elite player's running vertical (0.89 m, the
 * NBA Draft Combine's mean maximum vertical leap). Declared before the law,
 * which lists it in its discipline.
 */
const RISE: IAutoMovieMotionHumanVariation.IRange = {
  key: "dunk.rise",
  novice: 0.4,
  elite: 0.89,
  unit: "m",
  source: {
    type: "cited",
    citation:
      "Markovic et al. 2004, J Strength Cond Res 18:551 (novice CMJ); NBA Draft Combine maximum vertical leap mean (elite)",
  },
};

/*
 * A provisional range of seconds, the same for every skill until measured.
 */
function seconds(
  key: string,
  value: number,
  missing: string,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key,
    novice: value,
    elite: value,
    unit: "s",
    source: { type: "provisional", missing },
  };
}

/*
 * The take-off's seconds on the floor, split at the deepest load: a two-foot
 * jump stop's braking and push (0.12 and 0.13), a one-foot stride's (0.08 and
 * 0.09). Vint and Hinrichs 1996 compare one- and two-foot running jumps
 * without the dunk's ball.
 */
const STOP_BRAKE: IAutoMovieMotionHumanVariation.IRange = seconds(
  "dunk.stop.brake",
  0.12,
  "the braking time of a two-foot jump-stop take-off in measured dunks",
);
const STOP_PUSH: IAutoMovieMotionHumanVariation.IRange = seconds(
  "dunk.stop.push",
  0.13,
  "the propulsive time of a two-foot jump-stop take-off in measured dunks",
);
const STRIDE_BRAKE: IAutoMovieMotionHumanVariation.IRange = seconds(
  "dunk.stride.brake",
  0.08,
  "the braking time of a one-foot stride take-off in measured dunks",
);
const STRIDE_PUSH: IAutoMovieMotionHumanVariation.IRange = seconds(
  "dunk.stride.push",
  0.09,
  "the propulsive time of a one-foot stride take-off in measured dunks",
);

/*
 * Seconds from the ball's release above the ring to the hands on it, the time
 * the ball takes through the opening.
 */
const THROW: IAutoMovieMotionHumanVariation.IRange = seconds(
  "dunk.throw",
  0.1,
  "the release-to-grip interval in measured dunks",
);

/*
 * Seconds of the landing's give and recovery.
 */
const ABSORB: IAutoMovieMotionHumanVariation.IRange = seconds(
  "dunk.absorb",
  0.35,
  "the duration of a dunk landing's give and recovery",
);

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
 * (`AutoMovieMotionHumanGrip.on`, `rim` for one hand, `rimLeft` and
 * `rimRight` for two) and the body hangs below it with the arms straight
 * (`AutoMovieMotionHumanBase.hang`). It lets go, drops on a second arc and
 * lands with its knees giving, facing the court.
 *
 * The leap is the performer's: the rise the hands need, from their reach at
 * the plant to the ring, against the centre-of-mass rise of a running jump at
 * the performer's skill (`RISE`). A dunk the performer cannot jump is refused,
 * as most adults cannot dunk on a regulation ring.
 *
 * The dunk follows the approach cut at the take-off foot's strike: a `run`
 * toward the ring cut at that foot's contact (the penultimate step already
 * taken), or a gather that stops the body there. It reads the body where it
 * plants, so the flight's horizontal speed is the plant's distance from the
 * hang over the flight's time; a plant far from the ring makes a long, low
 * leap, one under it a vertical one.
 *
 * Its timings are the discipline's ranges, read at the performer's skill and
 * reported in the plan's variations; the placements below are provisional,
 * each naming the measurement it lacks.
 */
export const dunk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDunk.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "dunk",
    // The flight cannot be broken off once the feet leave the floor.
    interrupts: {},
    discipline: {
      name: "dunk",
      ranges: [RISE, STOP_BRAKE, STOP_PUSH, STRIDE_BRAKE, STRIDE_PUSH, THROW, ABSORB],
    },
    plan: act,
  });

/*
 * The dunk's act.
 * Parameter context: The plant, the ball held and the hoop.
 * Returns: The act.
 * Refuses a hang below a slap, a take-off foot without a stride, and a rise
 * beyond the performer's jump.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDunk.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanDunk.IParams = context.params;
  const count: 1 | 2 = params.hands ?? 2;
  const lead: AutoMovieHumanSide = params.hand ?? "right";
  const stride: boolean = params.gather === "stride";
  if (params.takeoff !== undefined && !stride)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "takeoff",
      value: params.takeoff,
      reason: "a jump stop leaves the floor off both feet, so it has no take-off foot",
      fix: "give gather: \"stride\" with the take-off foot, or leave takeoff out",
    });
  const plant: AutoMovieHumanSide = params.takeoff ?? other(lead);
  const hang: number = HumanBound.least("hang", params.hang ?? HANG, SLAP, "s");
  const sides: readonly AutoMovieHumanSide[] =
    count === 2 ? ["left", "right"] : [lead];

  // The ring: its front bar's frame, +Y toward the court and +X along it.
  const site = (name: string): IAutoMovieMotionFrameTarget.ISite => ({
    type: "site",
    entity: params.hoop,
    site: name,
  });
  const at = (target: IAutoMovieMotionFrameTarget): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanFrame.at(context, { target, seconds: 0 });
  const rim: IAutoMovieRigidTransform = at(site("rim"));
  const court: IAutoMovieVector3 = level(
    AutoMovieEngineQuaternion.rotateVector(rim.rotation, { x: 0, y: 1, z: 0 }),
  );
  const across: IAutoMovieVector3 = level(
    AutoMovieEngineQuaternion.rotateVector(rim.rotation, { x: 1, y: 0, z: 0 }),
  );
  // Each hand's bar: a lone hand on the front bar; two hands each on the side
  // bar nearer its shoulder.
  const bars: Map<AutoMovieHumanSide, string> = new Map();
  if (count === 1) bars.set(lead, "rim");
  else {
    const shoulder = (side: AutoMovieHumanSide): IAutoMovieVector3 =>
      at({ type: "link", link: `${side}UpperArm` }).position;
    const left: IAutoMovieVector3 = at(site("rimLeft")).position;
    const nearer: boolean =
      AutoMovieEngineVector3.distance(shoulder("left"), left) <=
      AutoMovieEngineVector3.distance(shoulder("right"), left);
    bars.set("left", nearer ? "rimLeft" : "rimRight");
    bars.set("right", nearer ? "rimRight" : "rimLeft");
  }

  // The body measured at the plant: the root, the shoulder's height above it
  // and the arm's reach from the shoulder joint to the grip in the fingers.
  const root: IAutoMovieVector3 = at({ type: "root" }).position;
  const joint = (link: string): IAutoMovieVector3 =>
    at({ type: "link", link: `${lead}${link}` }).position;
  const shoulder: IAutoMovieVector3 = joint("UpperArm");
  const reach: number =
    AutoMovieEngineVector3.distance(shoulder, joint("LowerArm")) +
    AutoMovieEngineVector3.distance(joint("LowerArm"), joint("Hand")) +
    AutoMovieEngineVector3.distance(joint("Hand"), joint("MiddleProximal"));
  // Hanging, the root lies straight below the grip (the hands' bars, their
  // midpoint for two) by the arm and the trunk, `HANG_OUT` toward the court.
  const grip: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    sides
      .map((side: AutoMovieHumanSide): IAutoMovieVector3 => at(site(bars.get(side)!)).position)
      .reduce(
        (sum: IAutoMovieVector3, point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(sum, point),
        { x: 0, y: 0, z: 0 },
      ),
    1 / sides.length,
  );
  const hung: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: grip.x, y: grip.y - reach - (shoulder.y - root.y), z: grip.z },
    AutoMovieEngineVector3.scale(court, HANG_OUT),
  );
  const rise: number = hung.y - root.y;
  const jump: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: RISE });
  if (rise + APEX > jump.value)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hoop",
      value: rise + APEX,
      feasible: {
        kind: "range",
        minimum: null,
        maximum: jump.value,
        unit: "m",
      },
      reason: `hanging from the ring needs a ${(rise + APEX).toFixed(2)} m rise, beyond this performer's ${jump.value.toFixed(2)} m jump`,
      fix: "dunk with a taller or more skilled performer, or on a lower ring",
    });

  // The landing: under and in front of the hang, the feet a hip's breadth
  // apart across the court line, the knees giving.
  const landed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: hung.x, y: root.y, z: hung.z },
    AutoMovieEngineVector3.scale(court, LAND_OUT),
  );
  const rising: number = AutoMovieMotionHumanFlight.solve(context, {
    from: { type: "root" },
    to: world(hung),
    apex: rise + APEX,
  }).seconds;
  const dropping: number = AutoMovieMotionHumanFlight.solve(context, {
    from: world(hung),
    to: world({ ...landed, y: landed.y - CROUCH }),
    apex: PUSH_OFF,
  }).seconds;
  const throwing: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: THROW,
  }).value;
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "plant",
          length: { type: "range", range: stride ? STRIDE_BRAKE : STOP_BRAKE },
          event: false,
        },
        {
          name: "load",
          length: { type: "range", range: stride ? STRIDE_PUSH : STOP_PUSH },
          event: false,
        },
        { name: "takeoff", length: Math.max(rising - throwing, MIN_PHASE) },
        { name: "release", length: throwing },
        { name: "grab", length: hang },
        { name: "letGo", length: dropping },
        { name: "land", length: { type: "range", range: ABSORB } },
      ],
      manner: params.manner,
    });

  // The stances: the plant, loaded and extended; the hang; the landing; the
  // recovery.
  const sole = (side: AutoMovieHumanSide): IAutoMovieVector3 =>
    at({ type: "link", link: `${side}Foot` }).position;
  const floor = (
    side: AutoMovieHumanSide,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanBase.IHold => ({
    effector: { type: "foot", side },
    target: { type: "surface", under: point },
  });
  const planted: readonly IAutoMovieMotionHumanBase.IHold[] = stride
    ? [floor(plant, sole(plant))]
    : [floor("left", sole("left")), floor("right", sole("right"))];
  const swing: readonly IAutoMovieMotionHumanBase.IHoldEffector[] = stride
    ? [{ type: "foot", side: other(plant) }]
    : [];
  const ring: readonly IAutoMovieMotionHumanBase.IHold[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold => ({
      effector: { type: "hand", side },
      target: site(bars.get(side)!),
      kind: "grip",
    }),
  );
  const hands: readonly IAutoMovieMotionHumanBase.IHoldEffector[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHoldEffector => ({
      type: "hand",
      side,
    }),
  );
  const feet: readonly IAutoMovieMotionHumanBase.IHold[] = (
    ["left", "right"] as const
  ).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold =>
      floor(
        side,
        AutoMovieEngineVector3.add(
          landed,
          AutoMovieEngineVector3.scale(
            across,
            (side === "left" ? 1 : -1) * FEET_APART * 0.5,
          ),
        ),
      ),
  );
  const base: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.hang(
    context,
    {
      phases,
      stances: [
        { at: "load", holds: planted, free: swing, prefer: stride ? driven(plant, false) : LOADED },
        { at: "takeoff", holds: planted, free: swing, prefer: stride ? driven(plant, true) : EXTENDED },
        { at: "grab", holds: ring, free: [{ type: "foot", side: "left" }, { type: "foot", side: "right" }], prefer: HANGING },
        { at: "letGo", holds: ring, prefer: HANGING },
        { at: "land", holds: feet, free: hands, prefer: LANDING },
        { at: "end", holds: feet, prefer: UPRIGHT },
      ],
    },
  );

  // The ball's centre above the opening at the release.
  const above: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: site("rimOpening"),
    axes: "world",
    transform: {
      position: { x: 0, y: LIFT, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const through: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: site("rimOpening"),
    axes: "world",
    transform: {
      position: { x: 0, y: -NET, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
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
            target: site(bars.get(side)!),
            grip: "hook",
            from: "takeoff",
            stages: [
              {
                type: "goal",
                goal: {
                  effector: { type: "held", prop: params.ball },
                  target: above,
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
        aim: { type: "target", target: through, seconds: throwing },
      }),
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
 * The other side.
 */
function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/*
 * A direction laid level and made unit.
 */
function level(direction: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize({ x: direction.x, y: 0, z: direction.z });
}

/*
 * A fixed world point as a frame target.
 */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/*
 * How far the apex clears the hang's height, metres, so the hands meet the
 * ring just after the top of the arc, as a dunker grabs it on the way down
 * (provisional, missing: the root's height at the ring contact against its
 * apex in measured dunks).
 */
const APEX: number = 0.04;

/*
 * The least seconds the rise before the release may last.
 */
const MIN_PHASE: number = 0.05;

/*
 * The ball's centre above the ring's opening at the release, metres: a size-7
 * ball's radius (0.12 m, FIBA Official Basketball Rules, Equipment 3.4.1) and
 * a ball's clearance of the metal (provisional).
 */
const LIFT: number = 0.25;

/*
 * How far below the opening the throw aims, metres: through the net's depth
 * (0.40 to 0.45 m, FIBA Basketball Equipment 2.4).
 */
const NET: number = 0.45;

/*
 * Seconds a dunker hangs from the ring when the scene states none, and the
 * least a slap of the ring holds it (provisional, missing: measured hang and
 * slap durations).
 */
const HANG: number = 0.4;
const SLAP: number = 0.1;

/*
 * How far toward the court the root hangs from the ring's front, and how much
 * farther the feet land, metres (provisional, missing: hang and landing places
 * in measured dunks).
 */
const HANG_OUT: number = 0.15;
const LAND_OUT: number = 0.2;

/*
 * The vertical speed of the let-go's push off the ring, as an apex above the
 * hang, metres (provisional).
 */
const PUSH_OFF: number = 0.02;

/*
 * How far the root sinks below its standing height at the landing's deepest
 * give, metres (provisional, missing: dunk landing kinematics; drop landings
 * flex the knees 60 to 80 degrees, Self and Paine 2001, Med Sci Sports Exerc
 * 33:1338).
 */
const CROUCH: number = 0.15;

/*
 * The landing feet's spacing across the court line, metres (provisional).
 */
const FEET_APART: number = 0.3;

/*
 * The postures the stances stay nearest: the loaded and extended jump-stop
 * plant, the stride's loaded plant and knee drive, the hang with the legs
 * relaxed, the landing's give and the upright recovery. Joints are clinical
 * degrees (flexion, abduction, twist).
 */
const LOADED: IAutoMovieMotionHumanBase.IHangStance["prefer"] = {
  pitch: 25,
  roll: 0,
  joints: {
    leftUpperLeg: [60, 0, 0],
    rightUpperLeg: [60, 0, 0],
    leftLowerLeg: [70, 0, 0],
    rightLowerLeg: [70, 0, 0],
  },
};
const EXTENDED: IAutoMovieMotionHumanBase.IHangStance["prefer"] = {
  pitch: 5,
  roll: 0,
  joints: {
    leftUpperLeg: [5, 0, 0],
    rightUpperLeg: [5, 0, 0],
    leftLowerLeg: [5, 0, 0],
    rightLowerLeg: [5, 0, 0],
  },
};
/*
 * A stride take-off's posture on its plant foot: loaded, the plant leg
 * flexed (hip 45, knee 50) as the swing leg comes through (hip 30, knee 70);
 * at the take-off, the plant leg extended (hip and knee 5) as it leaves the
 * floor and the swing knee driven up (hip 80, knee 90), the free leg's drive
 * of a one-foot running jump (Vint and Hinrichs 1996).
 */
function driven(
  plant: AutoMovieHumanSide,
  extended: boolean,
): IAutoMovieMotionHumanBase.IHangStance["prefer"] {
  const swing: AutoMovieHumanSide = other(plant);
  return {
    pitch: extended ? 5 : 15,
    roll: 0,
    joints: {
      [`${plant}UpperLeg`]: [extended ? 5 : 45, 0, 0],
      [`${plant}LowerLeg`]: [extended ? 5 : 50, 0, 0],
      [`${swing}UpperLeg`]: [extended ? 80 : 30, 0, 0],
      [`${swing}LowerLeg`]: [extended ? 90 : 70, 0, 0],
    },
  };
}
const HANGING: IAutoMovieMotionHumanBase.IHangStance["prefer"] = {
  pitch: 0,
  roll: 0,
  joints: {
    leftUpperLeg: [15, 0, 0],
    rightUpperLeg: [15, 0, 0],
    leftLowerLeg: [25, 0, 0],
    rightLowerLeg: [25, 0, 0],
  },
};
const LANDING: IAutoMovieMotionHumanBase.IHangStance["prefer"] = {
  pitch: 20,
  roll: 0,
  joints: {
    leftUpperLeg: [55, 0, 0],
    rightUpperLeg: [55, 0, 0],
    leftLowerLeg: [65, 0, 0],
    rightLowerLeg: [65, 0, 0],
  },
};
const UPRIGHT: IAutoMovieMotionHumanBase.IHangStance["prefer"] = {
  pitch: 0,
  roll: 0,
  joints: {},
};
