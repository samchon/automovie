import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWardrobe,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { wardrobeCollar } from "./wardrobeCollar";
import { wardrobeFoot } from "../footwear/wardrobeFoot";
import { WARDROBE_GRIP_MISS } from "../apparel/hands/WARDROBE_GRIP_MISS";
import { wardrobeContact } from "../apparel/hands/wardrobeContact";
import { wardrobeTransferDuration } from "../apparel/hands/wardrobeTransferDuration";
import { wardrobeAffordanceFrame } from "../apparel/hands/wardrobeAffordanceFrame";
import { prepareWardrobeArm } from "../apparel/hands/prepareWardrobeArm";
import { prepareWardrobeArmGrip } from "../apparel/hands/prepareWardrobeArmGrip";
import { prepareWardrobeGrip } from "../apparel/hands/prepareWardrobeGrip";
import { prepareWardrobeHandPath } from "../apparel/hands/prepareWardrobeHandPath";
import { prepareWardrobeGripRoll } from "../apparel/hands/prepareWardrobeGripRoll";
import { prepareVerifyWardrobeGrip } from "../apparel/hands/prepareVerifyWardrobeGrip";
import { createWardrobeRefusal } from "../apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../apparel/hands/readWardrobeAffordance";
import { requireWardrobeSleeveMount } from "../apparel/hands/requireWardrobeSleeveMount";
import { wardrobeSleeve } from "./wardrobeSleeve";
import type { IWardrobeSleeve } from "./IWardrobeSleeve";
import { wardrobeZip } from "./wardrobeZip";

/*
 * Put coarse stage wearables onto or take them off a real performer.
 *
 * A previously held open-front jacket is carried into position while the other
 * hand passes into its named sleeve. It transfers from the grasping hand to the
 * chest. The remaining sleeve can be threaded, and either sleeve can be
 * cleared, with the pose on that same jacket. The zip moves with the hand on
 * its actual slider. Its travel is retained by the native prop drive. The
 * seated footwear modes reuse a chair and an opposite foot plant while
 * transferring the shell onto or out of the raised foot.
 *
 * Clegg et al. describe independent alignment and sleeve passage phases in
 * Animating Human Dressing (2015),
 * https://sites.cc.gatech.edu/gvu/people/faculty/greg.turk/paper_pages/2015_animating_human_dressing/index.html.
 * The jacket here uses explicit short openings and imposes staged rigid poses.
 */
export function wardrobe(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe>,
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanWardrobe = context.params;
  const side: AutoMovieHumanSide =
    params.kind === "jacketOn" ? (params.hand ?? "right") : params.side;
  let plan: IAutoMovieMotionHumanActionPlan;
  switch (params.kind) {
    case "jacketOn":
      plan = jacket(context, side);
      break;
    case "sleeveIn":
    case "sleeveOut":
      plan = thread(
        context,
        side,
        params.kind === "sleeveOut",
        params.held === true,
      );
      break;
    case "closeZip":
    case "openZip":
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        ...wardrobeZip(context, side, params.kind === "openZip"),
        ...METADATA,
      });
    case "footwearOn":
    case "footwearOff": {
      const hand: AutoMovieHumanSide = params.hand ?? opposite(side);
      plan = wardrobeFoot(context, side, hand, params.kind === "footwearOff");
      break;
    }
  }
  const motion = planHumanAction(plan, context);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...METADATA,
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wardrobe", length: motion.end, fixed: true, event: false },
      ],
    }),
    base: prepareHumanPlan(motion),
    parts: [],
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  });
}

const METADATA: Pick<
  IAutoMovieMotionHumanPrepared,
  "family" | "interrupts" | "accepts"
