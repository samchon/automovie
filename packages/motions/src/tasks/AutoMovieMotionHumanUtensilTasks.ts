import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../authoring";

/** Action templates for utensils, cleaning implements and workshop tools. */
export namespace AutoMovieMotionHumanUtensilTasks {
  /**
   * Open and close scissors already held with the blades closed.
   *
   * Stage the thumb on the ring that rides the opening hinge. The blades
   * reach the declared opening at `opened`, begin closing at `closing` and
   * meet at `snipped`. The wrist stays in its entry pose. Stage the material
   * between the blades before entry. The act leaves both the grip and the
   * closed state ready for another snip.
   *
   * @param context The scissors, holding hand, moving ring and phase lengths.
   * @returns The prepared motion, decisive at `snipped`.
   * @throws {AutoMovieMotionHumanRefusal} If the scissors are unheld, the
   *   ring does not ride a joint with travel, or the timing or digit fit fails.
   * @mechanics delegated
   */
  export function snip(
    context: IAutoMovieMotionHumanActionContext<ISnip>,
  ): IAutoMovieMotionHumanPrepared {
    const { scissors, side, thumbRing, openSeconds, dwellSeconds, closeSeconds }: ISnip =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "opening" | "opened" | "closing" | "snipped" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "opening", length: openSeconds, fixed: true, event: false },
          { name: "opened", length: dwellSeconds, fixed: true },
          { name: "closing", length: closeSeconds, fixed: true },
          { name: "snipped", length: 0, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: scissors,
          sides: [side],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanHand.driveHeld(context, {
          phases,
          prop: scissors,
          side,
          by: { digit: "thumb", site: thumbRing },
          start: "start",
          time: "opened",
          holdEnd: "closing",
          end: "snipped",
        }),
      ],
      decisive: "snipped",
      family: "snip",
      interrupts: repeatGrip("snip"),
    });
  }

  /**
   * Pinch and reopen a pair of hinged chopsticks in the entry grip.
   *
   * The site under the index pad rides the moving upper stick. Its declared
   * hinge travel brings the tips together at `pinched`. They stay together
   * until `opening` and return to their opening at entry by `end`. The lower
   * stick stays in the grip. Stage the tips around the object before entry.
   *
   * @param context The held pair, finger site and phase lengths.
   * @returns The prepared pinch, decisive at `pinched`.
   * @throws {AutoMovieMotionHumanRefusal} If the pair is unheld, the site
   *   does not ride a joint with travel, or the timing or digit fit fails.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6938489/
   * @mechanics delegated
   */
  export function pinchChopsticks(
    context: IAutoMovieMotionHumanActionContext<IPinchChopsticks>,
  ): IAutoMovieMotionHumanPrepared {
    const { chopsticks, side, indexSite, pinchSeconds, dwellSeconds, openSeconds }: IPinchChopsticks =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "closing" | "pinched" | "opening" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "closing", length: pinchSeconds, fixed: true, event: false },
          { name: "pinched", length: dwellSeconds, fixed: true },
          { name: "opening", length: openSeconds, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: chopsticks,
          sides: [side],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanHand.driveHeld(context, {
          phases,
          prop: chopsticks,
          side,
          by: { digit: "index", site: indexSite },
          start: "start",
          time: "pinched",
          holdEnd: "opening",
          end: "end",
        }),
      ],
      decisive: "pinched",
      family: "pinchChopsticks",
      interrupts: repeatGrip("pinchChopsticks"),
    });
  }

  /**
   * Cut with an entered knife grip while the other hand steadies a fork.
   *
   * Stage the fork tines in the food and the blade site at the path's first
   * point. The fork stays in its entry pose. The knife keeps its entry
   * attitude relative to the course and traces the authored blade path from
   * `cutStart` to `cutEnd`. Give the path in metres in the course frame.
   * The scene supplies the food and any separation at `cutEnd`.
   *
   * @param context The held utensils, blade site, course and stroke seconds.
   * @returns The prepared stroke, decisive at `cutEnd`.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, an invalid
   *   course or duration, a missing blade site or an unreachable blade key.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC3932548/
   * @mechanics delegated
   */
  export function cutWithKnifeAndFork(
    context: IAutoMovieMotionHumanActionContext<ICutWithKnifeAndFork>,
  ): IAutoMovieMotionHumanPrepared {
    const { knife, knifeSide, blade, fork, forkSide, course, path, seconds }: ICutWithKnifeAndFork =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "cutStart" | "cutEnd" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "cutStart", length: seconds, fixed: true },
          { name: "cutEnd", length: 0, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: fork,
          sides: [forkSide],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: knife,
          sides: [knifeSide],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "cutStart",
          end: "cutEnd",
          frame: course,
          effector: { type: "held", prop: knife, site: blade },
          path,
        }),
      ],
      decisive: "cutEnd",
      family: "cutWithKnifeAndFork",
      interrupts: repeatGrip("cutWithKnifeAndFork"),
    });
  }

  /**
   * Sweep a held broom through one working stroke and recovery.
   *
   * Enter with both hands at the shaft sites. Give the broom poses with the
   * bristles at the floor from entry to `swept`, then at the desired return
   * pose at `recovered`. The hands follow one rigid course on the entered
   * supports. Author bristle clearance, direction and stroke length in the
   * poses.
   *
   * @param context The shaft grips, fixed frame, poses and phase lengths.
   * @returns The prepared broom stroke, decisive at `swept`.
   * @throws {AutoMovieMotionHumanRefusal} For invalid timing or course,
   *   missing grip sites or custody, or an unreachable grip key.
   * @see https://obis.osha.gov/SLTC/etools/hospital/hazards/ergo/ergo.html
   * @mechanics delegated
   */
  export function sweep(
    context: IAutoMovieMotionHumanActionContext<ITwoHandFloorStroke>,
  ): IAutoMovieMotionHumanPrepared {
    return floorStroke(context, "sweep", "swept", [
      { side: "left", site: context.params.leftGrip },
      { side: "right", site: context.params.rightGrip },
    ]);
  }

  /**
   * Push and pull a mop while both hands keep their entry shaft grips.
   *
   * Place the pad on the floor at the three authored poses. The mop reaches
   * the far pose at `pushed` and the return pose at `recovered`. Its fixed
   * frame and the two times determine the course. Stage the poses around the
   * entered stance.
   *
   * @param context The shaft grips, fixed frame, poses and phase lengths.
   * @returns The prepared push and pull, decisive at `pushed`.
   * @throws {AutoMovieMotionHumanRefusal} For invalid timing or course,
   *   missing grip sites or custody, or an unreachable grip key.
   * @see https://obis.osha.gov/SLTC/etools/hospital/hazards/ergo/ergo.html
   * @mechanics delegated
   */
  export function mop(
    context: IAutoMovieMotionHumanActionContext<ITwoHandFloorStroke>,
  ): IAutoMovieMotionHumanPrepared {
    return floorStroke(context, "mop", "pushed", [
      { side: "left", site: context.params.leftGrip },
      { side: "right", site: context.params.rightGrip },
    ]);
  }

  /**
   * Push and draw back a rigid vacuum head with its handle already held.
   *
   * Give the head's forward limit at `forward` and its return pose at
   * `recovered`. Stage the head on the floor throughout. The hand follows
   * one rigid course on the entry supports. The scene supplies suction and
   * any independent movement of a hose or canister.
   *
   * @param context The handle grip, fixed frame, poses and phase lengths.
   * @returns The prepared vacuum pass, decisive at `forward`.
   * @throws {AutoMovieMotionHumanRefusal} For invalid timing or course,
   *   a missing grip site or custody, or an unreachable grip key.
   * @see https://obis.osha.gov/SLTC/etools/hospital/hazards/ergo/ergo.html
   * @mechanics delegated
   */
  export function vacuum(
    context: IAutoMovieMotionHumanActionContext<IVacuum>,
  ): IAutoMovieMotionHumanPrepared {
    return floorStroke(context, "vacuum", "forward", [
      { side: context.params.side, site: context.params.grip },
    ]);
  }

  /**
   * Turn a separate jar lid and lift it off while holding the jar body still.
   *
   * Enter holding the lid and jar in opposite hands. Give the final engaged
   * pose at `loosened` and the clear pose at `opened`, in the fixed course
   * frame. The caller stages the poses for the closure's thread and seal.
   * Both grips remain after the lift.
   *
   * @param context The lid and jar grips, fixed course and phase lengths.
   * @returns The prepared turn and lift, decisive at `opened`.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, invalid
   *   timing or frame, or an unreachable lid key.
   * @see https://pubmed.ncbi.nlm.nih.gov/28027044/
   * @mechanics delegated
   */
  export function openJar(
    context: IAutoMovieMotionHumanActionContext<IOpenJar>,
  ): IAutoMovieMotionHumanPrepared {
    return openClosure(
      context,
      context.params.jar,
      context.params.lid,
      "openJar",
    );
  }

  /**
   * Turn a separate screw cap and lift it off a bottle held in the other hand.
   *
   * Enter holding the cap at the bottle neck. Give the final engaged pose at
   * `loosened` and the clear pose at `opened`, in the fixed course frame.
   * The caller stages thread travel and any tamper seal outcome.
   *
   * @param context The cap and bottle grips, fixed course and phase lengths.
   * @returns The prepared turn and lift, decisive at `opened`.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, invalid
   *   timing or frame, or an unreachable cap key.
   * @see https://pubmed.ncbi.nlm.nih.gov/21452681/
   * @mechanics delegated
   */
  export function openBottle(
    context: IAutoMovieMotionHumanActionContext<IOpenBottle>,
  ): IAutoMovieMotionHumanPrepared {
    return openClosure(
      context,
      context.params.bottle,
      context.params.cap,
      "openBottle",
    );
  }

  /**
   * Turn a held wrench once from its engaged entry pose.
   *
   * Stage its jaws on the fastener at entry. Give ordered wrench poses in a
   * fixed frame on the fastener axis, keeping the socket on-axis at each key.
   * `turned` names the final pose and the grip remains closed. The scene
   * supplies any corresponding fastener turn.
   *
   * @param context The entered grip, frame, via pose and throw.
   * @returns The prepared wrench throw, decisive at `turned`.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, invalid
   *   timing or frame, or an unreachable wrench key.
   * @see https://www.ccohs.ca/oshanswers/safety_haz/hand_tools/wrenches.html
   * @mechanics delegated
   */
  export function wrenchTurn(
    context: IAutoMovieMotionHumanActionContext<IWrenchTurn>,
  ): IAutoMovieMotionHumanPrepared {
    const { wrench, side, frame, via, turned, firstSeconds, finishSeconds }: IWrenchTurn =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "turning" | "via" | "turned" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "turning", length: firstSeconds, fixed: true, event: false },
          { name: "via", length: finishSeconds, fixed: true, event: false },
          { name: "turned", length: 0, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.move(context, {
          phases,
          prop: wrench,
          lead: side,
          frame,
          path: [
            { time: "via", pose: via },
            { time: "turned", pose: turned },
          ],
        }),
      ],
      decisive: "turned",
      family: "wrenchTurn",
    });
  }

  /**
   * Press a drill trigger, feed the bit, withdraw it and release the trigger.
   *
   * Enter with the drill aligned and the bit at `ready`. The index reaches
   * full trigger travel at `feed`. The held bit reaches `depth` at `fed`
   * and returns to `ready` at `withdrawn`, when trigger release begins.
   * Author both points on the bit axis in the work frame. The scene supplies
   * spindle rotation and the response of the workpiece.
   *
   * @param context The held drill, trigger and bit sites, course and times.
   * @returns The prepared drill cycle, decisive at `fed`.
   * @throws {AutoMovieMotionHumanRefusal} For absent custody, a missing
   *   bit or driven trigger site, invalid timing, or an infeasible fit.
   * @see https://www.bosch-professional.com/binary/manualsmedia/o479476v21_160992A9WR_202408.pdf#page=12
   * @mechanics delegated
   */
  export function drill(
    context: IAutoMovieMotionHumanActionContext<IDrill>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      drill: tool, side, trigger, bit, work, ready, depth, squeezeSeconds,
      feedSeconds, withdrawSeconds, releaseSeconds,
    }: IDrill = context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "squeeze" | "feed" | "fed" | "withdrawn" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "squeeze", length: squeezeSeconds, fixed: true, event: false },
          { name: "feed", length: feedSeconds, fixed: true },
          { name: "fed", length: withdrawSeconds, fixed: true },
          { name: "withdrawn", length: releaseSeconds, fixed: true },
        ],
      });
    const ratio: (seconds: number) => number = phases.linear(
      "feed",
      "withdrawn",
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: tool,
          sides: [side],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanHand.driveHeld(context, {
          phases,
          prop: tool,
          side,
          by: { digit: "index", site: trigger },
          start: "start",
          time: "feed",
          holdEnd: "withdrawn",
          end: "end",
        }),
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "feed",
          end: "withdrawn",
          frame: work,
          effector: { type: "held", prop: tool, site: bit },
          path: { type: "polyline", points: [ready, depth, ready] },
          ratios: [0, ratio(phases.time("fed")), 1],
        }),
      ],
      decisive: "fed",
      family: "drill",
      interrupts: repeatGrip("drill"),
    });
  }

  /** A scissor cycle starting from the closed position. */
  export interface ISnip {
    /** The scissors held at entry. */
    scissors: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The thumb ring riding the opening hinge, `thumbRing` on stock scissors. */
    thumbRing: string;
    /** Positive opening time in seconds. */
    openSeconds: number;
    /** Seconds at full opening, zero or greater. */
    dwellSeconds: number;
    /** Positive closing time in seconds. */
    closeSeconds: number;
  }

  /** A pinch-and-return cycle for an articulated pair. */
  export interface IPinchChopsticks {
    /** The held prop with both sticks and an opening entry state. */
    chopsticks: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** A pad contact riding the upper stick's hinge, authored on the prop. */
    indexSite: string;
    /** Positive closing time in seconds. */
    pinchSeconds: number;
    /** Seconds at full closure, zero or greater. */
    dwellSeconds: number;
    /** Positive reopening time in seconds. */
    openSeconds: number;
  }

  /** A cut on an authored path with a stationary fork. */
  export interface ICutWithKnifeAndFork {
    /** The held knife. */
    knife: string;
    /** The knife hand. */
    knifeSide: AutoMovieHumanSide;
    /** The material blade site that traces the path. */
    blade: string;
    /** The held fork, positioned on the food. */
    fork: string;
    /** The other hand, holding the fork. */
    forkSide: AutoMovieHumanSide;
    /** The path's frame, independent of the knife. */
    course: IAutoMovieMotionFrameTarget;
    /** Blade waypoints in the course frame, metres. */
    path: IAutoMovieMotionHumanTracePolyline;
    /** Positive stroke duration in seconds. */
    seconds: number;
  }

  /** Three rigid poses for an entered cleaning implement. */
  export interface IFloorStroke {
    /** The held tool. */
    tool: string;
    /** Fixed world frame for the tool's poses. */
    frame: IAutoMovieMotionFrameTargetWorld;
    /** The tool's displayed pose at entry, relative to `frame`. */
    ready: IAutoMovieRigidTransform;
    /** Pose at the working stroke's far end. */
    far: IAutoMovieRigidTransform;
    /** Pose at the end of recovery. */
    recovered: IAutoMovieRigidTransform;
    /** Positive working stroke duration in seconds. */
    strokeSeconds: number;
    /** Positive recovery duration in seconds. */
    recoverSeconds: number;
  }

  /** A cleaning stroke with two shaft grips. */
  export interface ITwoHandFloorStroke extends IFloorStroke {
    /** The site held by the left hand at entry. */
    leftGrip: string;
    /** The site held by the right hand at entry. */
    rightGrip: string;
  }

  /** A cleaning stroke with one vacuum handle grip. */
  export interface IVacuum extends IFloorStroke {
    /** The hand holding the vacuum handle. */
    side: AutoMovieHumanSide;
    /** The handle site held at entry. */
    grip: string;
  }

  /** Authored motion of an entered cap or lid relative to a fixed frame. */
  export interface IClosureCourse {
    /** The side holding the cap or lid. */
    side: AutoMovieHumanSide;
    /** The other side, at the body of the container. */
    steady: AutoMovieHumanSide;
    /** The fixed frame in which the two poses are authored. */
    frame: IAutoMovieMotionFrameTarget;
    /** The pose after turning, at the end of thread travel. */
    loosened: IAutoMovieRigidTransform;
    /** The pose after lifting clear of the container. */
    lifted: IAutoMovieRigidTransform;
    /** Positive turn time in seconds. */
    turnSeconds: number;
    /** Positive lift time in seconds. */
    liftSeconds: number;
  }

  /** A jar and lid held as separate props. */
  export interface IOpenJar extends IClosureCourse {
    /** The jar body held by `steady`. */
    jar: string;
    /** The separate lid held by `side`. */
    lid: string;
  }

  /** A bottle and screw cap held as separate props. */
  export interface IOpenBottle extends IClosureCourse {
    /** The bottle body held by `steady`. */
    bottle: string;
    /** The separate cap held by `side`. */
    cap: string;
  }

  /** A held wrench's two-key throw from its entry pose. */
  export interface IWrenchTurn {
    /** The held wrench. */
    wrench: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** A fixed frame on the fastener axis. */
    frame: IAutoMovieMotionFrameTarget;
    /** Intermediate wrench pose in the fastener frame. */
    via: IAutoMovieRigidTransform;
    /** Final wrench pose in the fastener frame. */
    turned: IAutoMovieRigidTransform;
    /** Positive seconds from entry to the via pose. */
    firstSeconds: number;
    /** Positive seconds from the via pose to the final pose. */
    finishSeconds: number;
  }

  /** One timed drill trigger and feed cycle. */
  export interface IDrill {
    /** The held drill. */
    drill: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** Index pad site that rides the trigger slider. */
    trigger: string;
    /** Material bit site on the drill's axis. */
    bit: string;
    /** Frame independent of the drill, with the bit axis staged at entry. */
    work: IAutoMovieMotionFrameTarget;
    /** Entry and withdrawal point in the work frame, metres. */
    ready: IAutoMovieVector3;
    /** End of feed in the work frame, metres. */
    depth: IAutoMovieVector3;
    /** Positive seconds to press the trigger. */
    squeezeSeconds: number;
    /** Positive seconds to feed the bit. */
    feedSeconds: number;
    /** Positive seconds to withdraw the bit. */
    withdrawSeconds: number;
    /** Positive seconds to release the trigger. */
    releaseSeconds: number;
  }
}

