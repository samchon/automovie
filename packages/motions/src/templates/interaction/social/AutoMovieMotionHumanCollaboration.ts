import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { materialGrip } from "../../../internal/play/materialGrip";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { handGoal } from "../../../internal/social-act/handGoal";
import { linkedWalk } from "../../../internal/social-act/linkedWalk";
import { place } from "../../../internal/social-act/place";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanMeeting as Meeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import type { AutoMovieMotionHumanTextile as Textile } from "../../everyday/tasks/AutoMovieMotionHumanTextile";
import { AutoMovieMotionHumanExchange as Exchange } from "../handling/AutoMovieMotionHumanExchange";
import { AutoMovieMotionHumanHandling as Handling } from "../handling/AutoMovieMotionHumanHandling";

type Operand = contactPlay.Operand;
type Timing = contactPlay.Timing;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;
type Actor = Omit<contactPlay.Role, "role">;
type Pair = readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay];
type Sides<T> = Readonly<Record<AutoMovieHumanSide, T>>;

const { roles, sequence } = contactPlay;
const { other } = AutoMovieMotionHumanSide;
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Work and protection done together. Plays come back in the order of the cast. */
export namespace AutoMovieMotionHumanCollaboration {
  export interface IEscort extends Timing {
    guest: Actor;
    guide: Actor;
    /** The guest's route; `hold` is the walking seconds. */
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The side of the guest the guide walks at, whose elbow is held. */
    side: AutoMovieHumanSide;
    /** The guest's region under the guide's other palm. */
    back: AutoMovieHumanoidRegion;
  }

  /**
   * The guest walks the route; the guide keeps the steps, holding the near elbow
   * with one hand and resting the other on the back.
   */
  export function escortByElbowAndGuide(props: IEscort): Pair {
    const { guest, guide, side } = props;
    const elbow = sided("elbow", side);
    return linkedWalk({
      name: "escortByElbowAndGuide",
      props,
      lead: { role: "guest", ...guest },
      follow: { role: "guide", ...guide },
      held: [
        {
          kind: "bear",
          effector: { type: "elbow", side },
          on: place(sided("palm", side), guide.performer),
        },
      ],
      holds: [
        {
          kind: "grip",
          effector: { type: "hand", side, surface: "grip" },
          on: place(elbow, guest.performer),
        },
        {
          kind: "bear",
          effector: { type: "hand", side: other(side), surface: "palm" },
          on: place(props.back, guest.performer),
        },
      ],
    });
  }

  /** How two people carry a piece through a doorway. */
  export interface IDoorway {
    /** Where each stands while the piece is turned to pass. */
    marks: Record<"leader" | "follower", IAutoMovieMotionFrameTarget>;
    /** The turned piece. */
    pose: IAutoMovieMotionHumanCustody.IKey["pose"];
    /** Seconds from the turned piece to the destination. */
    seconds: number;
  }

  export interface IFurnitureMove extends IAutoMovieMotionHumanTemplateParams {
    /** The one who goes first, walking backward when the route's `facing` says so. */
    leader: Actor;
    follower: Actor;
    prop: string;
    /** The lift sites under each one's left and right hand. */
    holds: Record<"leader" | "follower", Sides<string>>;
    routes: Record<"leader" | "follower", IAutoMovieMotionHumanBase.IRoute>;
    /** The frame every pose of the piece is stated in. */
    frame: IAutoMovieMotionFrameTarget;
    poses: Record<"rest" | "lifted" | "arrived" | "set", IAutoMovieMotionHumanCustody.IKey["pose"]>;
    /** A stop where the piece is turned to pass; carried straight when absent. */
    doorway?: IDoorway;
    /** What the leader looks round for while going backward; none when absent. */
    glance?: IAutoMovieMotionFrameTarget;
    /** Degrees the knees bend and the trunk tips to the grips, both ways. */
    squat: { kneeDegrees: number; pitchDegrees: number };
    /** Seconds down to the grips, up with the piece, on the first leg, down with it and up free. */
    seconds: Record<"approach" | "lift" | "carry" | "lower" | "rise", number>;
  }

  /** Authored squat of a two-person lift. */
  export const FURNITURE_SQUAT = {
    kneeDegrees: 100,
    pitchDegrees: 25,
  } as const;

