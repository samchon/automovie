import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanWardrobe, AutoMovieHumanSide, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPropReader, IAutoMovieMotionHumanHeld, IAutoMovieAffordance, IAutoMovieRigidTransform, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { motionHumanHeld } from "../../compose/motionHumanHeld";
import { wardrobeCollar } from "../wardrobeCollar";
import { WARDROBE_GRIP_MISS } from "../../apparel/hands/WARDROBE_GRIP_MISS";
import { wardrobeContact } from "../../apparel/hands/wardrobeContact";
import { wardrobeTransferDuration } from "../../apparel/hands/wardrobeTransferDuration";
import { wardrobeAffordanceFrame } from "../../apparel/hands/wardrobeAffordanceFrame";
import { prepareWardrobeArm } from "../../apparel/hands/prepareWardrobeArm";
import { prepareWardrobeGrip } from "../../apparel/hands/prepareWardrobeGrip";
import { prepareWardrobeHandPath } from "../../apparel/hands/prepareWardrobeHandPath";
import { prepareWardrobeGripRoll } from "../../apparel/hands/prepareWardrobeGripRoll";
import { prepareVerifyWardrobeGrip } from "../../apparel/hands/prepareVerifyWardrobeGrip";
import { createWardrobeRefusal } from "../../apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../../apparel/hands/readWardrobeAffordance";
import { wardrobeSleeve } from "../wardrobeSleeve";
import type { IWardrobeSleeve } from "../IWardrobeSleeve";

import type { Path } from "./Path";
import { heldIn } from "./heldIn";
import { opposite } from "./opposite";
import { prepareCrossing } from "./prepareCrossing";
import { prepareHolding } from "./prepareHolding";

/**
 * Transport the held jacket and thread the free hand before attaching it.
 */
export function jacket(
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
