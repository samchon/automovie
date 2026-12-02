import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWallRun,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitWallTop } from "./admitWallTop";

/*
 * Using a wall's face as a brief foot support: a wall step plants one foot on
 * the face beside the other on the floor; a wall run plants it, pushes off it
 * to catch the wall's top edge with both hands, hangs, and walks both feet onto
 * the face, a cat hang.
 *
 * The stances are a hang base's (`AutoMovieMotionHumanBase.hang`): both feet
 * where they stand, the take-off foot stepped in `wallRun.stepIn` hip heights
 * from the face, the lead foot on the face `wallRun.first` hip heights up,
 * then for a run both hands on the top a shoulder's half width either side of
 * the climber's middle and both feet on the face `wallRun.hang` statures below
 * the top (at least `wallRun.second` hip heights up). Each foot on the face
 * bears within its friction cone of `wallRun.friction` while it carries the
 * body alone. The catch is flown (`AutoMovieMotionHumanFlight.arc`): the root
 * rides the projectile from the wall step's stance to the hang's under
 * standard gravity. A top beyond the hands' reach from the first wall step is
 * refused with the shortfall. Each support change takes about `wallRun.beat`
 * seconds and the opening stance about `wallRun.set`, each drawn for the
 * performer's skill and seed. Events: `set`, `approach`,
 * `wallStep`, and for a run `catch` and `catHang`.
 */
export const wallRunHumanWallRun: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWallRun.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "wallRun",
    // It cancels no other action and leaves no channel to overlays.
    interrupts: {},
    yields: [],
    plan: act,
  });

