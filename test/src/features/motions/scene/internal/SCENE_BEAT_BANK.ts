import type { AutoMovieMotionHumanScene } from "@automovie/motions";

/**
 * The frozen beat bank of the stock scene template campaign (#4300): short,
 * original beats with their role, support, occupied hand, cue, authored outcome
 * and expected outgoing state, each classified against the installed
 * vocabulary. Coverage is measured only within this bank; change it only by
 * adding a dated revision, never by editing a frozen row.
 */
export const SCENE_BEAT_BANK: readonly SCENE_BEAT_BANK.IBeat[] = [
  beat(
    "look-back-walking",
    "walker",
    "ground",
    "right holds a bag",
    "signal",
    "glances back, keeps walking",
    "walking, bag held",
    "installed",
    "lookBack",
  ),
  beat(
    "look-back-turn",
    "bystander",
    "ground",
    "free",
    "signal",
    "steps round to face the call",
    "standing at the new heading",
    "installed",
    "lookBack",
  ),
  beat(
    "retarget-reach",
    "diner",
    "chair",
    "free",
    "voluntary",
    "reaches for the cup, takes the glass",
    "glass held, cup on table",
    "installed",
    "retarget",
  ),
  beat(
    "bag-no-find",
    "traveller",
    "ground",
    "free",
    "voluntary",
    "rummages, finds nothing",
    "hand empty, items in bag",
    "composable",
    undefined,
  ),
  beat(
    "rookie-swing",
    "trainee",
    "ground",
    "free",
    "slate",
    "wide swing, stumbles, settles",
    "standing, no contact",
    "installed",
    "rehearsalSwing",
  ),
  beat(
    "narrow-passage",
    "two passers",
    "ground",
    "free",
    "arrival",
    "one yields, the other passes",
    "both beyond the passage",
    "installed",
    "passage",
  ),
  beat(
    "addressed-listener",
    "listener",
    "chair",
    "free",
    "line onset",
    "looks and nods to the speaker",
    "seated, holds kept",
    "installed",
    "respond",
  ),
  beat(
    "still-bystander",
    "bystander",
    "ground",
    "free",
    "line onset",
    "stays deliberately still",
    "standing",
    "installed",
    "respond",
  ),
  beat(
    "wheelchair-doorway",
    "rider",
    "wheelchair",
    "both push",
    "door opened",
    "rolls through the held doorway",
    "seated at the desk",
    "installed",
    "wheelchairRoute",
  ),
  beat(
    "cane-pause-help",
    "walker",
    "ground with cane",
    "right holds cane",
    "pause",
    "pauses, a friend comes alongside",
    "standing with cane",
    "installed",
    "aidRoute",
  ),
  beat(
    "snowboard-turn-stop",
    "rider",
    "snowboard",
    "free",
    "voluntary",
    "binds, turns on an edge, stops",
    "standing off the board",
    "installed",
    "snowboardRun",
  ),
  beat(
    "sled-ride",
    "rider",
    "runner sled",
    "both grip",
    "push off",
    "rides down, stops, gets off",
    "standing beside the sled",
    "installed",
    "sledRun",
  ),
  beat(
    "laptop-open-type",
    "worker",
    "office chair",
    "right opens lid",
    "voluntary",
    "opens the laptop and types",
    "seated, lid open",
    "installed",
    "laptopSession",
  ),
  beat(
    "clear-mug",
    "host",
    "ground",
    "right holds mug",
    "voluntary",
    "sets the mug in the rack",
    "hand empty, mug in rack",
    "installed",
    "clearMug",
  ),
  beat(
    "wipe-stow",
    "cleaner",
    "ground",
    "right holds cloth",
    "voluntary",
    "wipes, puts the cloth down",
    "hand empty, cloth on counter",
    "installed",
    "wipeAndStow",
  ),
  beat(
    "dog-attention-pat",
    "owner and dog",
    "ground",
    "free",
    "dog's attention ends",
    "approaches and pats the settled dog",
    "standing at the dog",
    "installed",
    "dogPartner",
  ),
  beat(
    "shared-carton",
    "two carriers",
    "ground",
    "one hand each",
    "second grip",
    "carry the carton around a turn to a bench",
    "carton on bench, hands free",
    "composable",
    undefined,
  ),
  beat(
    "selective-set-down",
    "worker",
    "ground",
    "right holds two dice",
    "voluntary",
    "sets one die down, keeps the other",
    "one die held",
    "composable",
    undefined,
  ),
  beat(
    "surface-falter-float",
    "swimmer",
    "water",
    "free",
    "voluntary",
    "falters, then floats",
    "floating supine",
    "composable",
    undefined,
  ),
  beat(
    "printed-map-read",
    "reader",
    "ground",
    "both hold map",
    "unfold",
    "reads the route on the opened map",
    "map open, graphic on panel",
    "composable",
    undefined,
  ),
  beat(
    "asl-ready-to-leave",
    "two signers",
    "ground",
    "free",
    "question",
    "asks and answers in ASL",
    "both standing",
    "capability",
    undefined,
  ),
  beat(
    "deck-perturbation",
    "passenger",
    "moving deck",
    "free",
    "deck surge",
    "absorbs or falls on the deck",
    "on the deck",
    "composable",
    undefined,
  ),
];

/** The shapes of {@link SCENE_BEAT_BANK}. */
export namespace SCENE_BEAT_BANK {
  /** One frozen beat. */
  export interface IBeat {
    /** Stable beat id. */
    id: string;

    /** Who performs it. */
    role: string;

    /** What bears the performers. */
    support: string;

    /** The hands' state at entry. */
    hand: string;

    /** What starts it. */
    cue: string;

    /** The authored outcome. */
    outcome: string;

    /** The state the next beat inherits. */
    outgoing: string;

    /** How the installed vocabulary covers it. */
    status: Status;

    /** The template that stages it, for an installed beat. */
    template?: keyof typeof AutoMovieMotionHumanScene;
  }

  /**
   * `installed`: a stock template stages it directly; `composable`: shipped
   * actions or another public owner compose it without a scene template;
   * `discovery`: a capability exists but authors cannot find it; `capability`:
   * a required capability or human qualification is missing.
   */
  export type Status = "installed" | "composable" | "discovery" | "capability";
}

function beat(
  id: string,
  role: string,
  support: string,
  hand: string,
  cue: string,
  outcome: string,
  outgoing: string,
  status: SCENE_BEAT_BANK.Status,
  template: keyof typeof AutoMovieMotionHumanScene | undefined,
): SCENE_BEAT_BANK.IBeat {
  return {
    id,
    role,
    support,
    hand,
    cue,
    outcome,
    outgoing,
    status,
    ...(template === undefined ? {} : { template }),
  };
}