> = {
  family: "wardrobe",
  interrupts: {
    any: [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  },
  accepts: {
    sit: [
      { window: { start: "seated", end: 1 }, kind: "inertialize", entry: 0 },
    ],
    pickUp: [
      {
        window: { start: "lifted", end: 1 },
        kind: "inertialize",
        entry: 0,
        keep: ["grip"],
      },
    ],
  },
};

/*
 * Transport the held jacket and thread the free hand before attaching it.
 */
function jacket(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe>,
  hand: AutoMovieHumanSide,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(params.prop);
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    hand,
    params.prop,
  );
  const side: AutoMovieHumanSide = opposite(hand);
  if (heldIn(entry, side) !== undefined)
    throw createWardrobeRefusal(
      "side",
      side,
      "the hand entering the sleeve must be free",
    );
  const wear: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "wear",
    "socket",
  );
  const target: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareParent(wardrobeAffordanceFrame(wear))(
      wardrobeCollar(context),
    );
  const reach: IWardrobeSleeve = wardrobeSleeve(
    context,
    reader,
    target,
    side,
  );
  const kept: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareParent(held.frame)(target);
  const carrying: IAutoMovieRigidTransform = prepareWardrobeGrip(
    body,
    hand,
  )(entry.posture);
  const free: IAutoMovieRigidTransform = prepareWardrobeGrip(
    body,
    side,
  )(entry.posture);
  const arrival: number = wardrobeTransferDuration(carrying, kept);
  const across: number = wardrobeTransferDuration(reach.before, reach.after);
  const over: number = arrival + across;
  const finish: number = over + 0.28;
  const end: number = finish + wardrobeTransferDuration(kept, carrying);

  const holding: Path = prepareHolding(
    prepareWardrobeHandPath(carrying, kept),
    arrival,
    prepareWardrobeHandPath(kept, carrying),
    { start: finish, end },
  );

  // The free hand waits above the opening before the axial sleeve crossing.
  const inSleeve: Path = prepareCrossing(
    prepareWardrobeHandPath(free, reach.before),
    arrival,
    prepareWardrobeHandPath(reach.before, reach.after),
    across,
  );
  function baseAt(): IAutoMovieMotionHumanPosture {
    return entry.posture;
  }
  const knots: readonly number[] = [
    arrival,
    arrival + across * reach.passage,
    over,
    finish,
  ];
  const carry: ReturnType<typeof prepareWardrobeArm> =
    prepareWardrobeArm(body, baseAt, hand, holding, end, knots);
  const sleeve: ReturnType<typeof prepareWardrobeArm> =
    prepareWardrobeArm(body, baseAt, side, inSleeve, end, knots);
  function posture(t: number): IAutoMovieMotionHumanPosture {
    return sleeve(carry(entry.posture, t), t);
  }
  const carries: ReturnType<typeof prepareVerifyWardrobeGrip> =
    prepareVerifyWardrobeGrip(context, hand, WARDROBE_GRIP_MISS);
  const threads: ReturnType<typeof prepareVerifyWardrobeGrip> =
    prepareVerifyWardrobeGrip(context, side, WARDROBE_GRIP_MISS);
  carries(posture(arrival), kept);
  threads(posture(arrival), reach.before);
  threads(posture(over), reach.after);
  carries(posture(finish), kept);
  const roll: ReturnType<typeof prepareWardrobeGripRoll> =
    prepareWardrobeGripRoll(body, hand);
  const worn: number = finish / end;
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(context, end);
  return {
    ...base,
    events: [
      { name: "sleeveReady", time: arrival },
      {
        name: "sleeveOpening",
        time: (arrival + across * reach.passage),
      },
      { name: "sleeveClear", time: over },
      { name: "jacketWorn", time: finish },
      { name: "relax", time: end },
    ],
    hands: [hand, side],
    contacts: [
      ...base.contacts,
      {
        ...wardrobeContact(params.prop, hand, 0, worn),
        inHand: (
          ratio: number,
          grip?: IAutoMovieRigidTransform,
        ): IAutoMovieRigidTransform => {
          const t: number = ratio * finish;
          return roll(
            grip === undefined ? posture(t) : entry.posture,
            holding(t),
            t / arrival,
            grip,
          );
        },
      },
    ],
    wears: [{ prop: params.prop, bone: "chest", start: worn }],
    posture,
  };
}

/*
 * The grip that brings the jacket in, stays until the jacket is worn and
 * returns over the interval after it.
 */
function prepareHolding(
  bring: Path,
  arrival: number,
  back: Path,
  { start, end }: { start: number; end: number },
): Path {
  const returning: number = end - start;
  return (t: number): IAutoMovieRigidTransform =>
    t < start ? bring(t / arrival) : back((t - start) / returning);
}

/*
 * The grip that reaches the sleeve's near end and then passes through it.
 */
function prepareCrossing(
  approach: Path,
  arrival: number,
  pass: Path,
  across: number,
): Path {
  return (t: number): IAutoMovieRigidTransform =>
    t < arrival ? approach(t / arrival) : pass((t - arrival) / across);
}

/*
 * The grip at a second, or at a ratio of a path.
 */
type Path = (t: number) => IAutoMovieRigidTransform;

/*
 * The prop a hand holds at the entry.
 */
function heldIn(
  { holds }: Pick<IAutoMovieMotionHumanActionContext["entry"], "holds">,
  side: AutoMovieHumanSide,
): string | undefined {
  return side === "left" ? holds.left : holds.right;
}

