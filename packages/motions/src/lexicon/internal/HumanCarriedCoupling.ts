import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBearingBearerGrip,
  IAutoMovieMotionHumanBearingOwnGrip,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

/*
 * The named carries as keys of a body borne on others
 * (`AutoMovieMotionHumanBearing.couple`): each carry's row
 * (`HumanCarried.CARRIES`), the borne regions its bearer's hands grip, the
 * nearer grips a short helper takes instead, the carries that rest the borne
 * body on the floor, and the carry a second helper takes on the other side.
 * The solve, its contacts, load shares and capacity are the owner's.
 */
export namespace HumanCarriedCoupling {
  /*
   * The carry the second helper takes beside each carry that has one: a
   * supported walk's other side, and the other bearer of a hand seat.
   */
  export const PAIRED: Readonly<
    Partial<
      Record<
        IAutoMovieMotionHumanCarried.Carry,
        IAutoMovieMotionHumanCarried.Carry
      >
    >
  > = {
    supported: "supportedLeft",
    twoHandSeat: "twoHandSeatRight",
    fourHandSeat: "fourHandSeatRight",
  };

  /*
   * The carry whose other side each second-helper carry is, the inverse of
   * `PAIRED`.
   */
  export const FIRST: Readonly<
    Partial<
      Record<
        IAutoMovieMotionHumanCarried.Carry,
        IAutoMovieMotionHumanCarried.Carry
      >
    >
  > = {
    supportedLeft: "supported",
    twoHandSeatRight: "twoHandSeat",
    fourHandSeatRight: "fourHandSeat",
  };

  /*
   * The carries that have another side, in the order of `PAIRED`.
   */
  export const OPEN: readonly IAutoMovieMotionHumanCarried.Carry[] = [
    "supported",
    "twoHandSeat",
    "fourHandSeat",
  ];

  /*
   * The borne region each bearer hand holds, left hand then right, from the
   * carries' common descriptions: piggyback, under the thighs; cradle, under
   * the back and the knees; over the shoulder, the borne right wrist;
   * supported, the wrist over the shoulders and the far hip; a waist lift face
   * to face, the facing hips; an overhead lift, the hips from below; a
   * shoulder ride, the shins; the armpit drag, under the arms; the collar drag,
   * the collar; the ankle drag, the ankles. A carry whose row turns the borne body to face the bearer (the
   * waist lift, the ankle drag) puts the borne body's right on the bearer's
   * left, so each hand holds the borne region of the other side. The hand
   * seats hold no borne region: their hands lock under it (US Army MD0001),
   * and the body rests on them. In the two-hand seat (§2-21) each bearer's
   * hand under the back clasps the other's wrist there and its hand under the
   * thighs the other's wrist under the seat; in the four-hand seat (§2-22)
   * each bearer's right hand grasps its own left wrist and its left hand the
   * other's right wrist, all under the seat. Null where the carry's own row
   * has no hold on that side.
   */
  export const HOLDS: Readonly<
    Record<IAutoMovieMotionHumanCarried.Carry, Held>
  > = {
    piggyback: ["thighOuterLeft", "thighOuterRight"],
    cradle: ["upperBack", "kneeRight"],
    overShoulder: [null, "wristRight"],
    supported: ["wristLeft", "hipRight"],
    supportedLeft: ["hipLeft", "wristRight"],
    waistLift: ["hipRight", "hipLeft"],
    overheadLift: ["hipLeft", "hipRight"],
    shoulders: ["shinLeft", "shinRight"],
    twoHandSeat: [
      { type: "bearer", role: "second", region: "wristRight", at: "lowerBack" },
      { type: "bearer", role: "second", region: "wristLeft", at: "seat" },
    ],
    twoHandSeatRight: [
      { type: "bearer", role: "bearer", region: "wristRight", at: "seat" },
      { type: "bearer", role: "bearer", region: "wristLeft", at: "lowerBack" },
    ],
    fourHandSeat: [
      { type: "bearer", role: "second", region: "wristRight", at: "seat" },
      { type: "own", region: "wristLeft", at: "seat" },
    ],
    fourHandSeatRight: [
      { type: "bearer", role: "bearer", region: "wristRight", at: "seat" },
      { type: "own", region: "wristLeft", at: "seat" },
    ],
    armpitDrag: ["ribsLeft", "ribsRight"],
    collarDrag: ["nape", "nape"],
    ankleDrag: ["calfRight", "calfLeft"],
  };

