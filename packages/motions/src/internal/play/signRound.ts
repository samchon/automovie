import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import type { IHandPhrase } from "../gesture/IHandPhrase";
import type { IHandPlace } from "../gesture/IHandPlace";
import { SIGN_FINGERS } from "../hand/SIGN_FINGERS";
import type { handDigits } from "../hand/handDigits";

/**
 * The beats of one player from the raised fist to the shown sign.
 *
 * The fist is raised at `shake`, down at `pump1` and up again at `pump1Up`, and so on. The
 * sign is there at `reveal`, the last beat, to which the caller adds what follows.
 *
 * @param props The hand, the sign, the places and the seconds.
 * @returns The beats for a hand phrase.
 */
export function signRound(
  props: signRound.IProps,
): readonly [...IHandPhrase.IBeat[], IHandPhrase.IBeat] {
  const { side, sign, pumps, raised, lowered, anvil, fist = SIGN_FINGERS.rock, signs, seconds } = props;
  const { fingers, palm } = raised;
  return [
    {
      name: "shake", approach: seconds.raise,
      hands: [
        { side, at: raised, fingers: fist },
        ...(anvil === undefined ? [] : [{ side: AutoMovieMotionHumanSide.other(side), at: anvil, fingers: SIGN_FINGERS.paper }]),
      ],
    },
    ...Array.from({ length: pumps }, (_, i): readonly IHandPhrase.IBeat[] => [
      { name: `pump${i + 1}`, approach: seconds.down, hands: [{ side, at: { ...lowered, fingers, palm } }] },
      { name: `pump${i + 1}Up`, approach: seconds.up, hands: [{ side, at: raised }] },
    ]).flat(),
    {
      name: "reveal", approach: seconds.show,
      hands: [{ side, at: { ...lowered, ...SIGN_FACING[sign] }, fingers: signs?.[sign] ?? SIGN_FINGERS[sign] }],
    },
  ];
}

/** Companion types of {@link signRound}. */
export namespace signRound {
  export type Sign = keyof typeof SIGN_FINGERS;

  export interface IProps {
    /** The hand that plays; an `anvil` lies under it in the other one. */
    readonly side: AutoMovieHumanSide;

    readonly sign: Sign;

    /**
     * How often the fist comes down before the sign.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly pumps: number;

    /** Where the palm of the fist is between two pumps, as for a hand at the player's own proportions. */
    readonly raised: IHandPlace;

    /** Where it comes down to, and where the sign is shown. */
    readonly lowered: Omit<IHandPlace, "fingers" | "palm">;

    /** The open palm of the other hand under the fist; that hand stays at rest when absent. */
    readonly anvil?: IHandPlace;

    /** What the digits do in the fist; a closed fist with the thumb across the fingers when absent. */
    readonly fist?: handDigits.Fingers;

    /**
     * The player's own shapes of the signs. A sign left out is a closed fist, a flat hand,
     * or the index and middle finger spread over a thumb that holds the other two.
     */
    readonly signs?: Readonly<Partial<Record<Sign, handDigits.Fingers>>>;

    /** Seconds to the raised fist, of one way down and up, and of the last way down, on which the sign opens. Each is longer than 0. */
    readonly seconds: Readonly<Record<"raise" | "down" | "up" | "show", number>>;
  }
}

/** How the hand is turned under each sign. */
const SIGN_FACING = {
  rock: { fingers: { x: 0, y: 0, z: 1 }, palm: { x: -1, y: 0, z: 0 } },
  paper: { fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: -1, z: 0 } },
  scissors: { fingers: { x: 0, y: 0, z: 1 }, palm: { x: -0.4, y: -1, z: 0 } },
} as const satisfies Record<signRound.Sign, Pick<IHandPlace, "fingers" | "palm">>;
