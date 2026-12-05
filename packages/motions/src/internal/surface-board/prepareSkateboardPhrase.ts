import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanActionPlan,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
  IAutoMovieQuaternion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
} from "@automovie/interface";
import type { ISurfaceBoardDeck } from "./ISurfaceBoardDeck";
import { prepareSurfaceBoardDeck } from "./prepareSurfaceBoardDeck";
import { refuseSurfaceBoard } from "./refuseSurfaceBoard";
import { SKATEBOARD_PHASES } from "./SKATEBOARD_PHASES";
import { readSurfaceBoardLocalPoint } from "./readSurfaceBoardLocalPoint";
import { SKATEBOARD_WHEELS } from "./SKATEBOARD_WHEELS";
import { readSurfaceBoardWorldPoint } from "./readSurfaceBoardWorldPoint";
import { SURFACE_BOARD_CONTACT_GAP } from "./SURFACE_BOARD_CONTACT_GAP";
import { SKATEBOARD_PUSH_MARGIN } from "./SKATEBOARD_PUSH_MARGIN";
import { readSurfaceBoardHeading } from "./readSurfaceBoardHeading";
import { plantSurfaceBoardContact } from "./plantSurfaceBoardContact";
import { prepareSurfaceBoardEase } from "./prepareSurfaceBoardEase";
import { SKATEBOARD_TOE_CLEARANCE } from "./SKATEBOARD_TOE_CLEARANCE";
import { prepareSurfaceBoardAnkle } from "./prepareSurfaceBoardAnkle";
import { SKATEBOARD_TAKEOFF_TOE_LIFT } from "./SKATEBOARD_TAKEOFF_TOE_LIFT";
import { SKATEBOARD_LOAD_DROP } from "./SKATEBOARD_LOAD_DROP";
import { SKATEBOARD_ABSORB_DROP } from "./SKATEBOARD_ABSORB_DROP";
import { SKATEBOARD_PUSH_DROP } from "./SKATEBOARD_PUSH_DROP";
import { prepareStandingLegs } from "../foot-support/prepareStandingLegs";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { prepareOf as humanSupportCarryPrepareOf } from "../carrier-support/human-support-carry/prepareOf";
import { posture as humanSupportCarryPosture } from "../carrier-support/human-support-carry/posture";

/**
 * Plan a street push and an authored ollie.
 *
 * Follow the tail strike, flight and landing on the film clock. Frederick
 * et al. measured launch and landing ground reactions. Nakashima et al.
 * studied when the board and feet separate.
 * https://pubmed.ncbi.nlm.nih.gov/16760565/
 * https://www.jstage.jst.go.jp/article/mej/8/5/8_21-00230/_article
 *
 * Return a carried pose with deck and world support windows. Refuse an
 * infeasible entry, deck or authored floor contact.
 */
