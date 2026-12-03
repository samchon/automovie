import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

import { HumanCarriedDrag } from "./HumanCarriedDrag";

/*
 * The named carries' table data (`HumanCarried.CARRIES`) and the constants
 * it is built from.
 */
export namespace HumanCarriedData {
  /*
   * A shoulder ride's legs: hip flexion, knee flexion and hip abduction, degrees
   * (provisional, the thighs forward over the shoulders, the shins hanging before
   * the chest).
   */
  export const SHOULDER_LEGS: readonly [number, number, number] = [70, 90, 30];

  /*
   * The carries. Every angle and offset is provisional, set from the carries'
   * common descriptions: piggyback, chest on the back, legs about the waist,
   * hands under the thighs; cradle, across the forearms before the chest; over
   * the shoulder, the fireman's carry across both shoulders (US Army FM 21-11,
   * First Aid for Soldiers: the bearer's arm passed between the casualty's legs
   * grasps the casualty's wrist); supported, side by side with an arm across
   * the helper's shoulders, its wrist held in the helper's far hand and the
   * helper's near arm about the waist (US Army MD0001, one-man supporting
   * carry; `supportedLeft` is a second helper's side); the hand seats, below;
   * the waist lift of partner dance, face to face, the lifted
   * partner's belly at the lifter's chest, hands on the lifter's shoulders, the
   * lifter's hands at the hips; the overhead lift, the lifted partner prone
   * above the lifter's head at the arms' full reach (one arm length above the
   * shoulders' middle at the nape), the lifter's hands at the hips; the
   * shoulder ride, a child astride the carrier's neck, the seat on the yoke
   * behind it, the knees either side and the hands on the carrier's head, the
   * carrier's hands on the shins before the chest; the drags are
   * `HumanCarriedDrag`'s. sources give trunk flexion and stability findings,
   * not these places.
   */
  export const CARRIES: Readonly<
    Record<
      IAutoMovieMotionHumanCarried.Carry,
      IAutoMovieMotionHumanCarried.IRow
    >
  > = {
    piggyback: {
      mine: "sternum",
      theirs: "upperBack",
      turn: 0,
      pitch: 20,
      legs: [70, 80, 25],
      straddles: true,
      clings: ["shoulderLeft", "shoulderRight"],
      holds: [
        { region: "hipLeft", offset: { out: 0.15, up: 0, forward: -0.1 } },
        { region: "hipRight", offset: { out: 0.15, up: 0, forward: -0.1 } },
      ],
    },
    cradle: {
      mine: "ribsLeft",
      theirs: "sternum",
      turn: 90,
      pitch: -50,
      legs: [80, 70, 0],
      clings: [null, null],
      holds: [
        {
          region: "sternum",
          offset: { out: 0.25, up: -0.15, forward: 0.35 },
          // Support the back with the fingers along it toward the head.
          fingers: { x: 0, y: 1, z: 0 },
          shape: "flat",
        },
        { region: "sternum", offset: { out: 0.25, up: -0.15, forward: 0.35 } },
      ],
    },
    overShoulder: {
      // The fireman's carry: across both shoulders, belly on the yoke, head on
      // the bearer's left and legs on the right; the borne right arm hangs
      // before the bearer's chest, where the bearer's right hand, passed
      // between the legs, holds its wrist and leaves the left hand free.
      mine: "abdomen",
      theirs: "yoke",
      turn: 90,
      pitch: 85,
      legs: [20, 20, 0],
      clings: [null, null],
      arms: [null, [90, 0, 0]],
      holds: [
        null,
        {
          region: "shoulderRight",
          offset: { out: 0.1, up: -0.3, forward: 0.3 },
        },
      ],
    },
    supported: {
      mine: "ribsLeft",
      theirs: "ribsRight",
      turn: 0,
      pitch: 0,
      legs: [0, 5, 0],
      clings: ["shoulderLeft", null],
      // The far hand holds the wrist of the arm drawn over the shoulders.
      holds: [
        { region: "shoulderLeft", offset: { out: 0, up: 0, forward: 0.15 } },
        { region: "hipRight", offset: { out: 0.45, up: 0.1, forward: 0 } },
      ],
    },
    supportedLeft: {
      mine: "ribsRight",
      theirs: "ribsLeft",
      turn: 0,
      pitch: 0,
      legs: [0, 5, 0],
      clings: [null, "shoulderRight"],
      holds: [
        { region: "hipLeft", offset: { out: 0.45, up: 0.1, forward: 0 } },
        { region: "shoulderRight", offset: { out: 0, up: 0, forward: 0.15 } },
      ],
    },
    waistLift: {
      mine: "abdomen",
      theirs: "sternum",
      turn: 180,
      pitch: 0,
      legs: [20, 40, 0],
      clings: ["shoulderRight", "shoulderLeft"],
      holds: [
        { region: "sternum", offset: { out: 0.2, up: 0, forward: 0.3 } },
        { region: "sternum", offset: { out: 0.2, up: 0, forward: 0.3 } },
      ],
    },
    overheadLift: {
      mine: "abdomen",
      theirs: "nape",
      turn: 0,
      pitch: 90,
      legs: [0, 0, 0],
      clings: [null, null],
      holds: [
        { region: "shoulderLeft", offset: { out: 0, up: 1, forward: 0 } },
        { region: "shoulderRight", offset: { out: 0, up: 1, forward: 0 } },
      ],
      rise: 1,
    },
    shoulders: {
      // The seat on the yoke, the top of the back behind the neck.
      mine: "seat",
      theirs: "yoke",
      turn: 0,
      pitch: 0,
      legs: SHOULDER_LEGS,
      straddles: true,
      clings: ["templeLeft", "templeRight"],
      // The hands go to the rider's shins (`HumanCarriedCoupling.HOLDS`).
      // The places, an arm's length from the yoke, lie the way the shins
      // hang from the seat at the carry's own legs (`straddled`), so the
      // registration that turns the rider to its holds leaves it upright.
      holds: [
        { region: "yoke", offset: straddled(SHOULDER_LEGS) },
        { region: "yoke", offset: straddled(SHOULDER_LEGS) },
      ],
    },
    // The hand seats (US Army MD0001): two bearers face each other across the
    // borne body, which sits sideways between them on their locked hands and
    // touches neither trunk; the resting regions here are unread, the key
    // resting the body on the hands (`HumanCarriedCoupling.key`). The
    // two-hand seat (§2-21) holds it reclined on the arms under its back and
    // thighs; the four-hand seat (§2-22) holds it upright, its arms round the
    // bearers' shoulders. Each hand waits before its own hip when nothing is
    // borne.
    twoHandSeat: {
      mine: "seat",
      theirs: "sternum",
      turn: -90,
      pitch: -40,
      legs: [50, 90, 0],
      clings: [null, null],
      holds: [seatHold("hipLeft"), seatHold("hipRight")],
    },
    twoHandSeatRight: {
      mine: "seat",
      theirs: "sternum",
      turn: 90,
      pitch: -40,
      legs: [50, 90, 0],
      clings: [null, null],
      holds: [seatHold("hipLeft"), seatHold("hipRight")],
    },
    fourHandSeat: {
      mine: "seat",
      theirs: "sternum",
      turn: -90,
      pitch: 0,
      legs: [90, 90, 0],
      clings: [null, "yoke"],
      holds: [seatHold("hipLeft"), seatHold("hipRight")],
    },
    fourHandSeatRight: {
      mine: "seat",
      theirs: "sternum",
      turn: 90,
      pitch: 0,
      legs: [90, 90, 0],
      clings: ["yoke", null],
      holds: [seatHold("hipLeft"), seatHold("hipRight")],
    },
    ...HumanCarriedDrag.CARRIES,
  };
}