  /**
   * Two people squat, lift one piece together, walk it to its place, turning it
   * through a doorway when one is given, and set it down.
   */
  export function twoPersonFurnitureMove(props: IFurnitureMove): Pair {
    const { doorway, holds, poses, seconds, squat } = props;
    const participants = roles({
      leader: props.leader,
      follower: props.follower,
    });
    const phases: Phase[] = [
      { name: "approach", length: seconds.approach, fixed: true, event: false },
      { name: "gripped", length: seconds.lift, fixed: true },
      { name: "lifted", length: seconds.carry, fixed: true },
      ...(doorway === undefined ? [] : [{ name: "doorway", length: doorway.seconds, fixed: true }]),
      { name: "arrived", length: seconds.lower, fixed: true },
      { name: "set", length: seconds.rise, fixed: true },
    ];
    const holders = (["leader", "follower"] as const).flatMap((role) =>
      SIDES.map((side) => ({
        subject: props[role].performer,
        side,
        site: holds[role][side],
        start: "gripped",
        end: "set",
      })),
    );
    function dip(start: string, deepest: string, end: string): Operand {
      return AutoMovieMotionHumanTrunk.crouch({
        depth: { type: "knee", degrees: squat.kneeDegrees },
        pitch: squat.pitchDegrees,
        start,
        end,
        rise: { start, end: deepest },
        fall: { start: deepest, end },
      });
    }
    function move(role: "leader" | "follower"): IAutoMovieMotionHumanPlay {
      return supportedPlay({
        name: "twoPersonFurnitureMove", phases, decisive: "lifted", cast: { role, participants },
        ...(props.manner === undefined ? {} : { manner: props.manner }),
        base: AutoMovieMotionHumanBase.travel({
          ...props.routes[role], armSwing: 0, start: "lifted", end: "arrived",
          ...(doorway === undefined ? {} : { pass: { target: doorway.marks[role], time: "doorway" } }),
        }),
        work: [
          dip("start", "gripped", "lifted"), dip("arrived", "set", "end"),
          Custody.share({
            prop: props.prop, holders, approach: "together", frame: props.frame,
            path: [
              { time: "gripped", pose: poses.rest }, { time: "lifted", pose: poses.lifted },
              ...(doorway === undefined ? [] : [{ time: "doorway", pose: doorway.pose }]),
              { time: "arrived", pose: poses.arrived }, { time: "set", pose: poses.set },
            ],
          }),
          ...(role === "follower" || props.glance === undefined ? [] : [AutoMovieMotionHumanLook.at({
            target: props.glance, recruit: "head" as const, start: "lifted", end: "arrived",
          })]),
        ],
      });
    }
    return [move("leader"), move("follower")];
  }

  /** One person of a relay line. */
  export interface IRelayStation {
    performer: string;
    /** The hand that takes and gives. */
    hand: AutoMovieHumanSide;
  }

  /** One carried item, from its source to its place on the target pile. */
  export interface IRelayItem {
    prop: string;
    /** Two handles taken by turns, so that the receiver always finds a free one. */
    handles: readonly [string, string];
    /** Where the last person puts it, world metres, and its heading there, degrees. */
    target: { to: IAutoMovieVector3; yaw: number };
  }

  export interface IBucketBrigade {
    /** At least three people, from the source pile to the target pile. */
    line: readonly [IRelayStation, IRelayStation, IRelayStation, ...IRelayStation[]];
    items: readonly IRelayItem[];
    /** Metres the first person lifts an item off its pile. */
    liftMetres: number;
    /** The two hands on one item: the seconds both hold it and the width between them, metres. */
    joint: { dwell: number; width: number };
    placement: IAutoMovieMotionHumanMeeting.ISharePlacement;
    /**
     * The most the trunk turns toward a neighbour, degrees, and the shift of the hips toward
     * them, metres. The way of both is read from where the neighbour stands.
     */
    reach: { turnDegrees: number; shiftMetres: number };
    /** Clearances and opening of the last hand, as in a single set-down. */
    putDown: Record<"setback" | "retreat" | "releaseSeconds", number>;
  }