  /*
   * The nearer grips a bearer takes, in order, where every described hold of
   * `HOLDS` lies beyond its arm: a supporting helper too short to reach the far
   * hip puts the arm round the back of the waist instead, the two-person
   * assist's arm about the waist (St John Ambulance, St Andrew's First Aid and
   * British Red Cross, First Aid Manual, 10th ed., Dorling Kindersley 2014,
   * "Moving a casualty"). A carry absent here has no nearer grip.
   */
  export const NEARER: Readonly<
    Partial<Record<IAutoMovieMotionHumanCarried.Carry, readonly Grip[]>>
  > = {
    supported: [["wristLeft", "lowerBack"]],
    supportedLeft: [["lowerBack", "wristRight"]],
  };

  /*
   * A named carry's key: its row's resting regions, turn, tip, legs and clings,
   * each hold gripping the carry's borne region, or locking with its own or
   * the other bearer's wrist under one, and waiting at the row's own place (a
   * hand seat names no resting regions, its body resting on the locks), the
   * carry's nearer grips, and a drag's floor contact (the armpit, collar and
   * ankle drags drag the borne body, its lowest region bearing on the floor).
   * Parameter carry: The carry.
   * Parameter rows: The carries' rows (`HumanCarried.CARRIES`), passed by the
   * caller so this file does not import its consumer.
   * Returns: The key.
   */
  export function key(
    carry: IAutoMovieMotionHumanCarried.Carry,
    rows: Readonly<
      Record<
        IAutoMovieMotionHumanCarried.Carry,
        IAutoMovieMotionHumanCarried.IRow
      >
    >,
  ): IAutoMovieMotionHumanBearing.ICoupleKey {
    const row: IAutoMovieMotionHumanCarried.IRow = rows[carry];
    const hold = (
      index: 0 | 1,
    ): IAutoMovieMotionHumanBearing.ICoupleHold | null => {
      const place: IAutoMovieMotionHumanCarried.IHold | null =
        row.holds[index] ?? null;
      const taken: Taken | null = HOLDS[carry][index] ?? null;
      return place === null || taken === null
        ? null
        : {
            grips:
              typeof taken === "string"
                ? { type: "borne", region: taken }
                : taken,
            place: { region: place.region, offset: place.offset },
            ...(place.fingers === undefined ? {} : { fingers: place.fingers }),
            ...(place.shape === undefined ? {} : { shape: place.shape }),
          };
    };
    // A hand seat rests the body on its locked hands alone.
    const seat: boolean = locks(HOLDS[carry][0]) || locks(HOLDS[carry][1]);
    const nearer: readonly Grip[] | undefined = NEARER[carry];
    return {
      ...(seat ? {} : { rests: row.mine, on: row.theirs }),
      turn: row.turn,
      pitch: row.pitch,
      legs: row.legs,
      ...(row.straddles === undefined ? {} : { straddles: row.straddles }),
      ...(row.arms === undefined ? {} : { arms: row.arms }),
      clings: row.clings,
      holds: [hold(0), hold(1)],
      ...(nearer === undefined ? {} : { nearer }),
      ...(carry === "armpitDrag" ||
      carry === "collarDrag" ||
      carry === "ankleDrag"
        ? { ground: true }
        : {}),
      ...(row.rise === undefined ? {} : { rise: row.rise }),
    };
  }
}

/*
 * Whether a bearer's hand locks with a wrist, its own or the other bearer's.
 */
function locks(taken: Taken | null): boolean {
  return taken !== null && typeof taken !== "string" && taken.at !== undefined;
}

/*
 * The borne regions a bearer's left and right hands hold; null for a free
 * hand.
 */
type Grip = readonly [
  AutoMovieHumanoidRegion | null,
  AutoMovieHumanoidRegion | null,
];

/*
 * What one bearer hand takes: a borne region, or a lock with the other
 * bearer's wrist or its own.
 */
type Taken =
  | AutoMovieHumanoidRegion
  | IAutoMovieMotionHumanBearingBearerGrip
  | IAutoMovieMotionHumanBearingOwnGrip;

/*
 * What a bearer's left and right hands take; null for a free hand.
 */
type Held = readonly [Taken | null, Taken | null];