/*
 * A wall step's or run's act.
 * Parameter context: The wall, its face and top, and the lead foot.
 * Returns: The act.
 * For a wall without a fixed face, a missing or unreachable top, or a foot on
 * the face outside its friction cone.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWallRun.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanWallRun.IParams = context.params;
  const measure: IAutoMovieMotionHumanBody["measure"] = context.body.measure;
  function read(
    key: IAutoMovieMotionHumanDefault.Key,
  ): IAutoMovieMotionHumanDefault.INumbered {
    return AutoMovieMotionHumanDefaults.number(context, { key });
  }
  const beatRead = read("wallRun.beat");
  const setRead = read("wallRun.set");
  const beat: number = beatRead.value;
  const set: number = setRead.value;
  // Each support change's own time, drawn around the default's.
  function timed(
    name: string,
    duration: number,
  ): IAutoMovieMotionHumanPhasesRanged {
    return {
      type: "range",
      range: {
        key: `wallRun.${name}`,
        novice: duration,
        elite: duration,
        unit: "s",
        source: {
          type: "provisional",
          missing:
            "the trial-to-trial scatter of a running wall step's support changes",
        },
        axis: "timing",
        scatter: SCATTER,
        style: 0,
      },
    };
  }
  const soleRead = read("wallRun.sole");
  const frictionRead = read("wallRun.friction");
  const firstRead = read("wallRun.first");
  const stepInRead = read("wallRun.stepIn");
  const sole: number = soleRead.value;
  const friction: number = frictionRead.value;
  const first: number = firstRead.value * measure.hipHeight;
  const stepIn: number = stepInRead.value * measure.hipHeight;

  const wall: IWall = face(context, p.wall, p.face);
  const lead: AutoMovieHumanSide = p.foot ?? "right";
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const leftToe: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "link", link: "leftToes" } },
  )(0).position;
  const rightToe: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "link", link: "rightToes" } },
  )(0).position;
  function toe(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return side === "left" ? leftToe : rightToe;
  }
  // The point of the face in front of a foot at a height, a sole off it.
  function before(side: AutoMovieHumanSide, height: number): IAutoMovieVector3 {
    const along: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(toe(side), wall.center),
      wall.axis,
    );
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.addScaled(wall.center, wall.axis, along),
      { ...AutoMovieEngineVector3.scale(wall.normal, sole), y: height },
    );
  }
  function floor(side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "foot", side },
      target: { type: "surface", under: toe(side) },
    };
  }
  function onFace(
    side: AutoMovieHumanSide,
    height: number,
  ): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "foot", side },
      target: wall.at(before(side, height), wall.normal),
      friction,
    };
  }
  const takeOff: IAutoMovieMotionHumanBase.IHold = {
    effector: { type: "foot", side: trail },
    target: {
      type: "surface",
      under: AutoMovieEngineVector3.addScaled(
        before(trail, 0),
        wall.normal,
        stepIn,
      ),
    },
  };

  const run: boolean = p.kind === "run";
  const arrivals: readonly WallInstant[] = run
    ? ["set", "approach", "wallStep", "catch", "catHang"]
    : ["set", "approach", "wallStep"];
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "opening", length: timed("opening", set), event: false },
        ...arrivals.slice(0, -1).map(
          (
            arrival: WallInstant,
          ): IAutoMovieMotionHumanPhases.IPhase<WallInstant | "opening"> => ({
            name: arrival,
            length: timed(arrival, beat),
          }),
        ),
      ],
      names: { end: arrivals.at(-1)! },
    });
  function at(arrival: WallInstant): WallInstant | "end" {
    return arrival === arrivals.at(-1) ? "end" : arrival;
  }
  const stances: IAutoMovieMotionHumanBase.IHangStance<string>[] = [
    // Both feet where they stand, so the step in is a swing, not a slide.
    { time: at("set"), holds: [floor(lead), floor(trail)] },
    // The take-off foot steps in to the wall, where the wall step reaches.
    {
      time: at("approach"),
      holds: [floor(lead), takeOff],
      prefer: STEPPING,
    },
    {
      time: at("wallStep"),
      holds: [onFace(lead, wall.floor + first), takeOff],
      prefer: STEPPING,
    },
  ];
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [];
  const hung: IAutoMovieMotionHumanDefault.INumbered[] = [];
  if (p.kind === "run") {
    const top: IAutoMovieVector3 = edge(context, p.wall, p.top);
    admitWallTop(top.y, wall.floor, measure, first / measure.hipHeight, p.top);
    // Each hand takes the top on its own side, the climber's left read off
    // the feet as they enter, whichever way the face's axis runs: a hand sent
    // to the other side crosses the forearms.
    const leftward: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(leftToe, rightToe),
        wall.axis,
      ) >= 0
        ? 1
        : -1;
    function hand(side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold {
      return {
        effector: { type: "hand", side },
        target: wall.at(
          AutoMovieEngineVector3.addScaled(
            top,
            wall.axis,
            (side === "left" ? 1 : -1) * leftward * measure.shoulderHalfWidth,
          ),
          { x: 0, y: 1, z: 0 },
        ),
      };
    }
    // The feet walk onto the face as far below the top as the body hangs from
    // its hands.
    const secondRead = read("wallRun.second");
    const hangRead = read("wallRun.hang");
    hung.push(secondRead, hangRead);
    const hang: number = Math.max(
      wall.floor + secondRead.value * measure.hipHeight,
      top.y - hangRead.value * measure.stature,
    );
    stances.push(
      // The push off lets both feet go before the hands catch the top: the
      // catch is taken in flight.
      {
        time: at("catch"),
        holds: [hand("left"), hand("right")],
        free: [
          { type: "foot", side: "left" },
          { type: "foot", side: "right" },
        ],
        prefer: HANGING,
      },
      {
        time: at("catHang"),
        holds: [onFace(lead, hang), onFace(trail, hang), hand("left"), hand("right")],
        prefer: CAT,
      },
    );
    // The catch is flown: the root rides the projectile from the wall step's
    // stance to the hang's.
    parts.push(
      AutoMovieMotionHumanFlight.arc(context, {
        phases,
        start: "wallStep",
        end: "catch",
      }),
    );
  }
  return {
    phases,
    base: {
      ...AutoMovieMotionHumanBase.hang(context, { phases, stances }),
      ends: { kind: "standing" },
    },
    parts: [
      ...parts,
      AutoMovieMotionHumanAuthoring.part({
        defaults: [
          beatRead,
          setRead,
          soleRead,
          frictionRead,
          firstRead,
          stepInRead,
          ...hung,
        ].map(({ use }): IAutoMovieMotionHumanDefault.IUse => use),
      }),
    ],
  };
}

/*
 * A wall's fixed face: its foot on the floor, its outward normal and its run,
 * both horizontal, and the hold frame of a world point on it.
 */
interface IWall {
  /*
   * The wall's origin on the floor, world metres.
   */
  center: IAutoMovieVector3;

  /*
   * The floor's height the performer stands on, world metres.
   */
  floor: number;

  /*
   * The face's outward normal, horizontal.
   */
  normal: IAutoMovieVector3;

  /*
   * The face's run, horizontal.
   */
  axis: IAutoMovieVector3;