  /** Authored cadence and reach of a working relay line. */
  export const BUCKET_LINE = {
    liftMetres: 0.25,
    joint: { dwell: 0.25, width: 0.085 },
    placement: { height: "waist", facing: "medial" },
    reach: { turnDegrees: 35, shiftMetres: 0.08 },
    putDown: { setback: 0.05, retreat: 0.05, releaseSeconds: 0.25 },
  } as const satisfies Omit<IBucketBrigade, "line" | "items">;

  /**
   * Pass each item down the line hand to hand: the first person takes it up, every
   * neighbouring pair hands it over with a turn and a shift of weight, and the
   * last one stacks it. Place the plays on each performer's chain in this order.
   */
  export function bucketBrigadePass(props: IBucketBrigade): readonly {
    performer: string;
    action: string;
    play: IAutoMovieMotionHumanPlay;
  }[] {
    const { line } = props;
    const [first] = line;
    const last = line[line.length - 1]!;
    return props.items.flatMap(({ prop, handles, target }) => [
      {
        performer: first.performer, action: `lift-${prop}`,
        play: Handling.pickUp({
          prop, handle: handles[0], hand: first.hand, lift: props.liftMetres,
        }),
      },
      ...line.slice(1).flatMap((receiver, i) => {
        const giver = line[i]!;
        const giverAction = `give-${prop}-${i + 1}`;
        const receiverAction = `take-${prop}-${i + 1}`;
        const handover: Exchange.IHandover = {
          giver: giver.performer, receiver: receiver.performer, giverAction, receiverAction,
          giverHand: giver.hand, receiverHand: receiver.hand,
          prop, handle: handles[(i + 1) % 2]!, outcome: "transfer",
          body: {
            giver: reaching(receiver.performer, props.reach),
            receiver: reaching(giver.performer, props.reach),
          },
          meeting: Meeting.share({
            kind: "handover", prop, ...props.joint, placement: props.placement,
            roles: [
              { name: "giver", subject: giver.performer, side: giver.hand },
              { name: "receiver", subject: receiver.performer, side: receiver.hand },
            ],
          }),
        };
        return [
          {
            performer: giver.performer, action: giverAction,
            play: Exchange.handOver(handover),
          },
          {
            performer: receiver.performer, action: receiverAction,
            play: Exchange.receive(handover),
          },
        ];
      }),
      {
        performer: last.performer, action: `stack-${prop}`,
        play: Handling.putDown({ type: "world", prop, hand: last.hand, ...target, ...props.putDown }),
      },
    ]);
  }

  /** One person pulling a rope. */
  export interface IPuller extends Actor {
    /** The rope particle each hand closes on, and where it lies then. */
    grasp: Sides<Textile.IPinch>;
    /** Where the hands hold the rope taut before the first heave. */
    taut: Sides<IAutoMovieMotionFrameTarget>;
    /** What each heave does to this puller, in heave order. */
    heaves: readonly {
      /** Where the heave brings the hands. */
      hands: Sides<IAutoMovieMotionFrameTarget>;
      /** Where the soles dig in after it. */
      soles: Sides<IAutoMovieMotionFrameTarget>;
    }[];
    /** The leading foot of each step back. */
    lead: AutoMovieHumanSide;
  }

  /** The clock of one heave, shared by everyone on the rope. */
  export interface IHeave {
    /** Seconds of the pull before the feet dig in again, and of the two steps. */
    pullSeconds: number;
    stepSeconds: number;
  }

  /** The body of someone who pulls backward. */
  export interface IPullingStance {
    /** Degrees the knees bend and the trunk tips forward over them. */
    crouch: { kneeDegrees: number; pitchDegrees: number };
    /** The lean away from the pull, degrees, or the force it answers. */
    lean: number | IAutoMovieMotionHumanTrunk.IForceAngle;
    /** Degrees the back straightens in each heave. */
    heaveDegrees: number;
  }

  /** Authored stances: digging in on a rope and hauling someone over an edge. */
  export const PULLING_STANCES = {
    tugOfWar: {
      crouch: { kneeDegrees: 75, pitchDegrees: 5 },
      lean: 30,
      heaveDegrees: 10,
    },
    haulUp: {
      crouch: { kneeDegrees: 90, pitchDegrees: 20 },
      lean: 18,
      heaveDegrees: 15,
    },
  } as const satisfies Record<string, IPullingStance>;

