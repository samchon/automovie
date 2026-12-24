import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieCompilerNode,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPutDownSocket,
  IAutoMovieMotionHumanPutDownWorld,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { contactPlay } from "../../../internal/play/contactPlay";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanTrace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../../interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanGait } from "../../locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanEveryday } from "../tasks/AutoMovieMotionHumanEveryday";

/** Work performed with held utensils or at a fixture. */
export namespace AutoMovieMotionHumanUtensilTasks {
  /** Mate the wrench to the fastener, drive its joint and withdraw. */
  export function turnFastener(p: IFastenerTurn): IAutoMovieMotionHumanPlay {
    return action("turnFastener", "turned", stroke(p), [
      AutoMovieMotionHumanGrip.driveTool({
        target: p.fastener,
        tool: { prop: p.wrench.entity, site: p.wrench.site },
        side: p.side,
        angle: p.angle,
        clearance: p.clearance,
        time: "engaged",
        holdEnd: "turned",
        end: "returned",
      }),
    ]);
  }

  /** Drive the jack handle around its own hinge before letting go. */
  export function crankJack(p: IJackCrank): IAutoMovieMotionHumanPlay {
    return action("crankJack", "turned", stroke(p), [
      AutoMovieMotionHumanGrip.drive({
        target: p.handle,
        effector: { type: "hand", side: p.side, surface: "grip" },
        mechanism: { type: "swing", angle: p.angle, toward: "hinge" },
        time: "engaged",
        holdEnd: "turned",
        release: "turned",
        end: "returned",
      }),
    ]);
  }