export function prepareSkateboardPhrase(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISkateboardPhraseParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const end: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const lead: AutoMovieHumanSide = params.lead;
  const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const leadFoot: IAutoMovieMotionHumanContactWindow["part"] =
    lead === "left" ? "leftFoot" : "rightFoot";
  const pushFoot: IAutoMovieMotionHumanContactWindow["part"] =
    other === "left" ? "leftFoot" : "rightFoot";
  const ground: number = params.ground ?? 0;
  const board: ISurfaceBoardDeck = prepareSurfaceBoardDeck(
    context,
    params.on,
  );
  if (lead !== "left" && lead !== "right")
    refuseSurfaceBoard(
      params.on,
      "a floor elevation and a leading foot are required",
    );
  const phases: typeof SKATEBOARD_PHASES =
    SKATEBOARD_PHASES;
  const frame = (ratio: number): IAutoMovieRigidTransform =>
    board.at(end * ratio);
  const initial: IAutoMovieRigidTransform = frame(0);
  const start: IAutoMovieMotionHumanPosture = entry.posture;
  function entryFoot(
    side: AutoMovieHumanSide,
    named: IAutoMovieMotionHumanContactWindow["part"],
    foot: IAutoMovieMotionHumanEntryState.IFoot,
  ): IAutoMovieVector3 {
    if (
      !entry.supports.some(
        ({ part, support }: (typeof entry.supports)[number]): boolean =>
          part === named &&
          support.kind === "prop" &&
          support.subject === params.on,
      )
    )
      return refuseSurfaceBoard(
        params.on,
        "each foot must start on the skateboard",
      );
    const sole: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "sole",
    )();
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineQuaternion.rotateVector(foot.rotation, sole),
    );
    const local: IAutoMovieVector3 = readSurfaceBoardLocalPoint(
      initial,
      contact,
    );
    // A preceding prop support can bear at the ball or heel. Start from
    // the displayed sole, then settle the whole sole onto the deck.
    const footDepth: number = Math.abs(sole.y);
    if (Math.abs(local.y - board.centre.y) > footDepth)
      refuseSurfaceBoard(
        side,
        "the entered foot is too far from the deck to settle",
      );
    return local;
  }
  const enteredFront: IAutoMovieVector3 = entryFoot(
    lead,
    leadFoot,
    lead === "left" ? entry.feet.left : entry.feet.right,
  );
  const enteredRear: IAutoMovieVector3 = entryFoot(
    other,
    pushFoot,
    other === "left" ? entry.feet.left : entry.feet.right,
  );
  const front: IAutoMovieVector3 = { ...enteredFront, y: board.centre.y };
  const behind: IAutoMovieVector3 = { ...enteredRear, y: board.centre.y };
  board.plant(front, leadFoot);
  board.plant(behind, pushFoot);
  const rear: IAutoMovieVector3 = board.site("rearStance", "surface");
  const tail: IAutoMovieVector3 = board.site("tailStance", "surface");
  const strike: IAutoMovieVector3 = board.site("tailStrike", "ledge");
  const wheels: readonly IAutoMovieVector3[] =
    SKATEBOARD_WHEELS.map((wheel: string): IAutoMovieVector3 =>
      board.site(wheel, "ledge"),
    );
  board.plant(rear, "rearStance");
  board.plant(tail, "tailStance");

  function prepareCheckGround(
    sites: readonly IAutoMovieVector3[],
    name: string,
  ): (ratio: number) => void {
    return (ratio: number): void => {
      const placement: IAutoMovieRigidTransform = frame(ratio);
      if (
        sites.some(
          (site: IAutoMovieVector3): boolean =>
            Math.abs(
              readSurfaceBoardWorldPoint(placement, site).y - ground,
            ) > SURFACE_BOARD_CONTACT_GAP,
        )
      )
        refuseSurfaceBoard(
          name,
          "the authored board misses the named street plane",
        );
    };
  }
  const checkWheels: (ratio: number) => void = prepareCheckGround(
    wheels,
    "wheels",
  );
  for (const ratio of [0, phases.push, phases.recover, phases.stance])
    checkWheels(ratio);
  prepareCheckGround([strike], "tailStrike")(phases.tail);
  prepareCheckGround(wheels, "landing wheels")(phases.land);
  const top: IAutoMovieRigidTransform = frame(phases.apex);
  if (
    [...wheels, strike].some(
      (site: IAutoMovieVector3): boolean =>
        readSurfaceBoardWorldPoint(top, site).y <=
        ground + SURFACE_BOARD_CONTACT_GAP,
    )
  )
    refuseSurfaceBoard(
      params.on,
      "the board has no unsupported aerial phase",
    );

  // A push plants beside the deck while the other foot travels with it.
  const outside: number = other === "left" ? 1 : -1;
  const footLength: number = AutoMovieEngineVector3.distance(
    prepareHumanFootOffset(body, other, "heel")(),
    prepareHumanFootOffset(body, other, "toe")(),
  );
  const pushDeck: IAutoMovieVector3 = {
    x:
      board.centre.x +
      outside *
        (board.width / 2 +
          SKATEBOARD_PUSH_MARGIN * footLength),
    y: rear.y,
    z: rear.z,
  };
  const pushFrame: IAutoMovieRigidTransform = frame(phases.push);
  const pushPoint: IAutoMovieVector3 = {
    ...readSurfaceBoardWorldPoint(pushFrame, pushDeck),
    y: ground,
  };
  const initialInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    initial.rotation,
  );
  function prepareBoardRotation(
    side: AutoMovieHumanSide,
  ): (placement: IAutoMovieRigidTransform) => IAutoMovieQuaternion {
    const entered: IAutoMovieQuaternion = entry.feet[side].rotation;
    return (placement: IAutoMovieRigidTransform): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(placement.rotation, initialInverse),
        entered,
      );
  }
  const boardLeft: (placement: IAutoMovieRigidTransform) => IAutoMovieQuaternion =
    prepareBoardRotation("left");
  const boardRight: (placement: IAutoMovieRigidTransform) => IAutoMovieQuaternion =
    prepareBoardRotation("right");
  const pushRotation: IAutoMovieQuaternion = HumanFootRotation(
    readSurfaceBoardHeading(
      (other === "left" ? boardLeft : boardRight)(pushFrame),
    ),
    0,
  );
  const support: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: params.on,
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    plantSurfaceBoardContact(
      leadFoot,
      phases.settle,
      phases.lift,
      support,
    ),
    plantSurfaceBoardContact(
      pushFoot,
      phases.settle,
      phases.step,
      support,
    ),
    plantSurfaceBoardContact(pushFoot, phases.push, phases.recover, {
      kind: "ground",
      height: ground,
    }),
    plantSurfaceBoardContact(
      pushFoot,
      phases.stance,
      phases.load,
      support,
    ),
    plantSurfaceBoardContact(pushFoot, phases.pop, phases.lift, support),
    plantSurfaceBoardContact(leadFoot, phases.land, 1, support),
    plantSurfaceBoardContact(pushFoot, phases.land, 1, support),
  ];
  const lowerForPush: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();

  // The eases of the phrase's phase ratios.
  const lifting: (ratio: number) => number = prepareSurfaceBoardEase(
    phases.lift,
    phases.apex,
  );
  const falling: (ratio: number) => number = prepareSurfaceBoardEase(
    phases.apex,
    phases.land,
  );
  const settling: (ratio: number) => number = prepareSurfaceBoardEase(
    0,
    phases.settle,
  );
  const tailing: (ratio: number) => number = prepareSurfaceBoardEase(
    phases.load,
    phases.pop,
  );
  const stepping: (ratio: number) => number = prepareSurfaceBoardEase(
    phases.step,
    phases.push,
  );
  const recovering: (ratio: number) => number =
    prepareSurfaceBoardEase(phases.recover, phases.stance);
  const shifting: (ratio: number) => number = prepareSurfaceBoardEase(
    phases.lift,
    phases.land,
  );
  const popping: (ratio: number) => number = prepareSurfaceBoardEase(
    phases.stance,
    phases.pop,
  );
  const landing: (ratio: number) => number = prepareSurfaceBoardEase(
    phases.land,
    phases.absorb,
  );
  const absorbing: (ratio: number) => number =
    prepareSurfaceBoardEase(phases.absorb, 1);
  const toeClearance: number =
    SKATEBOARD_TOE_CLEARANCE * footLength;
  const carry: ReturnType<typeof humanSupportCarryPrepareOf> =
    humanSupportCarryPrepareOf(frame(0), frame);
  const ankleLeft: ReturnType<typeof prepareSurfaceBoardAnkle> =
    prepareSurfaceBoardAnkle(body, "left");
  const ankleRight: ReturnType<typeof prepareSurfaceBoardAnkle> =
    prepareSurfaceBoardAnkle(body, "right");
  const tailed: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(rear, tail);
  const rested: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(enteredRear, behind);
  const legsOf: ReturnType<typeof prepareStandingLegs> =
    prepareStandingLegs(body);

  function posture(t: number): IAutoMovieMotionHumanPosture {
    const ratio: number = Math.max(0, Math.min(1, t / end));
    const placed: IAutoMovieRigidTransform = frame(ratio);
    function at(point: IAutoMovieVector3): IAutoMovieVector3 {
      return readSurfaceBoardWorldPoint(placed, point);
    }
    const moving: IAutoMovieMotionHumanPosture = humanSupportCarryPosture(
      carry(ratio, placed),
      start,
    );

    const takeoff: number = lifting(ratio) - falling(ratio);
    const settled: number = settling(ratio);
    const tailFoot: IAutoMovieVector3 = tailed(tailing(ratio));
    const leadsLeft: boolean = lead === "left";
    const leadPoint: IAutoMovieVector3 = at({
      ...front,
      y:
        enteredFront.y +
        settled * (front.y - enteredFront.y) +
        toeClearance * takeoff,
    });

    const departure: number = stepping(ratio);
    const recovery: number = recovering(ratio);
    const inStreet: number = departure - recovery;
    const shiftBack: number = shifting(ratio);
    const swung: IAutoMovieVector3 =
      ratio < phases.push
        ? AutoMovieEngineVector3.prepareLerp(
            at(rested(settled)),
            pushPoint,
          )(departure)
        : AutoMovieEngineVector3.prepareLerp(
            at(AutoMovieEngineVector3.prepareLerp(tailFoot, rear)(shiftBack)),
            pushPoint,
          )(inStreet);
    const pushed: IAutoMovieVector3 = {
      ...swung,
      y:
        swung.y +
        toeClearance *
          (Math.sin(Math.PI * departure) +
            Math.sin(Math.PI * recovery) +
            SKATEBOARD_TAKEOFF_TOE_LIFT * takeoff),
    };
    const leadRotation: IAutoMovieQuaternion = (
      leadsLeft ? boardLeft : boardRight
    )(placed);
    const pushedRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
        (leadsLeft ? boardRight : boardLeft)(placed),
        pushRotation,
      )(inStreet);

    // Compression prepares the pop and absorbs the landing. Let the
    // authored board carry the travel and keep the weight shift in the knees.
    const compression: number = popping(ratio) - lifting(ratio);
    const absorption: number = landing(ratio) - absorbing(ratio);
    const balance: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      moving.root,
      AutoMovieEngineVector3.prepareLerp(leadPoint, pushPoint)(0.5),
    )(inStreet);
    const root: IAutoMovieVector3 = {
      ...balance,
      y:
        moving.root.y -
        body.measure.thigh *
          (SKATEBOARD_LOAD_DROP * compression +
            SKATEBOARD_ABSORB_DROP * absorption +
            SKATEBOARD_PUSH_DROP * inStreet) +
        toeClearance * takeoff,
    };
    const leadGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = (
      leadsLeft ? ankleLeft : ankleRight
    )(leadPoint, leadRotation, false);
    const pushGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = (
      leadsLeft ? ankleRight : ankleLeft
    )(pushed, pushedRotation, false);
    const leftGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = leadsLeft
      ? leadGoal
      : pushGoal;
    const rightGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = leadsLeft
      ? pushGoal
      : leadGoal;
    // Fit the stance before solving its knees. At the ground plant the
    // full drop follows the body's measured two-leg reach. Ease it through
    // the unplanted approach and return so the pelvis can follow both feet.
    if (inStreet > 0) {
      const lowered: IAutoMovieMotionHumanPosture = lowerForPush({
        ...moving,
        root,
        limbs: {
          leftLeg: { ...leftGoal, bend: root, planted: true },
          rightLeg: { ...rightGoal, bend: root, planted: true },
        },
      });
      root.y += inStreet * (lowered.root.y - root.y);
    }
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = legsOf(moving.yaw)(
      root,
      {
        left: leftGoal.point,
        right: rightGoal.point,
      },
    );
    // Interior windows are half-open. The board still bears both feet at
    // the terminal pose, where the final landing windows end together.
    const planted = (part: "leftFoot" | "rightFoot"): boolean =>
      contacts.some(
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          window.part === part && window.start <= ratio &&
          (ratio < window.end || (ratio === 1 && window.end === 1)),
      );
    limbs.leftLeg = {
      ...limbs.leftLeg!,
      ...leftGoal,
      planted: planted("leftFoot"),
    };
    limbs.rightLeg = {
      ...limbs.rightLeg!,
      ...rightGoal,
      planted: planted("rightFoot"),
    };
    return { ...moving, root, limbs: { ...moving.limbs, ...limbs } };
  }
  return {
    end: end,
    events: Object.entries(phases).map(
      ([name, share]: [string, number]): IAutoMovieMotionEvent => ({
        name,
        time: share * end,
      }),
    ),
    contacts,
    physicalWindow: null,
    posture,
  };
}