  /** Two teams on one rope, everyone heaving on one clock. */
  export interface ITugOfWar extends IAutoMovieMotionHumanTemplateParams {
    mode: "tugOfWar";
    pullers: readonly [IPuller, IPuller, ...IPuller[]];
    /** The soft cord. */
    rope: string;
    /** Each heave; every puller states its own part of all of them. */
    heaves: readonly [IHeave, ...IHeave[]];
    stance: IPullingStance;
    /** Seconds to the rope, to draw it taut and to let go of it. */
    seconds: Record<"approach" | "taut" | "relax", number>;
  }

  /** Yank someone back out of danger and catch them. */
  export interface IPullBack extends IAutoMovieMotionHumanTemplateParams {
    mode: "pullBackRescue";
    rescuer: Actor;
    partner: Actor;
    /** The hand that grasps and the partner's region it closes on. */
    side: AutoMovieHumanSide;
    grasped: AutoMovieHumanoidRegion;
    /** The partner's region the other palm catches. */
    caught: AutoMovieHumanoidRegion;
    /** The lunging foot, its mark and where it goes back to in the pull. */
    lunge: { side: AutoMovieHumanSide; to: IAutoMovieMotionFrameTarget; back: IAutoMovieMotionFrameTarget };
    /** The partner's stumble backward. */
    stumble: IAutoMovieMotionHumanBase.IRoute;
    /** Degrees the rescuer's knees bend and the trunk tips forward in the lunge. */
    crouch: { kneeDegrees: number; pitchDegrees: number };
    leanDegrees: number;
    seconds: Record<"lunge" | "grasp" | "yank" | "hold" | "release", number>;
  }

  /** Haul someone who hangs from an edge up to standing on top. */
  export interface IHaulUp extends IAutoMovieMotionHumanTemplateParams {
    mode: "haulUpFromLedge";
    rescuer: Actor;
    /** Enters hanging by both hands. */
    climber: Actor;
    /** The hand each gives the other, closing round the wrist. */
    side: AutoMovieHumanSide;
    /** The edge under the climber's hands. */
    edge: Sides<IAutoMovieMotionFrameTarget>;
    /** Footholds on the face, the knee's place on top and the soles' places there. */
    wall: Sides<IAutoMovieMotionFrameTarget>;
    knee: { side: AutoMovieHumanSide; on: IAutoMovieMotionFrameTarget };
    top: Sides<IAutoMovieMotionFrameTarget>;
    /** Seconds of each heave that brings the climber up. */
    heaves: readonly [number, ...number[]];
    stance: IPullingStance;
    /** Seconds for the rescuer to settle, the hand to come over, the grips to set and each step on top. */
    seconds: Record<"approach" | "offer" | "locked" | "knee" | "rise" | "release", number>;
  }

  /**
   * Pull with the whole body: two teams on a rope, one person yanked back out of
   * danger, or one hauled over an edge. The plays follow the cast's order.
   */
  export function tugOfWarAndPullRescue(
    props: ITugOfWar | IPullBack | IHaulUp,
  ): readonly IAutoMovieMotionHumanPlay[] {
    switch (props.mode) {
      case "tugOfWar":
        return tugOfWar(props);
      case "pullBackRescue":
        return pullBack(props);
      case "haulUpFromLedge":
        return haulUp(props);
    }
  }

  /** How fast a guard goes up and how it is braced. */
  export interface IGuard {
    stepSeconds: number;
    /** Degrees the knees bend. */
    kneeDegrees: number;
    /** Degrees the trunk leans into the threat. */
    leanDegrees: number;
  }