/*
 * Pass a free hand through a sleeve on the staged jacket in either direction.
 */
function thread(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe>,
  side: AutoMovieHumanSide,
  reverse: boolean,
  held: boolean,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  if (heldIn(entry, side) !== undefined)
    throw createWardrobeRefusal(
      "side",
      side,
      "clear the selected hand before threading the sleeve",
    );
  const reader: IAutoMovieMotionHumanPropReader = context.prop(params.prop);
  const wear: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "wear",
    "socket",
  );
  // A jacket another performer holds open at this performer's collar is
  // where that hold puts it, its wear socket on the collar, so the wearer
  // threads without reading the holder, who reads the wearer (`coatPartner`).
  const socket: IAutoMovieRigidTransform = wardrobeAffordanceFrame(wear);
  const model: IAutoMovieRigidTransform = held
    ? AutoMovieEngineRigidTransform.prepareParent(socket)(
        wardrobeCollar(context),
      )
    : reader.frame(context.offset - 1e-6);
  const mounted: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(model)(socket);
  if (!held)
    requireWardrobeSleeveMount(
      params.prop,
      AutoMovieEngineVector3.distance(
        mounted.position,
        wardrobeCollar(context).position,
      ),
    );
  const { before, after, passage }: IWardrobeSleeve = wardrobeSleeve(
    context,
    reader,
    model,
    side,
  );
  const first: IAutoMovieRigidTransform = reverse ? after : before;
  const last: IAutoMovieRigidTransform = reverse ? before : after;
  const home: IAutoMovieRigidTransform = prepareWardrobeGrip(
    body,
    side,
  )(entry.posture);
  const prepare: number = wardrobeTransferDuration(home, first);
  const across: number = wardrobeTransferDuration(first, last);
  const finish: number = prepare + across;
  const total: number = finish + 0.18;
  // Through a jacket a partner holds open, the threaded arm has no further
  // part in the dressing (the partner's release puts the jacket on), so it
  // returns to the arm it entered with: a free-space transfer as long as the
  // reach (the retraction that closes a reach, McNeill 1992), on the same
  // planned trajectory, so it comes down clear of the body instead of being
  // blended back in joint space by the next action. A wearer dressing alone
  // keeps the threaded arm where it is for the next garment act (a zip, a
  // sleeve pulled out), which reaches on from there.
  const back: number = held ? wardrobeTransferDuration(last, home) : 0;
  const end: number = total + back;
  // A demand that leaves the arm out (`trajectoryArmGoal`, the arm on its
  // trajectory) takes no goal of it (`prepareWardrobeArmGrip`). The
  // hold's last second is the hold's own; after it the plan's goal is the
  // entry grip, the trajectory's return's end.
  const crossing: Path = prepareCrossing(
    prepareWardrobeHandPath(home, first),
    prepare,
    prepareWardrobeHandPath(first, last),
    across,
  );
  const place: ReturnType<typeof prepareWardrobeArmGrip> =
    prepareWardrobeArmGrip(body, side);
  const limb: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  function preparePosture(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    return channels !== undefined && !channels.includes(limb)
      ? (): IAutoMovieMotionHumanPosture => entry.posture
      : (t: number): IAutoMovieMotionHumanPosture =>
          place(entry.posture, t > total ? home : crossing(t));
  }
  const posture: IAutoMovieMotionHumanActionPlan.Read = preparePosture();
  const verify: ReturnType<typeof prepareVerifyWardrobeGrip> =
    prepareVerifyWardrobeGrip(context, side, WARDROBE_GRIP_MISS);
  verify(posture(prepare), first);
  verify(posture(finish), last);
  // The threading arm is laid as one trajectory over the hand's goal
  // (`trajectoryArmGoal`): the planner's reach to the sleeve's near end, then
  // the passage read at every second with branch and swivel continuity, in
  // place of a fresh fit at each second, where two nearly tied solutions
  // let one frame turn the hand over. The checks above read the goal.
  return trajectoryArmGoal({
    context,
    side,
    rest: prepareHumanArmAnglesAngles(side)(entry.pose),
    span: { start: 0, ready: prepare, relax: total, end },
    plan: {
      ...humanBaseUnder(context, end),
      events: [
        { name: "sleeveReady", time: prepare },
        {
          name: "sleeveOpening",
          time: (prepare + across * (reverse ? 1 - passage : passage)),
        },
        { name: "sleeveClear", time: finish },
        { name: "relax", time: total },
      ],
      hands: [side],
      posture,
      preparePosture,
    },
  });
}

/*
 * Use the unoccupied opposite limb.
 */
function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
