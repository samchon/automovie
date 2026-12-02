import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrutchStairs,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { crawl } from "../../floor/internal/crawl";
import { standQuietKey } from "../../compose/locomotion/standQuietKey";
import { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { HumanCrutchStairsRefuse } from "./HumanCrutchStairsRefuse";
import { prepareCarryCrutchHands } from "./carryCrutchHands";
import { crutchHeldLeg, prepareCrutchHeldLeg } from "./crutchHeldLeg";
import { crutchStairsFlight } from "./crutchStairsFlight";
import { prepareReadCrutchToePositions } from "./readCrutchToePositions";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareSupportContactPoints } from "../../compose/locomotion/supportContact";
import { prepareSupportContactOnFloors } from "../../compose/locomotion/supportContact";
import { planSupport } from "../../compose/locomotion/support";
import type { ISupportTrajectoryTrajectory } from "../../compose/locomotion/supportTrajectory";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";

/*
 * Climbing stairs on two crutches: "up with the good, down with the bad"
 * (HealthLinkBC, Using crutches). The hands take the handgrips on both feet,
 * then the injured leg is held off the steps (`HELD`), its foot first lifted
 * clear over its place (`crutchHeldLeg`). Going up, each step first sets the
 * sound foot down on the next tread while the crutches stay planted
 * (`footUp<n>`), then lifts both crutches up and over the nosing onto that
 * tread (`crutchUp<n>`); going down, each step first moves both crutches over
 * and down onto the next tread (`crutchDown<n>`), then sets the sound foot down
 * beside them (`footDown<n>`). A foot's ball and a crutch's tip come down `ON`
 * of the tread back from its front edge. The flight starts at the floor the
 * body and the crutches enter on, so a descent is staged on its top landing and
 * never below the floor plane. The flight's riser and tread are bounded as the
 * climb bounds them (`climbStairsFlight`: a riser above 0.35 of the hip height,
 * a tread shorter than 0.6 of the foot, refused), since the climb is the sound
 * leg's single step-up or step-down. The crutch props share the climb's clock
 * (`track`), so the scene's crutches and the body read one trajectory: the hands
 * hold their grips where each crutch stands at every support key and ride its
 * move between them (`carryCrutchHands`), and the injured leg is raised by the
 * instant the first step's foot lifts.
 */