  function tugOfWar(props: ITugOfWar): readonly IAutoMovieMotionHumanPlay[] {
    const { pullers, rope, seconds } = props;
    const participants = pullers.map(({ performer, action }, i) => ({
      performer,
      action,
      role: `puller${i + 1}`,
    }));
    const names = props.heaves.map((_, i) => ({
      pull: `pull${i + 1}`,
      step: `step${i + 1}`,
      next: i + 1 === props.heaves.length ? "won" : `pull${i + 2}`,
    }));
    const phases: Phase[] = [
      { name: "approach", length: seconds.approach, fixed: true, event: false },
      { name: "taken", length: seconds.taut, fixed: true },
      ...props.heaves.flatMap((heave, i): Phase[] => [
        { name: names[i]!.pull, length: heave.pullSeconds, fixed: true },
        { name: names[i]!.step, length: heave.stepSeconds, fixed: true },
      ]),
      { name: "won", length: seconds.relax, fixed: true },
    ];
    return pullers.map(({ grasp, heaves, lead, taut }, i) => supportedPlay({
      name: "tugOfWar", phases, decisive: "pull1",
      cast: { role: participants[i]!.role, participants },
      ...(props.manner === undefined ? {} : { manner: props.manner }),
      base: AutoMovieMotionHumanBase.footwork({
        start: "start", end: "end",
        steps: names.flatMap(({ pull, step, next }, n) => {
          const { soles } = heaves[n]!;
          return [
            { side: lead, leave: pull, time: step, target: soles[lead] },
            { side: other(lead), leave: step, time: next, target: soles[other(lead)] },
          ];
        }),
      }),
      work: [
        ...pulling(props.stance, "taken", "won", "end"),
        AutoMovieMotionHumanPose.add({
          angles: { spine: [-props.stance.heaveDegrees, 0, 0] }, repeat: { count: names.length },
          start: "pull1", end: "won",
        }),
        ...SIDES.map((side) => materialGrip({
          side, prop: rope, particle: grasp[side].particle, release: "won", back: "end",
          stages: [
            { time: "taken", to: grasp[side].at }, { time: "pull1", to: taut[side] },
            ...names.map(({ next }, n) => ({ time: next, to: heaves[n]!.hands[side] })),
          ],
        })),
      ],
    }));
  }

  function pullBack(props: IPullBack): Pair {
    const { crouch, lunge, partner, rescuer, seconds, side } = props;
    const participants = roles({ rescuer, partner });
    const phases: Phase[] = [
      { name: "lunge", length: seconds.lunge, fixed: true, event: false },
      { name: "grasped", length: seconds.grasp, fixed: true },
      { name: "yanked", length: seconds.yank, fixed: true },
      { name: "caught", length: seconds.hold, fixed: true },
      { name: "relax", length: seconds.release, fixed: true },
    ];
    const act = {
      name: "pullBackRescue",
      phases,
      decisive: "yanked",
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    };
    return [
      supportedPlay({
        ...act,
        cast: { role: "rescuer", participants },
        base: AutoMovieMotionHumanBase.footwork({
          start: "start",
          end: "end",
          steps: [
            {
              side: lunge.side,
              leave: "start",
              time: "grasped",
              target: lunge.to,
            },
            {
              side: lunge.side,
              leave: "yanked",
              time: "caught",
              target: lunge.back,
            },
          ],
        }),
        work: [
          AutoMovieMotionHumanTrunk.crouch({
            depth: { type: "knee", degrees: crouch.kneeDegrees },
            pitch: crouch.pitchDegrees,
            start: "start",
            end: "end",
            rise: { start: "start", end: "grasped" },
            fall: { start: "relax", end: "end" },
          }),
          AutoMovieMotionHumanTrunk.lean({
            toward: { type: "heading", azimuth: 180 },
            angle: props.leanDegrees,
            share: "ankles",
            start: "yanked",
            end: "relax",
          }),
          AutoMovieMotionHumanGrip.on({
            side,
            target: place(props.grasped, partner.performer),
            start: "start",
            time: "grasped",
            release: "relax",
            back: "end",
          }),
          handGoal({
            side: other(side),
            surface: "palm",
            align: "contact",
            touch: true,
            target: place(props.caught, partner.performer),
            start: "caught",
            end: "relax",
          }),
        ],
      }),
      supportedPlay({
        ...act,
        cast: { role: "partner", participants },
        base: AutoMovieMotionHumanBase.travel({
          facing: "entry",
          ...props.stumble,
          start: "yanked",
          end: "caught",
        }),
        work: [],
      }),
    ];
  }

