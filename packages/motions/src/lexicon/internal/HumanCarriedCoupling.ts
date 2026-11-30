import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearing,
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
   * supported walk's other side.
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
  };

  /*
   * The borne region each bearer hand holds, left hand then right, from the
   * carries' common descriptions: piggyback, under the thighs; cradle, under
   * the back and the knees; over the shoulder, the back of the thighs;
   * supported, the far hip; a waist lift face to face, the facing hips; an
   * overhead lift, the hips from below; a shoulder ride, the shins; the armpit
   * drag, under the arms; the collar drag, the collar; the ankle drag, the
   * ankles. A carry whose row turns the borne body to face the bearer (the
   * waist lift, the ankle drag) puts the borne body's right on the bearer's
   * left, so each hand holds the borne region of the other side. Null where the
   * carry's own row has no hold on that side.
   */
  export const HOLDS: Readonly<
    Record<IAutoMovieMotionHumanCarried.Carry, Grip>
  > = {
    piggyback: ["thighOuterLeft", "thighOuterRight"],
    cradle: ["upperBack", "kneeRight"],
    overShoulder: [null, "thighOuterRight"],
    supported: [null, "hipRight"],
    supportedLeft: ["hipLeft", null],
    waistLift: ["hipRight", "hipLeft"],
    overheadLift: ["hipLeft", "hipRight"],
    shoulders: ["shinLeft", "shinRight"],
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
    supported: [[null, "lowerBack"]],
    supportedLeft: [["lowerBack", null]],
  };

  /*
   * The carries that drag the borne body, its lowest region bearing on the
   * floor.
   */
  export const DRAGS: readonly IAutoMovieMotionHumanCarried.Carry[] = [
    "armpitDrag",
    "collarDrag",
    "ankleDrag",
  ];

  /*
   * A named carry's key: its row's resting regions, turn, tip, legs and clings,
   * each hold gripping the carry's borne region and waiting at the row's own
   * place, the carry's nearer grips, and a drag's floor contact.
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
      const region: AutoMovieHumanoidRegion | null =
        HOLDS[carry][index] ?? null;
      return place === null || region === null
        ? null
        : {
            grips: { type: "borne", region },
            place: { region: place.region, offset: place.offset },
            ...(place.fingers === undefined ? {} : { fingers: place.fingers }),
            ...(place.shape === undefined ? {} : { shape: place.shape }),
          };
    };
    return {
      rests: row.mine,
      on: row.theirs,
      turn: row.turn,
      pitch: row.pitch,
      legs: row.legs,
      ...(row.straddles === undefined ? {} : { straddles: row.straddles }),
      clings: row.clings,
      holds: [hold(0), hold(1)],
      ...(NEARER[carry] === undefined ? {} : { nearer: NEARER[carry] }),
      ...(DRAGS.includes(carry) ? { ground: true } : {}),
      ...(row.rise === undefined ? {} : { rise: row.rise }),
    };
  }
}

/*
 * The borne regions a bearer's left and right hands hold; null for a free
 * hand.
 */
type Grip = readonly [
  AutoMovieHumanoidRegion | null,
  AutoMovieHumanoidRegion | null,
];