/** Carry the entered grip across a repeat cut at the end. */
function repeatGrip(family: string): IAutoMovieMotionHumanPreparedCuts {
  return AutoMovieMotionHumanCut.table({
    rows: [{ target: family, window: { start: 1, end: 1 }, keep: ["grip"] }],
  });
}

/** Share the fixed world course across the entered shaft or handle grips. */
function floorStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFloorStroke>,
  family: "sweep" | "mop" | "vacuum",
  turn: "swept" | "pushed" | "forward",
  holders: readonly IAutoMovieMotionHumanCustody.IHolder<"start" | "stroke" | typeof turn | "recovered" | "end">[],
): IAutoMovieMotionHumanPrepared {
  const { tool, frame, ready, far, recovered, strokeSeconds, recoverSeconds } =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "stroke" | typeof turn | "recovered" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "stroke", length: strokeSeconds, fixed: true },
        { name: turn, length: recoverSeconds, fixed: true },
        { name: "recovered", length: 0, fixed: true },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanCustody.share(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          prop: tool,
          frame,
          holders,
          recourse: [],
          path: [
            { time: "start", pose: ready },
            { time: turn, pose: far },
            { time: "recovered", pose: recovered },
          ],
        },
      ),
    ],
    decisive: turn,
    family,
    interrupts: repeatGrip(family),
  });
}

/** Keep the container still while the opposite hand turns and lifts its closure. */
function openClosure(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IClosureCourse>,
  vessel: string,
  closure: string,
  family: "openJar" | "openBottle",
): IAutoMovieMotionHumanPrepared {
  const { frame, side, steady, loosened, lifted, turnSeconds, liftSeconds } =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "turn" | "loosened" | "opened" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "turn", length: turnSeconds, fixed: true, event: false },
        { name: "loosened", length: liftSeconds, fixed: true },
        { name: "opened", length: 0, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: vessel,
        sides: [steady],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanCustody.move(context, {
        phases,
        prop: closure,
        lead: side,
        frame,
        path: [
          { time: "loosened", pose: loosened },
          { time: "opened", pose: lifted },
        ],
      }),
    ],
    decisive: "opened",
    family,
  });
}