  function haulUp(props: IHaulUp): Pair {
    const { climber, edge, heaves, knee, rescuer, seconds, side, stance, top, wall } = props;
    const participants = roles({ rescuer, climber });
    const free = other(side);
    const stepping = other(knee.side);
    const names = heaves.map((_, i) => `heave${i + 1}`);
    const wrist = sided("wrist", side);
    const act = {
      name: "haulUpFromLedge",
      decisive: "locked",
      ...(props.manner === undefined ? {} : { manner: props.manner }),
      phases: [
        {
          name: "approach",
          length: seconds.approach,
          fixed: true,
          event: false,
        },
        { name: "offered", length: seconds.offer, fixed: true },
        { name: "locked", length: seconds.locked, fixed: true },
        ...heaves.map((length, i): Phase => ({ name: names[i]!, length, fixed: true })),
        { name: "kneeUp", length: seconds.knee, fixed: true },
        { name: "footUp", length: seconds.rise, fixed: true },
        { name: "stood", length: seconds.release, fixed: true },
      ],
    };
    return [
      sequence(
        act.name,
        contactPlay.clock(props, act.phases),
        [
          ...pulling(stance, "locked", "footUp", "stood"),
          AutoMovieMotionHumanPose.add({
            angles: { spine: [-stance.heaveDegrees, 0, 0] },
            repeat: { count: heaves.length },
            start: "heave1",
            end: "kneeUp",
          }),
          AutoMovieMotionHumanGrip.on({
            side,
            target: place(wrist, climber.performer),
            start: "start",
            time: "locked",
            release: "stood",
            back: "end",
          }),
        ],
        act.decisive,
        { role: "rescuer", participants },
      ),
      supportedPlay({
        ...act,
        cast: { role: "climber", participants },
        base: AutoMovieMotionHumanBase.support<string>({
          contacts: [
            {
              effector: { type: "hand", side: free },
              target: edge[free],
              kind: "grip",
              end: "footUp",
            },
            {
              effector: { type: "hand", side },
              target: edge[side],
              kind: "grip",
              end: "offered",
            },
            {
              effector: { type: "hand", side },
              target: place(wrist, rescuer.performer),
              kind: "grip",
              start: "locked",
              end: "stood",
            },
            {
              effector: { type: "foot", side: knee.side },
              target: wall[knee.side],
              start: "locked",
              end: names[names.length - 1]!,
            },
            {
              effector: { type: "foot", side: stepping },
              target: wall[stepping],
              start: "locked",
              end: "kneeUp",
            },
            {
              effector: { type: "knee", side: knee.side },
              target: knee.on,
              start: "kneeUp",
              end: "footUp",
            },
            {
              effector: { type: "foot", side: stepping },
              target: top[stepping],
              start: "footUp",
            },
            {
              effector: { type: "foot", side: knee.side },
              target: top[knee.side],
              start: "stood",
            },
          ],
          ends: "standing",
        }),
        work: [],
      }),
    ];
  }

  /** Authored guards: a calm step between and an urgent one. */
  export const BLOCK_INTENSITIES = {
    calm: { stepSeconds: 1.2, kneeDegrees: 30, leanDegrees: 0 },
    urgent: { stepSeconds: 0.55, kneeDegrees: 55, leanDegrees: 8 },
  } as const satisfies Record<string, IGuard>;

  export interface IBlockAndShield
    extends IAutoMovieMotionHumanTemplateParams, IGuard {
    protector: Actor;
    protected: Actor;
    holdSeconds: number;
    withdrawSeconds: number;
    /** The step in between; its gait's width gives the wide stance. */
    route: IAutoMovieMotionHumanBase.IRoute;
    threat: IAutoMovieMotionFrameTarget;
    /** The arms that sweep back and the partner's regions the palms keep behind. */
    arms: readonly { side: AutoMovieHumanSide; on: AutoMovieHumanoidRegion }[];
    /** The partner's step back behind the protector. */
    retreat: IAutoMovieMotionHumanBase.IRoute;
    /** The partner's hand and the protector's region it clutches. */
    clutch: { side: AutoMovieHumanSide; on: AutoMovieHumanoidRegion };
    /** The partner leans out to one side to see past; stays hidden when absent. */
    peek?: { side: AutoMovieHumanSide; degrees: number };
  }