  /** Withdraw along the hub's outward axis and return both grips to the mount. */
  export function reseatWheel(p: IWheelReseat): IAutoMovieMotionHumanPlay {
    const away: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: p.hub,
      axes: "of",
      y: { metres: p.clearance },
    };
    return action(
      "reseatWheel",
      "mounted",
      {
        phases: [
          { name: "brace", length: p.braceSeconds, fixed: true, event: false },
          { name: "supported", length: p.extractSeconds, fixed: true },
          { name: "removed", length: p.holdSeconds, fixed: true },
          {
            name: "install",
            length: p.installSeconds,
            fixed: true,
            event: false,
          },
          { name: "mounted", length: p.releaseSeconds, fixed: true },
        ],
        names: { end: "handsClear" },
      },
      [
        AutoMovieMotionHumanCustody.place({
          prop: p.wheel.entity,
          side: p.lead,
          via: p.wheel.site,
          target: { type: "mount", entity: p.hub.entity, site: p.hub.site },
          setback: p.clearance,
          freedom: { type: "fixed" },
          support: {
            side: p.lead === "left" ? "right" : "left",
            site: p.support,
            freedom: { type: "fixed" },
            start: "supported",
            end: "mounted",
          },
          stages: [
            {
              type: "goal",
              start: "removed",
              end: "install",
              goal: {
                effector: {
                  type: "held",
                  prop: p.wheel.entity,
                  site: p.wheel.site,
                },
                target: away,
                align: "frame",
                freedom: { type: "fixed" },
              },
            },
          ],
          start: "supported",
          time: "mounted",
          end: "handsClear",
        }),
      ],
    );
  }

  /**
   * Append the change of a wheel in order: every fastener loosened on the ground, the jack
   * up, the nuts off, the wheel out and in again, the nuts on, the jack down and every
   * fastener tightened. Each trip starts with its own rise from kneeling.
   */
  export function serviceWheel(
    chain: AutoMovieMotionHumanChainCore,
    p: IWheelService,
  ): AutoMovieMotionHumanChainCore {
    const { wrench, hand, wheel, stations } = p;
    const take: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanHandling.pickUp(
      {
        prop: wrench.site.entity,
        handle: wrench.grip,
        hand,
        lift: wrench.lift,
        gripClosed: wrench.gripClosed,
      },
    );
    const rest: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanHandling.putDown(
      {
        ...wrench.rest,
        type: "world",
        prop: wrench.site.entity,
        hand,
      },
    );
    function append(
      track: AutoMovieMotionHumanChainCore, id: string, play: IAutoMovieMotionHumanPlay,
    ): AutoMovieMotionHumanChainCore {
      return track.play({ ...play, id: p.id + "." + id, location: p.location });
    }
    function visit(
      track: AutoMovieMotionHumanChainCore,
      id: string,
      station: IStation,
      kneel: Kneel,
    ): AutoMovieMotionHumanChainCore {
      const up = append(
        track,
        id + ".rise",
        AutoMovieMotionHumanFloor.getUp(station.rise),
      );
      const there = append(
        up,
        id + ".walk",
        AutoMovieMotionHumanGait.walk(station.walk),
      );
      return append(
        there,
        id + ".kneel",
        AutoMovieMotionHumanEveryday.kneel({ ...kneel, rise: false }),
      );
    }
    function jack(
      track: AutoMovieMotionHumanChainCore,
      id: string,
      turn: IWheelStroke,
    ): AutoMovieMotionHumanChainCore {
      const atJack = stations
        ? visit(track, id + ".jack", stations.jack, stations.jack.kneel)
        : track;
      const cranked = append(
        atJack,
        id,
        crankJack({ ...turn, handle: p.jack, side: hand }),
      );
      return stations
        ? visit(cranked, id + ".wheel", stations.wheel, p.kneel)
        : cranked;
    }
    const seated = append(
      chain,
      "kneel",
      AutoMovieMotionHumanEveryday.kneel({ ...p.kneel, rise: false }),
    );
    // One after another in the author's order, such as a star over five of them.
    function turnAll(
      track: AutoMovieMotionHumanChainCore,
      id: string,
      turn: IWheelStroke & { clearance: number },
    ): AutoMovieMotionHumanChainCore {
      return p.fasteners.reduce(
        (before, fastener, i) =>
          append(
            before,
            p.fasteners.length === 1 ? id : `${id}${i + 1}`,
            turnFastener({
              ...turn,
              wrench: wrench.site,
              fastener,
              side: hand,
            }),
          ),
        track,
      );
    }
    const nuts: readonly IWheelNut[] = p.nuts ?? [];
    const loosened = turnAll(append(seated, "take", take), "loosen", p.loosen);
    const raised = jack(append(loosened, "rest", rest), "raise", p.raise);
    const bared = nuts.reduce(
      (track, { prop, grip, tray }, i) =>
        append(
          append(
            track,
            `nut${i + 1}`,
            AutoMovieMotionHumanHandling.takeFromCarrier({
              prop,
              handle: grip,
              hand,
              lift: 0,
            }),
          ),
          `nut${i + 1}Off`,
          AutoMovieMotionHumanHandling.putDown({
            ...tray,
            type: "world",
            prop,
            hand,
          }),
        ),
      raised,
    );
    const held = append(
      bared,
      "wheel",
      AutoMovieMotionHumanHandling.takeFromCarrier({
        prop: wheel.wheel.entity,
        handle: wheel.grip,
        hand: wheel.lead,
        lift: 0,
      }),
    );
    const closed = nuts.reduce(
      (track, { prop, grip, stud }, i) =>
        append(
          append(
            track,
            `nut${i + 1}Back`,
            AutoMovieMotionHumanHandling.pickUp({
              prop,
              handle: grip,
              hand,
              lift: stud.lift,
            }),
          ),
          `nut${i + 1}On`,
          AutoMovieMotionHumanHandling.putDown({
            ...stud.seat,
            type: "socket",
            prop,
            hand,
          }),
        ),
      append(held, "reseat", reseatWheel(wheel)),
    );
    const lowered = jack(closed, "lower", p.lower);
    const tightened = turnAll(
      append(lowered, "retake", take),
      "tighten",
      p.tighten,
    );
    return append(tightened, "store", rest);
  }

  /** One authored reach, rotation and return for the tool or crank. */
  export interface IWheelStroke {
    /** Signed degrees about the mechanism's positive hinge axis. */
    angle: number;
    /**
     * Seconds to reach it, positive.
     *
     * @exclusiveMinimum 0
     */
    approachSeconds: number;
    /**
     * Seconds of the turn, positive.
     *
     * @exclusiveMinimum 0
     */
    strokeSeconds: number;
    /**
     * Seconds to open or withdraw and return, positive.
     *
     * @exclusiveMinimum 0
     */
    returnSeconds: number;
  }

  /** A held wrench driving another prop's hinge. */
  export interface IFastenerTurn extends IWheelStroke {
    /** The held tool and its mating site. */
    wrench: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** The driven fastener's contact. */
    fastener: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** The hand holding the wrench. */
    side: AutoMovieHumanSide;
    /** Straight clearance outside the fastener's contact, metres. */
    clearance: number;
  }

  /** A free hand moving the jack's live handle. */
  export interface IJackCrank extends IWheelStroke {
    /** The handle that rides the jack's hinge. */
    handle: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** The free hand. */
    side: AutoMovieHumanSide;
  }

  /** One bilateral withdrawal and installation of a wheel. */
  export interface IWheelReseat {
    /** The hub's receiving site, with +Y along the outward axle. */
    hub: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** The wheel's mating site, held by the lead hand as the act begins. */
    wheel: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** The hand that keeps custody while the wheel travels. */
    lead: AutoMovieHumanSide;
    /** The wheel's site held by the other hand. */
    support: string;
    /**
     * Axial withdrawal in metres, positive and clear of the hub.
     *
     * @exclusiveMinimum 0
     */
    clearance: number;
    /**
     * Seconds to take the supporting grip, positive.
     *
     * @exclusiveMinimum 0
     */
    braceSeconds: number;
    /**
     * Seconds to withdraw the wheel, positive.
     *
     * @exclusiveMinimum 0
     */
    extractSeconds: number;
    /** Seconds to hold the wheel clear, zero or more. */
    holdSeconds: number;
    /**
     * Seconds to reinstall the wheel, positive.
     *
     * @exclusiveMinimum 0
     */
    installSeconds: number;
    /**
     * Seconds to withdraw the hands after installation, positive.
     *
     * @exclusiveMinimum 0
     */
    releaseSeconds: number;
  }

  /** Props and courses for a complete wheel-service chain. */
  export interface IWheelService extends IAutoMovieCompilerNode {
    /** The wrench's mating site and pickup grip. */
    wrench: IWheelServiceWrench;
    /** The turned contact of every fastener of the wheel, in the order they are worked. */
    fasteners: readonly [
      IAutoMovieMotionFrameTargetSite & { entity: string }, ...(IAutoMovieMotionFrameTargetSite & { entity: string })[],
    ];
    /** What is taken off by hand between the jack and the wheel, in order. Nothing is when absent. */
    nuts?: readonly IWheelNut[];
    /** The handle that works the jack. */
    jack: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** Staged kneeling base, retained for the work. */
    kneel: Kneel;
    /** Authored arrivals when the jack and wheel need separate kneeling stations. */
    stations?: IWheelServiceStations;
    /** The work hand for the wrench and jack. */
    hand: AutoMovieHumanSide;
    /** The lead wheel handle and the two-handed reseating course. */
    wheel: IWheelReseat & IWheelGrip;
    /** The loosening turn and wrench clearance. */
    loosen: IWheelStroke & IWheelServiceClearance;
    /** The jack's raising turn. */
    raise: IWheelStroke;
    /** The jack's lowering turn. */
    lower: IWheelStroke;
    /** The tightening turn and wrench clearance. */
    tighten: IWheelStroke & IWheelServiceClearance;
  }

  /** Open the scissors by the thumb ring, dwell and close the blades. */
  export function snip(p: ISnip): IAutoMovieMotionHumanPlay {
    return action(
      "snip",
      "snipped",
      {
        phases: [
          { name: "opening", length: p.openSeconds, fixed: true, event: false },
          { name: "opened", length: p.dwellSeconds, fixed: true },
          { name: "closing", length: p.closeSeconds, fixed: true },
        ],
        names: { end: "snipped" },
      },
      [
        carry(p.scissors, p.side),
        AutoMovieMotionHumanHand.driveHeld({
          prop: p.scissors,
          side: p.side,
          by: { digit: "thumb", site: p.thumbRing },
          start: "start",
          time: "opened",
          holdEnd: "closing",
          end: "snipped",
        }),
      ],
    );
  }

  /** Close the upper stick with the index pad and return to the entered opening. */
  export function pinchChopsticks(
    p: IPinchChopsticks,
  ): IAutoMovieMotionHumanPlay {
    return action(
      "pinchChopsticks",
      "pinched",
      {
        phases: [
          { name: "pinch", length: p.pinchSeconds, fixed: true, event: false },
          { name: "pinched", length: p.dwellSeconds, fixed: true },
          { name: "opening", length: p.openSeconds, fixed: true },
        ],
      },
      [
        carry(p.chopsticks, p.side),
        AutoMovieMotionHumanHand.driveHeld({
          prop: p.chopsticks,
          side: p.side,
          by: { digit: "index", site: p.indexSite },
          start: "start",
          time: "pinched",
          holdEnd: "opening",
          end: "end",
        }),
      ],
    );
  }

  /** Trace the blade through the food while the other hand steadies the fork. */
  export function cutWithKnifeAndFork(
    p: ICutWithKnifeAndFork,
  ): IAutoMovieMotionHumanPlay {
    return action(
      "cutWithKnifeAndFork",
      "cutEnd",
      {
        phases: [{ name: "cutStart", length: p.seconds, fixed: true }],
        names: { end: "cutEnd" },
      },
      [
        carry(p.fork, p.forkSide),
        carry(p.knife, p.knifeSide),
        AutoMovieMotionHumanTrace.tool({
          effector: { type: "held", prop: p.knife, site: p.blade },
          frame: p.course,
          path: p.path,
          start: "cutStart",
          end: "cutEnd",
        }),
      ],
    );
  }

  /**
   * Mount a staged portion at the loaded pose before lifting the spoon.
   *
   * The act named by `into` may take over from `lifted` on while the hand keeps the spoon.
   */
  export function scoop(p: IScoop): IAutoMovieMotionHumanPlay {
    const work: IAutoMovieMotionHumanOperand[] = [
      AutoMovieMotionHumanCustody.move({
        prop: p.spoon,
        lead: p.side,
        frame: p.frame,
        path: [
          { time: "start", pose: p.ready },
          { time: "scooped", pose: p.loaded },
          { time: "lifted", pose: p.lifted },
        ],
      }),
    ];
    if (p.food !== undefined)
      work.push(AutoMovieMotionHumanCustody.transfer({
        prop: p.food.prop, to: { type: "mount", entity: p.spoon, site: p.food.point },
        time: "scooped",
      }));
    const { into = "handToFace" } = p;
    const play = action(
      "scoop",
      "scooped",
      {
        phases: [
          { name: "scoop", length: p.scoopSeconds, fixed: true, event: false },
          { name: "scooped", length: p.liftSeconds, fixed: true },
        ],
        names: { end: "lifted" },
      },
      work,
    );
    return {
      ...play,
      law: {
        ...play.law,
        policy: {
          ...play.law.policy,
          interrupts: {
            [into]: [
              {
                window: { start: "lifted", end: 1 },
                kind: "inertialize",
                entry: 0,
                keep: ["grip"],
              },
            ],
          },
        },
      },
    };
  }

  /** One scoop and lift of a held spoon. */
  export interface IScoop {
    /** The held spoon's subject ID. */
    spoon: string;

    /** The hand already holding the spoon. */
    side: AutoMovieHumanSide;

    /** An independent frame, such as a serving dish's frame. */
    frame: IAutoMovieMotionFrameTarget;

    /** The spoon's entry pose in the course frame. */
    ready: IAutoMovieRigidTransform;

    /** The spoon's loading pose in the course frame. */
    loaded: IAutoMovieRigidTransform;

    /** The spoon's lifted pose in the course frame. */
    lifted: IAutoMovieRigidTransform;

    /** A staged portion that rides the spoon from the loading cue. */
    food?: ISpoonFoodPortion;

    /** The family of acts the lifted spoon may go on into; a hand to the face, as in eating, when absent. */
    into?: AutoMovieMotionHumanActionKey;

    /**
     * Seconds from entry to the loading pose, positive.
     *
     * @exclusiveMinimum 0
     */
    scoopSeconds: number;

    /**
     * Seconds from the loading pose to the lifted pose, positive.
     *
     * @exclusiveMinimum 0
     */
    liftSeconds: number;
  }

  /** Sweep to the far pose and recover with both shaft grips maintained. */
  export function sweep(p: ITwoHandFloorStroke): IAutoMovieMotionHumanPlay {
    return floorStroke("sweep", "swept", p);
  }

  /** Take both grips at the start of the push when a reach is supplied. */
  export function mop(p: IMop): IAutoMovieMotionHumanPlay {
    return floorStroke("mop", "pushed", p);
  }

  /** Push and return a vacuum by its entered handle grip. */
  export function vacuum(p: IVacuum): IAutoMovieMotionHumanPlay {
    return floorStroke("vacuum", "forward", p);
  }

  /** One stroke out and back, and the step that goes with it. */
  export interface IFloorPass {
    /** A place on the floor, +Y up, in which the poses of the tool are read. */
    readonly at: IAutoMovieMotionFrameTarget;

    /** The foot that steps while the tool goes out, and where its sole lands, +Y up and +Z ahead; both feet stay when absent. */
    readonly step?: { readonly side: AutoMovieHumanSide; readonly to: IAutoMovieMotionFrameTarget };
  }

  /** A broom or a mop in both hands. */
  export interface ICleanWithShaft extends ICleanFloorShared {
    readonly mode: "sweep" | "mop";

    /** The place on the shaft of each hand. */
    readonly grips: Readonly<Record<AutoMovieHumanSide, string>>;

    /** Whether both hands take the tool first, which then stands at the first `near`; they hold it when absent. */
    readonly taken?: true;
  }

  /** A vacuum cleaner by its handle, in one hand as the act opens. */
  export interface ICleanWithVacuum extends ICleanFloorShared {
    readonly mode: "vacuum";
    readonly hand: AutoMovieHumanSide;
    readonly grip: string;
  }

  /** The parameters of {@link cleanFloorAlongPath}. */
  export type ICleanFloor = ICleanWithShaft | ICleanWithVacuum;

  /**
   * Sweep, mop or vacuum a way along the floor, one step to a stroke.
   *
   * The tool is near at `pass1`, `pass2` and on, and far at `pass1Far` and on, as the foot of
   * that pass lands. It is near again as the next pass starts, and as the act ends.
   *
   * @param props The tool, its two poses, the passes and the paces.
   * @returns The play. Dirt and water are not shown.
   */
  export function cleanFloorAlongPath(
    props: ICleanFloor,
  ): IAutoMovieMotionHumanPlay {
    const { mode, tool, near, far, passes, lift, body, pace, manner } = props;
    const taken: boolean = mode !== "vacuum" && props.taken === true;
    const closes = taken ? { start: "pass1" } : {};
    const names: readonly string[] = passes.map((_, i) => `pass${i + 1}`);
    const posed = (
      of: IAutoMovieMotionFrameTarget,
      transform: IAutoMovieRigidTransform,
    ): IAutoMovieMotionFrameTarget =>
      ({ type: "offset", of, transform });
    return workPlay({
      name: "cleanFloorAlongPath", decisive: "pass1", ...(manner === undefined ? {} : { manner }),
      ...(passes.every(({ step }) => step === undefined) ? {} : {
        base: AutoMovieMotionHumanBase.footwork<string>({
          start: "start", end: "end", ...(lift === undefined ? {} : { lift }),
          steps: passes.flatMap(({ step }, i) => step === undefined ? []
            : [{ side: step.side, target: step.to, point: "sole" as const, leave: names[i]!, time: `${names[i]!}Far` }]),
        }),
      }),
      beats: [{
        phases: [
          { name: "start", length: pace.approach },
          ...names.flatMap((name) => [{ name, length: pace.out }, { name: `${name}Far`, length: pace.back }]),
        ],
        operations: [
          AutoMovieMotionHumanCustody.share<string>({
            prop: tool, frame: { type: "world", transform: ORIGIN }, ...(taken ? { approach: "together" } : {}),
            holders: mode === "vacuum"
              ? [{ side: props.hand, site: props.grip }]
              : [{ side: "left", site: props.grips.left, ...closes }, { side: "right", site: props.grips.right, ...closes }],
            path: [
              ...(taken ? [] : [{ time: "start", pose: { type: "root", entity: tool } as const }]),
              ...passes.flatMap(({ at }, i) => [{ time: names[i]!, pose: posed(at, near) }, { time: `${names[i]!}Far`, pose: posed(at, far) }]),
              { time: "end", pose: posed(passes.at(-1)!.at, near) },
            ],
          }),
          ...besides({ ...body, reached: "pass1", leave: `${names.at(-1)!}Far` }),
        ],
      }],
    });
  }

  function action(
    name: string,
    decisive: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    work: readonly IAutoMovieMotionHumanOperand[],
  ): IAutoMovieMotionHumanPlay {
    return contactPlay.sequence(name, timing, work, decisive);
  }

  function stroke(
    p: IWheelStroke,
  ): IAutoMovieMotionHumanPhases.ISequence<string, string> {
    return {
      phases: [
        {
          name: "approach",
          length: p.approachSeconds,
          fixed: true,
          event: false,
        },
        { name: "engaged", length: p.strokeSeconds, fixed: true },
        { name: "turned", length: p.returnSeconds, fixed: true },
      ],
      names: { end: "returned" },
    };
  }

  type Kneel = Omit<Parameters<typeof AutoMovieMotionHumanEveryday.kneel>[0], "rise">;

  function carry(
    prop: string,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand {
    return AutoMovieMotionHumanCustody.prepareCarry({
      prop,
      sides: [side],
      start: "start",
      end: "end",
    });
  }

  function floorStroke(
    name: string,
    turn: string,
    p: IMop | IVacuum,
  ): IAutoMovieMotionHumanPlay {
    const approach = "approachSeconds" in p ? p.approachSeconds : undefined;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    if (approach !== undefined)
      phases.push({ name: "approach", length: approach, fixed: true, event: false });
    phases.push(
      { name: "stroke", length: p.strokeSeconds, fixed: true },
      { name: turn, length: p.recoverSeconds, fixed: true },
    );
    const close = approach === undefined ? {} : { start: "stroke" };
    return action(name, turn, { phases, names: { end: "recovered" } }, [
      AutoMovieMotionHumanCustody.share({
        prop: p.tool,
        frame: p.frame,
        ...(approach === undefined ? {} : { approach: "together" }),
        holders: "grip" in p
          ? [{ side: p.side, site: p.grip }]
          : [
              { side: "left", site: p.leftGrip, ...close },
              { side: "right", site: p.rightGrip, ...close },
            ],
        path: [
          { time: "stroke", pose: p.ready },
          { time: turn, pose: p.far },
          { time: "recovered", pose: p.recovered },
        ],
      }),
    ]);
  }

  interface ICleanFloorShared extends IAutoMovieMotionHumanTemplateParams {
    readonly tool: string;

    /** The tool at both ends of a stroke, in the place of each pass. */
    readonly near: IAutoMovieRigidTransform;
    readonly far: IAutoMovieRigidTransform;

    /**
     * The passes in order along the way.
     *
     * @minItems 1
     */
    readonly passes: readonly IFloorPass[];

    /** Metres a stepping foot rises; the performer's own step clearance when absent. */
    readonly lift?: number;

    /** The trunk, the hips, the head, the face and the eyes during the passes; still when absent. */
    readonly body?: besides.IBody;

    /** Seconds to the first place, of each stroke out and of each way back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "out" | "back", number>>;
  }

  const ORIGIN: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  function open(
    name: string,
    container: string,
    closure: string,
    p: IClosureCourse,
  ): IAutoMovieMotionHumanPlay {
    const { side, steady, mouth, before, turnDegrees, rise = 0, lifted } = p;
    const sits: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: container,
      site: mouth,
    };
    // The closure in the vessel's mouth, turned about its middle and raised off it.
    function turned(
      degrees: number,
      { x, y, z }: IAutoMovieVector3,
    ): IAutoMovieMotionFrameTarget {
      const place: IAutoMovieMotionFrameTarget = {
        type: "proportional",
        of: sits,
        axes: "of",
        x: { metres: x },
        y: { metres: y },
        z: { metres: z },
        yaw: degrees,
      };
      return p.seat === undefined
        ? place
        : { type: "offset", of: place, transform: p.seat };
    }
    return action(name, "opened", {
      phases: [
        { name: "approach", length: p.approachSeconds, fixed: true, event: false },
        { name: "seated", length: p.turnSeconds, fixed: true },
        { name: "loosened", length: p.liftSeconds, fixed: true },
      ],
      names: { end: "opened" },
    }, [
      carry(container, steady),
      ...(before === undefined ? [] : [AutoMovieMotionHumanReach.arm<string>({
        side: steady,
        stages: [{
          type: "goal", start: "seated",
          goal: { effector: { type: "held", prop: container, site: mouth }, target: before, align: "frame" },
        }],
      })]),
      AutoMovieMotionHumanCustody.move<string>({
        prop: closure, lead: side, frame: { type: "world", transform: ORIGIN },
        path: [
          { time: "seated", pose: turned(0, NOWHERE) },
          { time: "loosened", pose: turned(turnDegrees, { x: 0, y: rise, z: 0 }) },
          { time: "opened", pose: turned(turnDegrees, lifted) },
        ],
      }),
    ]);
  }

  const NOWHERE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /**
   * Turn the lid of a jar loose on the jar's own mouth and lift it off.
   *
   * The lid is on the mouth at `seated`, loose at `loosened` and clear of it at `opened`.
   * It follows the jar wherever the other hand holds it.
   */
  export function openJar(p: IOpenJar): IAutoMovieMotionHumanPlay {
    return open("openJar", p.jar, p.lid, p);
  }

  /** Turn the cap of a bottle loose on the bottle's own mouth and lift it off, on the instants of {@link openJar}. */
  export function openBottle(p: IOpenBottle): IAutoMovieMotionHumanPlay {
    return open("openBottle", p.bottle, p.cap, p);
  }

  /**
   * Run a fastener round by one or more throws of a held wrench.
   *
   * The wrench is on the fastener at `seated1` and turns it until `thrown1`. For the next
   * throw it comes off, goes back by as much as it turned and is on again at `seated2`.
   * After the last throw it is off at `turned`. The wrench fits after a throw when the
   * angle is a whole number of the fastener's flats, such as 60 degrees on a hexagon.
   */
  export function wrenchTurn(p: IWrenchTurn): IAutoMovieMotionHumanPlay {
    const { wrench, fastener, side, throws, angle, clearance } = p;
    const count: readonly number[] = Array.from(
      { length: throws },
      (_, i) => i + 1,
    );
    const { entity, site, joint } = fastener;
    // The fastener has gone round by every throw before this one, and the wrench goes back by as much.
    function on(done: number, off: number): IAutoMovieMotionHumanEffectorGoal {
      return {
        effector: { type: "held", prop: wrench.entity, site: wrench.site },
        target: {
          type: "proportional",
          of: { type: "site", entity, site },
          axes: "of",
          y: { metres: off },
          yaw: -done * angle,
        },
        align: "frame",
        track: "live",
      };
    }
    return action(
      "wrenchTurn",
      "seated1",
      {
        phases: count.flatMap((i) => [
          {
            name: `back${i}`,
            length: p.approachSeconds,
            fixed: true,
            event: false,
          },
          {
            name: `before${i}`,
            length: p.seatSeconds,
            fixed: true,
            event: false,
          },
          { name: `seated${i}`, length: p.throwSeconds, fixed: true },
          { name: `thrown${i}`, length: p.seatSeconds, fixed: true },
        ]),
        names: { end: "turned" },
      },
      [
        carry(wrench.entity, side),
        AutoMovieMotionHumanMechanism.drive<string>({
          prop: entity,
          articulation: joint,
          keys: count.flatMap((i) => [
            { time: `seated${i}`, travel: (i - 1) * angle, stop: true },
            { time: `thrown${i}`, travel: i * angle, stop: true },
          ]),
        }),
        AutoMovieMotionHumanReach.arm<string>({
          side,
          stages: count.flatMap((i) => [
            {
              type: "goal" as const,
              start: `before${i}`,
              goal: on(i - 1, clearance),
            },
            {
              type: "goal" as const,
              start: `seated${i}`,
              end: `thrown${i}`,
              goal: on(i - 1, 0),
            },
            {
              type: "goal" as const,
              start: i === throws ? "turned" : `back${i + 1}`,
              goal: on(i - 1, clearance),
            },
          ]),
        }),
      ],
    );
  }

  /** Hold the trigger down while the bit feeds to depth and withdraws. */
  export function drill(p: IDrill): IAutoMovieMotionHumanPlay {
    return action(
      "drill",
      "fed",
      {
        phases: [
          {
            name: "squeeze",
            length: p.squeezeSeconds,
            fixed: true,
            event: false,
          },
          { name: "feed", length: p.feedSeconds, fixed: true },
          { name: "fed", length: p.withdrawSeconds, fixed: true },
          { name: "withdrawn", length: p.releaseSeconds, fixed: true },
        ],
      },
      [
        carry(p.drill, p.side),
        AutoMovieMotionHumanHand.driveHeld({
          prop: p.drill,
          side: p.side,
          by: { digit: "index", site: p.trigger },
          start: "start",
          time: "feed",
          holdEnd: "withdrawn",
          end: "end",
        }),
        AutoMovieMotionHumanTrace.tool({
          effector: { type: "held", prop: p.drill, site: p.bit },
          frame: p.work,
          path: { type: "polyline", points: [p.ready, p.depth, p.ready] },
          start: "feed",
          end: "withdrawn",
          times: ["feed", "fed", "withdrawn"],
        }),
      ],
    );
  }

  /** A scissor cycle starting from the closed position. */
  export interface ISnip {
    /** The scissors held at entry. */
    scissors: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The thumb ring riding the opening hinge, `thumbRing` on stock scissors. */
    thumbRing: string;
    /**
     * Positive opening time in seconds.
     *
     * @exclusiveMinimum 0
     */
    openSeconds: number;
    /** Seconds at full opening, zero or greater. */
    dwellSeconds: number;
    /**
     * Positive closing time in seconds.
     *
     * @exclusiveMinimum 0
     */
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
    /**
     * Positive closing time in seconds.
     *
     * @exclusiveMinimum 0
     */
    pinchSeconds: number;
    /** Seconds at full closure, zero or greater. */
    dwellSeconds: number;
    /**
     * Positive reopening time in seconds.
     *
     * @exclusiveMinimum 0
     */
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
    /**
     * Positive stroke duration in seconds.
     *
     * @exclusiveMinimum 0
     */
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
    /**
     * Positive working stroke duration in seconds.
     *
     * @exclusiveMinimum 0
     */
    strokeSeconds: number;
    /**
     * Positive recovery duration in seconds.
     *
     * @exclusiveMinimum 0
     */
    recoverSeconds: number;
  }

  /** A cleaning stroke with two shaft grips. */
  export interface ITwoHandFloorStroke extends IFloorStroke {
    /** The site held by the left hand during the stroke. */
    leftGrip: string;
    /** The site held by the right hand during the stroke. */
    rightGrip: string;
  }

  /** One pass with an optional initial reach to a parked mop. */
  export interface IMop extends ITwoHandFloorStroke {
    /**
     * Seconds to take both shaft grips before pushing the pad.
     * Omit when both hands already hold the mop.
     *
     * @exclusiveMinimum 0
     */
    approachSeconds?: number;
  }

  /** A cleaning stroke with one vacuum handle grip. */
  export interface IVacuum extends IFloorStroke {
    /** The hand holding the vacuum handle. */
    side: AutoMovieHumanSide;
    /** The handle site held at entry. */
    grip: string;
  }

  /** How a held cap or lid is turned loose on a vessel's mouth and lifted off. */
  export interface IClosureCourse {
    /** The hand holding the cap or lid. */
    side: AutoMovieHumanSide;
    /** The other hand, at the body of the vessel. */
    steady: AutoMovieHumanSide;
    /** The vessel's site the closure sits on, +Y out of the opening. */
    mouth: string;
    /**
     * Where the steadying hand brings that mouth meanwhile, +Y up for a vessel held upright.
     * The vessel stays where it was held when absent.
     */
    before?: IAutoMovieMotionFrameTarget;
    /** The closed closure's root in the mouth's frame. It is on the mouth and square to it when absent. */
    seat?: IAutoMovieRigidTransform;
    /** Signed degrees about the mouth's +Y in which one turn of the hand looses it. */
    turnDegrees: number;
    /** Metres the thread raises it over that turn. A closure that is only pressed on does not rise when absent. */
    rise?: number;
    /** Where the loose closure is taken, in the mouth's frame, metres from its seat. */
    lifted: IAutoMovieVector3;
    /**
     * Positive seconds from the entered grips to the closure on the mouth.
     *
     * @exclusiveMinimum 0
     */
    approachSeconds: number;
    /**
     * Positive turn time in seconds.
     *
     * @exclusiveMinimum 0
     */
    turnSeconds: number;
    /**
     * Positive lift time in seconds.
     *
     * @exclusiveMinimum 0
     */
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

  /** Throws of a held wrench that turn a joint of another prop. */
  export interface IWrenchTurn {
    /** The held wrench and its site that fits the fastener. */
    wrench: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** The fastener, its site that turns, with +Y out along the axis, and the joint that carries the site. */
    fastener: IAutoMovieMotionFrameTargetSite & { entity: string; joint: string };
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /**
     * How many throws.
     *
     * @minimum 1
     * @multipleOf 1
     */
    throws: number;
    /** Signed degrees of each throw about the joint's positive axis. */
    angle: number;
    /**
     * Metres the wrench comes off along the axis before it goes back.
     *
     * @exclusiveMinimum 0
     */
    clearance: number;
    /**
     * Positive seconds to the fastener, and back round before each further throw.
     *
     * @exclusiveMinimum 0
     */
    approachSeconds: number;
    /**
     * Positive seconds to set the wrench on, and to take it off.
     *
     * @exclusiveMinimum 0
     */
    seatSeconds: number;
    /**
     * Positive seconds of each throw.
     *
     * @exclusiveMinimum 0
     */
    throwSeconds: number;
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
    /**
     * Positive seconds to press the trigger.
     *
     * @exclusiveMinimum 0
     */
    squeezeSeconds: number;
    /**
     * Positive seconds to feed the bit.
     *
     * @exclusiveMinimum 0
     */
    feedSeconds: number;
    /**
     * Positive seconds to withdraw the bit.
     *
     * @exclusiveMinimum 0
     */
    withdrawSeconds: number;
    /**
     * Positive seconds to release the trigger.
     *
     * @exclusiveMinimum 0
     */
    releaseSeconds: number;
  }

  /** A loose nut that keeps the wheel on, where it waits and where it goes back. */
  export interface IWheelNut {
    /** The nut. */
    prop: string;
    /** Its place for the fingers. */
    grip: string;
    /** Where it waits meanwhile. */
    tray: Omit<IAutoMovieMotionHumanPutDownWorld, "type" | "prop" | "hand">
      & Pick<AutoMovieMotionHumanHandling.IPutDown, "releaseSeconds" | "setback" | "retreat">;
    /** The way back: the metres it is raised out of the tray, and its seat on the hub. */
    stud: {
      lift: number;
      seat: Omit<IAutoMovieMotionHumanPutDownSocket, "type" | "prop" | "hand">
        & Pick<AutoMovieMotionHumanHandling.IPutDown, "releaseSeconds" | "setback" | "retreat">;
    };
  }

  /** The held wrench, its bite site and its storage place. */
  interface IWheelServiceWrench {
    /** Vertical pick-up travel in metres at the storage location. */
    lift: number;
    /**
     * Seconds the closed grip loads before each lift.
     *
     * @minimum 0
     */
    gripClosed: number;
    site: IAutoMovieMotionFrameTargetSite & { entity: string };
    grip: string;
    rest: Omit<IAutoMovieMotionHumanPutDownWorld, "type" | "prop" | "hand">
      & Pick<AutoMovieMotionHumanHandling.IPutDown, "releaseSeconds" | "setback" | "retreat">;
  }

  /** The authored approach stations for the jack and wheel. */
  interface IWheelServiceStations {
    /** Walk and kneel where the placed jack handle is reachable. */
    jack: IJackServiceStation;
    /** The walk back to the wheel station, where the entry kneel is repeated. */
    wheel: IStation;
  }

  /** The approach action and kneeling support at the jack. */
  interface IStation {
    rise: Parameters<typeof AutoMovieMotionHumanFloor.getUp>[0];
    walk: IAutoMovieMotionHumanWalkParams;
  }

  interface IJackServiceStation extends IStation {
    kneel: Kneel;
  }

  /** The place on the wheel that the lead hand takes. */
  interface IWheelGrip {
    grip: string;
  }

  /** The clearance required for a wheel-service stroke. */
  interface IWheelServiceClearance {
    clearance: number;
  }

  /** The prepared food portion and its receiving site on the spoon. */
  interface ISpoonFoodPortion {
    /** The portion's subject ID. */
    prop: string;
    /** The spoon's receiving site. */
    point: string;
  }
}