/*
 * Where a straddling rider's shins hang from its seat, an arm's length from the
 * carrier's resting region, toward the hand's side: the leg drawn in its own
 * sagittal plane, the thigh flexed `flexion` forward from hanging and the shin
 * `knee` back from the thigh, a mid-shin a thigh plus half a shin out for thigh
 * and shin of one length, then turned out about the forward axis by
 * `abduction`. Only the direction carries: the registration turns the rider to
 * its holds' directions from the resting point.
 * Parameter legs: The carry's hip flexion, knee flexion and hip abduction, degrees.
 * Returns: The offset, arm lengths.
 */
function straddled(
  legs: readonly [number, number, number],
): IAutoMovieMotionHumanCarried.IOffset {
  const rad: number = Math.PI / 180;
  const [flexion, knee, abduction] = legs;
  const down: number =
    -Math.cos(flexion * rad) - Math.cos((flexion - knee) * rad) / 2;
  const ahead: number =
    Math.sin(flexion * rad) + Math.sin((flexion - knee) * rad) / 2;
  const out: number = -down * Math.sin(abduction * rad);
  const up: number = down * Math.cos(abduction * rad);
  const length: number = Math.hypot(out, up, ahead);
  return { out: out / length, up: up / length, forward: ahead / length };
}

/*
 * A hand seat's hold place when nothing is borne: before the bearer's own hip,
 * where the seat forms.
 */
function seatHold(
  region: "hipLeft" | "hipRight",
): IAutoMovieMotionHumanCarried.IHold {
  return { region, offset: { out: 0, up: 0.1, forward: 0.35 } };
}