  /*
   * A hold at a world point whose outward normal is the given direction,
   * offset from the face's affordance.
   */
  at(point: IAutoMovieVector3, normal: IAutoMovieVector3): IAutoMovieMotionHumanBase.IHoldTarget;
}

/*
 * A wall's named face, read from its frame at the act's start.
 */
function face(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  id: string,
): IWall {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const affordance: IAutoMovieAffordance | undefined =
    reader.prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean => item.id === id,
    );
  if (
    reader.prop.motion !== undefined ||
    affordance?.width === undefined ||
    affordance.width <= 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "face",
      value: id,
      reason: `${subject} has no fixed face ${id} with a width`,
      fix: "stage the performer against a fixed wall within reach",
    });
  const world: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "root", entity: subject } },
  )(0);
  const site: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: subject,
    site: id,
  };
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: site },
  )(0);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return {
    center: { ...world.position, y: 0 },
    floor: context.entry.posture.root.y,
    normal: flat(AutoMovieEngineQuaternion.rotateVector(world.rotation, FORWARD)),
    axis: flat(AutoMovieEngineQuaternion.rotateVector(world.rotation, SIDE)),
    at: (
      point: IAutoMovieVector3,
      normal: IAutoMovieVector3,
    ): IAutoMovieMotionHumanBase.IHoldTarget => ({
      type: "offset",
      of: site,
      transform: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, frame.position),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, upTo(normal)),
      },
    }),
  };
}

/*
 * The middle of a wall's top front edge, world metres.
 */
function edge(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  id: string,
): IAutoMovieVector3 {
  if (
    context
      .prop(subject)
      .prop.affordances?.some(
        (item: IAutoMovieAffordance): boolean => item.id === id,
      ) !== true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "top",
      value: id,
      reason: `${subject} has no top ${id}`,
      fix: "stage the performer against a fixed wall within reach",
    });
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: subject, site: id },
  })(0).position;
}

/*
 * The rotation that turns +Y onto a unit direction.
 */
function upTo(normal: IAutoMovieVector3): IAutoMovieQuaternion {
  const axis: IAutoMovieVector3 = { x: normal.z, y: 0, z: -normal.x };
  const length: number = AutoMovieEngineVector3.length(axis);
  if (length === 0)
    return normal.y >= 0
      ? AutoMovieEngineQuaternion.identity()
      : AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.acos(Math.max(-1, Math.min(1, normal.y))) * 180) / Math.PI,
  );
}

/*
 * A direction laid flat on the floor, unit length.
 */
function flat(v: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize({ x: v.x, y: 0, z: v.z });
}

/*
 * The trial-to-trial scatter of a support change's time, novice and elite
 * (provisional, of the order of level walking's stride-time variability).
 */
const SCATTER: readonly [number, number] = [0.1, 0.05];

/*
 * A wall's outward normal and its run in its own frame.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const SIDE: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/*
 * Stepping in and onto the wall: the arms carried forward and out from the
 * hips, clear of the thigh the stepping leg raises and of each other
 * (provisional angles, degrees).
 */
const STEPPING: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    leftUpperArm: [30, 25, 0],
    rightUpperArm: [30, 25, 0],
    leftLowerArm: [40, 0, 0],
    rightLowerArm: [40, 0, 0],
  },
};

/*
 * Hanging from the top: the arms up and out over the head, the elbows a
 * little bent and clear of it, and the legs hanging (provisional angles,
 * degrees); the grips close the hands on the edge.
 */
const HANGING: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    leftUpperArm: [160, 30, 0],
    rightUpperArm: [160, 30, 0],
    leftLowerArm: [20, 0, 0],
    rightLowerArm: [20, 0, 0],
    leftUpperLeg: [15, 5, 0],
    rightUpperLeg: [15, 5, 0],
    leftLowerLeg: [20, 0, 0],
    rightLowerLeg: [20, 0, 0],
  },
};

/*
 * The cat hang: hanging from the top with both feet drawn up onto the face
 * (provisional angles, degrees).
 */
const CAT: IAutoMovieMotionHumanLieDown.IPose = {
  ...HANGING,
  joints: {
    ...HANGING.joints,
    leftUpperLeg: [70, 10, 0],
    rightUpperLeg: [70, 10, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
  },
};

/*
 * A wall run's instants.
 */
type WallInstant = "set" | "approach" | "wallStep" | "catch" | "catHang";