  /**
   * The protector steps between, facing the threat, and keeps the partner behind
   * with the arms swept back. The partner gives way, holds on and watches.
   */
  export function blockAndShieldPartner(props: IBlockAndShield): Pair {
    const { arms, clutch, peek, protector, threat } = props;
    const participants = roles({ protector, protected: props.protected });
    const act = {
      name: "blockAndShieldPartner",
      decisive: "ready",
      ...(props.manner === undefined ? {} : { manner: props.manner }),
      phases: [
        {
          name: "approach",
          length: props.stepSeconds,
          fixed: true,
          event: false,
        },
        { name: "ready", length: props.holdSeconds, fixed: true },
        { name: "relax", length: props.withdrawSeconds, fixed: true },
      ],
    };
    const watching: Operand = AutoMovieMotionHumanLook.at({
      target: threat,
      recruit: "head",
      start: "start",
      end: "end",
    });
    return [
      supportedPlay({
        ...act, cast: { role: "protector", participants },
        base: AutoMovieMotionHumanBase.travel({
          ...props.route, facing: threat, start: "start", end: "ready",
        }),
        work: [
          AutoMovieMotionHumanTrunk.crouch({
            depth: { type: "knee", degrees: props.kneeDegrees }, pitch: 0, start: "start", end: "end",
            rise: { start: "start", end: "ready" }, fall: { start: "relax", end: "end" },
          }),
          AutoMovieMotionHumanTrunk.lean({
            toward: { type: "target", target: threat }, angle: props.leanDegrees,
            start: "ready", end: "relax",
          }),
          ...arms.map(({ side, on }) => handGoal({
            side, surface: "palm", shape: "flat", align: "contact", touch: true,
            target: place(on, props.protected.performer), start: "ready", end: "relax",
          })),
          watching,
        ],
      }),
      supportedPlay({
        ...act, cast: { role: "protected", participants },
        base: AutoMovieMotionHumanBase.travel({
          facing: "entry", ...props.retreat, start: "start", end: "ready",
        }),
        work: [
          ...(peek === undefined ? [] : [AutoMovieMotionHumanTrunk.lean({
            toward: { type: "heading" as const, azimuth: peek.side === "left" ? 90 : -90 },
            angle: peek.degrees, share: "spine" as const, start: "ready", end: "relax",
          })]),
          handGoal({
            side: clutch.side, surface: "palm", align: "contact", touch: true,
            target: place(clutch.on, protector.performer), start: "ready", end: "relax",
          }),
          watching,
        ],
      }),
    ];
  }
}

/**
 * Sit back against a pull.
 *
 * @todo The compiler lacks the load of a grip on a cord or on another body. It then replaces
 *   the authored lean and depth, and the pull moves the other side of the cord by the same
 *   force.
 */
function pulling(
  { crouch, lean }: AutoMovieMotionHumanCollaboration.IPullingStance,
  start: string, ease: string, end: string,
): Operand[] {
  const window = { start, end, fall: { start: ease, end } };
  return [
    AutoMovieMotionHumanTrunk.crouch({
      depth: { type: "knee", degrees: crouch.kneeDegrees },
      pitch: crouch.pitchDegrees,
      ...window,
    }),
    AutoMovieMotionHumanTrunk.lean({
      toward: { type: "heading", azimuth: 180 },
      angle: lean,
      share: "ankles",
      ...window,
    }),
  ];
}

/** Turn toward a neighbour through a hand-over, the hips going over the near foot. */
function reaching(
  neighbour: string,
  reach: AutoMovieMotionHumanCollaboration.IBucketBrigade["reach"],
): Operand[] {
  const target = { type: "root", entity: neighbour } as const;
  const window = {
    start: "start",
    end: "end",
    rise: { start: "start", end: "contact" },
    fall: { start: "release", end: "end" },
  };
  return [
    AutoMovieMotionHumanTrunk.lean({
      toward: { type: "target", target },
      shift: reach.shiftMetres,
      share: "hips",
      ...window,
    }),
    AutoMovieMotionHumanTrunk.turn({
      by: { type: "target", target, most: reach.turnDegrees },
      share: "hips",
      ...window,
    }),
  ];
}
