import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRope,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { ropeHolds } from "./ropeHolds";
import { ropeLine } from "./ropeLine";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * Traverse a level rope hand over hand, hanging below it, or in a monkey
 * crawl with both feet hooked over it behind the hands.
 *
 * From standing under the rope both hands take it, the feet leave the floor
 * one at a time into the hang, and in a monkey crawl the feet swing up over
 * the rope one at a time. The hand on the side the body travels toward leads;
 * then the rear hand passes the front one by a step (the defaults key
 * `rope.step`, arm lengths) until the front hand reaches the end, the hooked
 * feet following `rope.hooked` hip heights behind the rear hand on separate
 * sections of the rope. A hand hangs over the rope in an overhand grip, its
 * palm on the rope's top, so the wrist keeps one attitude along it. A monkey
 * crawl turns a quarter away from the travel and lies back under the rope,
 * the head toward the travel and the hooked ankles behind (the commando or
 * monkey crawl of military obstacle trajectories). A free hang tucks the hips and
 * knees clear of the floor; a monkey crawl's hooked feet shape the body
 * instead. The body is the hang
 * base's (`AutoMovieMotionHumanBase.hang`): each move's new hold bears before
 * the old one lets go.
 *
 * Each move lasts `rope.beat`, which the performer's manner varies by
 * skill and seed. Events: `grip`, `leftOff`, `hang`, in a monkey crawl
 * `hookLeft` and `hookRight`, then `move<k>` per hand move.
 * Parameter context: The action's context, standing under the rope.
 * Parameter p: The traverse.
 * Returns: The crossing.
 * Refuses (reach, `along`) when the distance runs past the rope's end and
 * (reach, `line`) when the rope is beyond the standing reach.
 */