export const HumanCrutchStairs: IAutoMovieMotionHumanCrutchStairs.ILaw = {
  name: "crutchStairs",
  interrupts: {},

  track: (
    start: IAutoMovieRigidTransform,
    params: IAutoMovieMotionHumanCrutchStairs,
    offset: number = 0,
  ): ((t: number) => IAutoMovieRigidTransform) => {
    const climb: crutchStairsFlight.IClimb = crutchStairsFlight.resolve(
      params,
      undefined,
      undefined,
    );
    const frameAt: (t: number) => IAutoMovieRigidTransform =
      crutchStairsFlight.prepareFrameAt(climb, start);
    return (t: number): IAutoMovieRigidTransform => frameAt(t - offset);
  },

  plan: (
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrutchStairs>,
  ): IAutoMovieMotionHumanActionPlan => {
    const { params, body }: typeof context = context;
    const climb: crutchStairsFlight.IClimb = crutchStairsFlight.resolve(
      params,
      body.measure.hipHeight,
      body.measure.footLength,
    );
    const injured: AutoMovieHumanSide = params.injured ?? "left";
    const sound: AutoMovieHumanSide = injured === "left" ? "right" : "left";
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;

    // The floor the body stands on at entry, the height of its sound sole. A
    // bearing foot above the floor plane is placed by its toes' joint
    // (`prepareSupportContactForm`), so a raised surface's target stands that
    // joint's height above the surface; on the floor plane the foot bears by
    // its own sole.
    const standing: IAutoMovieMotionHumanEntryState["feet"][AutoMovieHumanSide] =
      context.entry.feet[sound];
    const ground: number = prepareHumanFootPoint(body, sound, "sole")({
      ankle: standing.ankle,
      rotation: standing.rotation,
    }).y;
    const joint: number =
      prepareSupportContactPoints(body, [
        { contact: { part: `${sound}Foot`, kind: "bear" }, at: null },
      ])(entry)[0]!.y - ground;
    function surface(
      point: IAutoMovieVector3,
      height: number,
    ): IAutoMovieVector3 {
      return {
        ...point,
        y: height <= HUMAN_FOOT_BEARING ? 0 : height + joint,
      };
    }
    for (const side of ["left", "right"] as const) {
      const subject: string = side === "left" ? params.left : params.right;
      const affordances: readonly IAutoMovieAffordance[] =
        context.prop(subject).prop.affordances ?? [];
      if (
        !["grip", "tip"].every((id: string): boolean =>
          affordances.some((a: IAutoMovieAffordance): boolean => a.id === id),
        )
      )
        HumanCrutchStairsRefuse(
          side,
          subject,
          "a crutch declares a grip and a tip",
        );
      if (
        Math.abs(
          context.prop(subject).frame(context.offset).position.y - ground,
        ) > 0.01
      )
        HumanCrutchStairsRefuse(
          side,
          subject,
          "the crutch does not start on its tip on the floor",
        );
    }
    function hand(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanSupport.IContact {
      return {
        part: `${side}Hand`,
        kind: "grip",
        target: {
          kind: "prop",
          subject: side === "left" ? params.left : params.right,
          point: "grip",
        },
      };
    }
    const forward: IAutoMovieVector3 = {
      x: Math.sin((entry.yaw * Math.PI) / 180),
      y: 0,
      z: Math.cos((entry.yaw * Math.PI) / 180),
    };
    const [left, right]: IAutoMovieVector3[] = prepareSupportContactOnFloors(
      body,
      ["leftFoot", "rightFoot"],
    )(entry);
    const floor: IAutoMovieVector3 = sound === "left" ? left! : right!;
    // The sound foot's ball sits a quarter of the foot behind the toes.
    function ball(k: number): IAutoMovieMotionHumanSupport.IContact {
      const offset: IAutoMovieVector3 = crutchStairsFlight.level(climb, k);
      const ahead: number =
        k === 0 ? 0 : offset.z + 0.25 * body.measure.footLength;
      return {
        part: `${sound}Foot`,
        kind: "bear",
        target: {
          kind: "point",
          frame: "world",
          at: surface(
            AutoMovieEngineVector3.add(
              floor,
              AutoMovieEngineVector3.scale(forward, ahead),
            ),
            ground + offset.y,
          ),
          normal: UP,
        },
      };
    }
    const prefer: IAutoMovieMotionHumanSupport.IStance["prefer"] =
      standQuietKey(body);
    const stances: IAutoMovieMotionHumanSupport.IStance[] = [
      {
        contacts: [
          {
            part: "leftFoot",
            kind: "bear",
            target: {
              kind: "point",
              frame: "world",
              at: surface(left!, ground),
              normal: UP,
            },
          },
          {
            part: "rightFoot",
            kind: "bear",
            target: {
              kind: "point",
              frame: "world",
              at: surface(right!, ground),
              normal: UP,
            },
          },
          hand("left"),
          hand("right"),
        ],
        duration: climb.ready,
        event: "crutchReady",
        prefer,
      },
    ];
    const name: string = climb.sign > 0 ? "Up" : "Down";
    for (let i: number = 0; i < climb.moves.length; ++i) {
      const footFirst: IAutoMovieMotionHumanSupport.IStance = {
        contacts: [ball(i + 1), hand("left"), hand("right")],
        duration: climb.step / 2,
        event: `foot${name}${i + 1}`,
        prefer,
        // Going up, the first step leaves the injured foot with the floor:
        // it is held off from the hands' bearing on, so the sound foot steps
        // on the crutches alone, never on a foot that has already lifted.
        ...(climb.sign > 0 && i === 0
          ? { free: [`${injured}Foot` as const] }
          : {}),
      };
      function crutchFirst(k: number): IAutoMovieMotionHumanSupport.IStance {
        return {
          contacts: [ball(k), hand("left"), hand("right")],
          duration: climb.step / 2,
          event: `crutch${name}${i + 1}`,
          prefer,
        };
      }
      if (climb.sign > 0) stances.push(footFirst, crutchFirst(i + 1));
      else stances.push(crutchFirst(i), footFirst);
    }
    // The sound foot stands flat on each raised tread, its heel level, so it
    // stays still while the crutches move instead of rocking about its toes'
    // joint, the only point a raised foot target places; on the floor plane
    // the foot already bears flat on its sole.
    // A step between treads lifts the toes' joint straight up a stepping
    // limb's rise (`crawl.LIFT`) above the higher tread, carries it level and
    // sets it straight down (`supportTrajectory`'s toe trajectory between the
    // waypoints), so the sole leaves and meets each tread vertically and never
    // travels within its bearing height; a joint-space swing between the keys
    // slid it while the root moved.
    function toesAt(point: IAutoMovieVector3): number {
      return point.y > HUMAN_FOOT_BEARING ? point.y : point.y + joint;
    }
    const via: NonNullable<ISupportTrajectoryTrajectory["via"]> = (
      previous: IAutoMovieMotionHumanSupport.IContact,
      next: IAutoMovieMotionHumanSupport.IContact,
    ): readonly IAutoMovieVector3[] | undefined => {
      if (
        previous.part !== `${sound}Foot` ||
        next.part !== `${sound}Foot` ||
        previous.target === undefined ||
        previous.target === "on" ||
        previous.target.kind !== "point" ||
        next.target === undefined ||
        next.target === "on" ||
        next.target.kind !== "point"
      )
        return undefined;
      const from: IAutoMovieVector3 = previous.target.at;
      const to: IAutoMovieVector3 = next.target.at;
      // A foot named again where it stands does not step.
      if (AutoMovieEngineVector3.distance(from, to) <= HUMAN_FOOT_BEARING)
        return undefined;
      const height: number = Math.max(toesAt(from), toesAt(to)) + crawl.LIFT;
      return [
        { ...from, y: height },
        { ...to, y: height },
      ];
    };
    const plan: IAutoMovieMotionHumanActionPlan = planSupport(
      { ...context, params: { stances } },
      {
        via,
        level: (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
          contact.part === `${sound}Foot` &&
          contact.target !== undefined &&
          contact.target !== "on" &&
          contact.target.kind === "point" &&
          contact.target.at.y > HUMAN_FOOT_BEARING,
      },
    );

    // The support keys hold each hand on its grip where the crutch stands at
    // that key; between the keys of a crutch move the crutch goes up and over
    // the nosing (or over and down), so each hand is carried by the grip's
    // offset from the support's minimum-jerk chord between the two keys.
    function prepareGripAt(
      side: AutoMovieHumanSide,
    ): (t: number) => IAutoMovieVector3 {
      const read: ReturnType<typeof context.prop> = context.prop(
        side === "left" ? params.left : params.right,
      );
      const staged: IAutoMovieRigidTransform = read.frame(context.offset);
      const grip: IAutoMovieAffordance = (read.prop.affordances ?? []).find(
        (a: IAutoMovieAffordance): boolean => a.id === "grip",
      )!;
      const frameAt: (t: number) => IAutoMovieRigidTransform =
        crutchStairsFlight.prepareFrameAt(climb, staged);
      return (t: number): IAutoMovieVector3 => {
        const frame: IAutoMovieRigidTransform = frameAt(t);
        return AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            grip.frame.translation,
          ),
        );
      };
    }
    const grips: Record<AutoMovieHumanSide, (t: number) => IAutoMovieVector3> =
      { left: prepareGripAt("left"), right: prepareGripAt("right") };
    // Where each move's own grips stand at its two ends, which only the climb
    // fixes, as the chord between them.
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const chords: Record<
      AutoMovieHumanSide,
      readonly (readonly [
        crutchStairsFlight.IMove,
        (ratio: number) => IAutoMovieVector3,
      ])[]
    > = {
      left: climb.moves.map(
        (
          m: crutchStairsFlight.IMove,
        ): readonly [
          crutchStairsFlight.IMove,
          (ratio: number) => IAutoMovieVector3,
        ] => [
          m,
          AutoMovieEngineVector3.prepareLerp(
            grips.left(m.start),
            grips.left(m.end),
          ),
        ],
      ),
      right: climb.moves.map(
        (
          m: crutchStairsFlight.IMove,
        ): readonly [
          crutchStairsFlight.IMove,
          (ratio: number) => IAutoMovieVector3,
        ] => [
          m,
          AutoMovieEngineVector3.prepareLerp(
            grips.right(m.start),
            grips.right(m.end),
          ),
        ],
      ),
    };
    const began: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        climb.moves.length,
        (i: number): number => climb.moves[i]!.start,
      );
    function offset(t: number, side: AutoMovieHumanSide): IAutoMovieVector3 {
      // `crutchStairsFlight.resolve` lists the moves in order of `start`, each
      // ending before the next begins (going up a move's end is a half step
      // before the next one's start, going down the same), so the last move
      // that has begun is the only one that can hold `t`. At `start` the
      // chord's start is the grip itself and the offset is zero, as it was
      // outside the open move.
      const index: number = began(t) - 1;
      const [move, chord]: readonly [
        crutchStairsFlight.IMove | undefined,
        ((ratio: number) => IAutoMovieVector3) | undefined,
      ] = chords[side][index] ?? [undefined, undefined];
      if (move === undefined || t >= move.end) return STILL;
      return AutoMovieEngineVector3.subtract(
        grips[side](t),
        chord!(share((t - move.start) / (move.end - move.start))),
      );
    }

    // The injured leg held off the steps once the hands bear, raised by the
    // instant the first step's foot leaves its place: a support step lifts at
    // a third of its move (`supportStep`), the move being half a step.
    const lifted: number = climb.ready;
    // The sound foot's set-downs, action seconds, and each one's settle: a
    // support step's lift at a third of its half-step move (`supportStep`),
    // the same timing that raises the held leg.
    const bears: readonly number[] = plan.events
      .filter((e: IAutoMovieMotionEvent): boolean => e.name.startsWith("bear"))
      .map((e: IAutoMovieMotionEvent): number => e.ratio * plan.end)
      .sort((a: number, b: number): number => a - b);
    const settle: number = climb.step / 2 / 3;
    // The treads that stood a foot has arrived at, by the second its plant
    // window opens.
    const arrived: (t: number) => number =
      crutchStairsFlight.prepareArrived(climb);
    // The flight's profile along its climb, which the held leg clears and
    // each foot's lock stands on.
    const flight: crutchHeldLeg.IStairs = {
      origin: AutoMovieEngineVector3.add(
        floor,
        AutoMovieEngineVector3.scale(forward, 0.25 * body.measure.footLength),
      ),
      forward,
      steps: crutchStairsFlight.profile(climb, ground),
    };
    const hold: ReturnType<typeof prepareCrutchHeldLeg> = prepareCrutchHeldLeg({
      body,
      side: injured,
      lifted,
      held: lifted + climb.step / 2 / 3,
      hip: HELD.hip,
      knee: HELD.knee,
      read: plan.posture,
      stairs: flight,
      knots: bears.flatMap((at: number): number[] => [at, at + settle]),
    });
    const carryHands: ReturnType<typeof prepareCarryCrutchHands> =
      prepareCarryCrutchHands();
    const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
      t,
      channels,
      projection,
    ): IAutoMovieMotionHumanPosture =>
      hold(
        carryHands(
          plan.posture(t, channels, projection),
          (side: AutoMovieHumanSide): IAutoMovieVector3 => offset(t, side),
        ),
        t,
      );
    // The law's intent: the injured foot bears only until it lifts; the
    // sound foot bears on the tread it stands on.
    const declared: IAutoMovieMotionHumanContactWindow[] =
      plan.contacts.flatMap(
        (
          w: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow[] =>
          w.part === `${injured}Foot`
            ? w.start * plan.end >= lifted
              ? []
              : [{ ...w, end: Math.min(w.end, lifted / plan.end) }]
            : w.part === `${sound}Foot`
              ? [
                  {
                    ...w,
                    support: {
                      kind: "ground",
                      height:
                        ground +
                        climb.sign *
                          climb.riser *
                          arrived(w.start * plan.end),
                    },
                  },
                ]
              : [w],
      );

    // The feet bear where their planned toes stand still on the static
    // treads (`HumanContactWindow.fromPath`), on the support the intent
    // names.
    const stepAhead: (distance: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        flight.steps.length,
        (i: number): number => flight.steps[i]!.from,
      );
    const toesOf: ReturnType<typeof prepareReadCrutchToePositions> =
      prepareReadCrutchToePositions(body);
    const feet: HumanContactWindow.IContacts = HumanContactWindow.fromPath({
      windows: declared,
      end: plan.end,
      // A toe joint stands at least its height above its sole over the
      // flight's level beneath it (`HumanContactWindow.IPath.floor`).
      floor: (_: HumanContactWindow.Foot, toe: IAutoMovieVector3): number => {
        const ahead: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(toe, flight.origin),
          flight.forward,
        );
        // The last step the toe has reached, the floor before the first.
        const reached: number = stepAhead(ahead) - 1;
        return (reached < 0 ? ground : flight.steps[reached]!.height) + joint;
      },
      toes: (t: number): HumanContactWindow.Toes => toesOf(posture(t)),
    });
    // Each foot held where its contact locks it (`HumanContactWindow.locked`).
    const lock: ReturnType<typeof HumanContactWindow.prepareLocked> =
      HumanContactWindow.prepareLocked(feet, plan.end);
    const shown: IAutoMovieMotionHumanActionPlan["posture"] = (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture =>
      lock(posture(t, channels, projection), t);
    return {
      ...plan,
      posture: shown,
      yields: ["head"],
      contacts: [
        ...feet.windows,
        ...(["left", "right"] as const).map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
            part: `${side}Hand`,
            kind: "grip",
            start: 0,
            end: 1,
            support: {
              kind: "prop",
              subject: side === "left" ? params.left : params.right,
              carries: false,
            },
          }),
        ),
      ],
      events: [...plan.events].sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.ratio - b.ratio,
      ),
    };
  },
};

/*
 * World vertical.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * No offset: a planted crutch's grip lies on the support trajectory.
 */
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The hip's and knee's flexion that hold the injured foot off the steps,
 * degrees: the crutch walk's three-point gait's.
 */
const HELD: Readonly<Record<LegJoint, number>> = { hip: 30, knee: 80 };

/*
 * The two joints a held leg sets.
 */
type LegJoint = "hip" | "knee";