export function ropeTraverse(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams>,
  p: IAutoMovieMotionHumanRopeTraverseRope,
): IAutoMovieMotionHumanPrepared {
  const measure: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const stepped: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "rope.step" });
  const beat: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "rope.beat" });
  const hooked: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "rope.hooked" });
  const line: ropeLine.ILine = ropeLine.read(context, p.rope, p.line);
  const arm: number = measure.upperArm + measure.forearm;
  const step: number = stepped.value * arm;
  if (line.low.y - context.entry.posture.root.y > measure.shoulderHeight + arm)
    throw ropeLine.refusal(
      "line",
      p.line,
      "the rope is beyond the standing reach",
    );
  const here: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(context.entry.posture.root, line.low),
    line.axis,
  );
  const end: number = here + p.along;
  if (end < 0 || end > line.length)
    throw ropeLine.refusal(
      "along",
      p.along,
      "the traverse runs past the rope's end",
    );

  // A hand hanging below a level rope lies over it, its palm pressing on the
  // rope's top (an overhand hang); a hooked foot presses on it from above.
  const holds: ropeHolds.IOn = ropeHolds.on(context, p.rope, p.line);
  function onRope(s: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      line.low,
      AutoMovieEngineVector3.scale(
        line.axis,
        Math.max(0, Math.min(line.length, s)),
      ),
    );
  }
  function hand(
    side: AutoMovieHumanSide,
    s: number,
  ): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "hand", side },
      target: holds.at(onRope(s), UP),
    };
  }
  function hook(
    side: AutoMovieHumanSide,
    s: number,
  ): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "foot", side },
      target: holds.at(onRope(s), UP),
    };
  }
  function ground(side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "foot", side },
      target: {
        type: "surface",
        under: toes[side],
      },
    };
  }

  // The stances: take the rope, leave the floor, hook the feet, then hand
  // over hand until the front hand reaches the end.
  // The hand on the side the body travels toward leads: the one whose
  // shoulder lies further along the travel.
  const sign: number = p.along >= 0 ? 1 : -1;
  const monkey: boolean = p.style === "monkey";
  function shoulder(side: AutoMovieHumanSide): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "link", link: `${side}UpperArm` },
      })(0).position,
      line.axis,
    );
  }
  const leads: AutoMovieHumanSide =
    sign * (shoulder("left") - shoulder("right")) > 0 ? "left" : "right";
  // Where each foot stands at entry, read once.
  const toes: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "link", link: "leftToes" },
    })(0).position,
    right: AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "link", link: "rightToes" },
    })(0).position,
  };
  // Each hand's place along the rope, passed on from one step to the next.
  const start: Record<AutoMovieHumanSide, number> = {
    left: here + ((leads === "left" ? 1 : -1) * sign * step) / 2,
    right: here + ((leads === "right" ? 1 : -1) * sign * step) / 2,
  };
  function rear(place: Record<AutoMovieHumanSide, number>): number {
    return sign > 0
      ? Math.min(place.left, place.right)
      : Math.max(place.left, place.right);
  }
  function front(place: Record<AutoMovieHumanSide, number>): number {
    return sign > 0
      ? Math.max(place.left, place.right)
      : Math.min(place.left, place.right);
  }
  function hands(
    place: Record<AutoMovieHumanSide, number>,
  ): IAutoMovieMotionHumanBase.IHold[] {
    return [hand("right", place.right), hand("left", place.left)];
  }
  function feet(
    place: Record<AutoMovieHumanSide, number>,
  ): IAutoMovieMotionHumanBase.IHold[] {
    if (!monkey) return [];
    // Each foot needs its own section of rope. A shared contact point forces
    // the toes together and lets the fit fold the hips up over the rope.
    const half: number = Math.min(measure.footLength, line.length) / 2;
    const s: number = rear(place) - sign * hooked.value * measure.hipHeight;
    const center: number = Math.max(half, Math.min(line.length - half, s));
    return [
      hook("left", center - sign * half),
      hook("right", center + sign * half),
    ];
  }
  const stances: IAutoMovieMotionHumanBase.IHangStance<string>[] = [
    {
      time: "grip",
      holds: [ground("left"), ground("right"), ...hands(start)],
    },
    { time: "leftOff", holds: [ground("right"), ...hands(start)] },
    { time: "hang", holds: hands(start), prefer: TUCK },
  ];
  // A monkey crawl lies under the rope along it, the head toward the travel:
  // a quarter turn away from the travel, then the back to the floor.
  const along: Pick<
    IAutoMovieMotionHumanBase.IHangStance<string>,
    "prefer" | "turn"
  > = {
    prefer: MONKEY,
    turn: leads === "left" ? -90 : 90,
  };
  // The body first turns under the rope on the hands alone, still hanging,
  // then swings each foot up over it.
  if (monkey)
    stances.push(
      { time: "turn", holds: hands(start), prefer: TUCK, turn: along.turn! },
      { time: "hookLeft", holds: [...hands(start), feet(start)[0]!], ...along },
      { time: "hookRight", holds: [...hands(start), ...feet(start)], ...along },
    );
  // Hand over hand: the rear hand passes the front one by a step, until the
  // front hand reaches the end. In a monkey crawl the hooked feet follow the
  // new rear hand after it has moved, one foot after the other, so two hands
  // and a foot or both feet and a hand always bear.
  let place: Record<AutoMovieHumanSide, number> = start;
  while (sign * (end - front(place)) > 1e-6) {
    const passing: AutoMovieHumanSide =
      sign * (place.right - place.left) < 0 ? "right" : "left";
    const to: number = front(place) + sign * step;
    const trailing: IAutoMovieMotionHumanBase.IHold[] = feet(place);
    place = {
      ...place,
      [passing]: sign > 0 ? Math.min(end, to) : Math.max(end, to),
    };
    stances.push({
      time: `move${stances.length}`,
      holds: [...hands(place), ...trailing],
      ...(monkey ? along : { prefer: TUCK }),
    });
    if (monkey)
      stances.push({
        time: `hook${stances.length}`,
        holds: [...hands(place), ...feet(place)],
        ...along,
      });
  }

  // Each stance is reached one beat after the one before; the last at the end.
  const clock: ropeHolds.IClock = ropeHolds.clock(
    context,
    ropeHolds.oneFootAtATime(
      stances.map(
        (
          stance: IAutoMovieMotionHumanBase.IHangStance<string>,
        ): ropeHolds.IStep => ({
          stance,
          duration: beat.value,
        }),
      ),
    ),
    p.manner,
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    yields: [],
    phases: clock.phases,
    base: AutoMovieMotionHumanBase.hang(context, clock),
    parts: [
      prepareHumanPart({
        defaults: [stepped.use, beat.use, hooked.use],
      }),
    ],
  });
}

/*
 * Straight up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The hanging tuck of a traverse: the hips and knees drawn up clear of what
 * the body stood on, the arms up on the line with the elbows bent, degrees.
 * Provisional: missing a measured hanging traverse posture.
 */
const TUCK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [70, 5, 0],
    rightUpperLeg: [70, 5, 0],
    leftLowerLeg: [100, 0, 0],
    rightLowerLeg: [100, 0, 0],
    leftUpperArm: [160, 20, 0],
    rightUpperArm: [160, 20, 0],
    leftLowerArm: [30, 0, 0],
    rightLowerArm: [30, 0, 0],
  },
};

/*
 * A monkey crawl's posture under the rope: lying back along it, the hips and
 * knees bent so the hooked ankles reach it behind, the arms up to the hands,
 * degrees. Provisional angles: missing a measured monkey-crawl posture.
 */
const MONKEY: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -90,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [80, 0, 0],
    rightUpperLeg: [80, 0, 0],
    leftLowerLeg: [60, 0, 0],
    rightLowerLeg: [60, 0, 0],
    leftUpperArm: [170, 10, 0],
    rightUpperArm: [170, 10, 0],
    leftLowerArm: [20, 0, 0],
    rightLowerArm: [20, 0, 0],
  },
};
