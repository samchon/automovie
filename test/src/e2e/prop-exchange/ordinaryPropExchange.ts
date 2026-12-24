import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionCheck,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  type AutoMovieMotionHumanChainCore,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";

const subject = "ordinary-prop-exchange";
const fps = 30;
const duration = 8;
const counterMark: IAutoMovieVector3 = { x: 0.32, y: 0.86, z: 0.37 };

const propId = "carton";
const giverId = "giver";
const receiverId = "receiver";
const giverHandle = "left";
const receiverHandle = "right";
const initialHold = 0.8;
const resultHold = 0.6;
const source = "src/composition/films/ordinary-prop-exchange-case.ts";
const clockTolerance = 1e-9;

type Passage = "transfer" | "withdraw" | "receiver-unavailable";

const location: IAutoMovieCompilerLocation = { file: source, line: 1, column: 1 };

interface IExchange {
  compiler: AutoMovieCompiler;
  body: IAutoMovieHumanInput;
  carton: IAutoMovieMotionPerformance.IProp;
  passage?: Passage;
  widen?: boolean;
}

/**
 * Preserve the entered grip. Only the giver needs room beside the waist.
 *
 * @todo Waits for the limb solver of `kinematics` to swing the elbow about the line
 *   from the shoulder to the hand until the arm is clear of the body, its clothes
 *   and the load. Then `stageElbow` and its ten degrees go.
 */
function standWithCarton(id: string, hold: number, stageElbow: boolean): AutoMovieMotionHumanChainCore.IProps {
  return {
    id, name: "stand", location,
    law: {
      type: "human",
      timing: { type: "input" },
      base: AutoMovieMotionHumanBase.enteredStanding(),
      parts: [{ type: "inputs", name: "work", over: ["base"], chained: true }],
      policy: {},
    },
    binding: {
      timing: { phases: [{ name: "hold", length: hold, fixed: true, event: false }] },
      groups: {
        work: stageElbow ? [
          AutoMovieMotionHumanPose.add({
            start: "start", end: "end", rise: 0, fall: 0,
            angles: { leftUpperArm: [0, 10, 0] },
          }),
          AutoMovieMotionHumanCustody.prepareCarry({
            prop: propId, sides: ["left"], start: "start", end: "end",
          }),
        ] : [],
      },
    },
  };
}

/** The pickup starts at the actual end of the giver's set-down. */
function prepareExchange(input: IExchange): IAutoMoviePerformanceReader {
  const { compiler, body, carton, passage = "transfer", widen = true } = input;
  const lead = AutoMovieMotionHumanChain.subject(giverId)
    .play(standWithCarton("lead-in", initialHold, true));
  const giver = passage === "withdraw" ? lead : lead.play({
    id: "set-down", location,
    ...AutoMovieMotionHumanHandling.putDown({
      type: "world", prop: propId, hand: "left", to: counterMark, releaseSeconds: 0.2, setback: 0.05, retreat: 0.05,
    }),
  });
  let receiver: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject(receiverId);
  if (passage === "transfer") {
    receiver = receiver.play({
      id: "take", location,
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: propId, handle: receiverHandle, hand: "left", lift: 0.1, gripClosed: 0.15,
      }),
    }).sync({ type: "join", after: [{ performer: giverId, action: "set-down" }] });
    if (widen) receiver = receiver.play(standWithCarton("result", resultHold, false));
  }
  const tracks = passage === "receiver-unavailable" ? [giver] : [giver, receiver];
  const prepared = compiler.motion.author.prepare({
    type: "performance", id: subject, location,
    performers: tracks.map(({ subject: id, actions }): IAutoMovieMotionPerformance.IPerformer => ({
      id, location, actions, seed: subject,
      source: {
        type: "spawn", subject: body,
        frame: id === giverId
          ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
          : { position: { x: 0.64, y: 0, z: 0.74 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
    })),
    props: [{ ...carton, held: { subject: giverId, side: "left", site: giverHandle } }],
  }, {
    frames: tracks.map(({ subject: performer }) => ({
      type: "site", performer, path: ["gripLeft"],
    })),
  });
  if (!prepared.success) throw new Error(JSON.stringify(prepared.errors));
  return prepared.value;
}

/** Request the opening hips even when the independent hold is refused. */
function prepareIndependentSetup(
  compiler: AutoMovieCompiler,
  body: IAutoMovieHumanInput,
): ReturnType<typeof compiler.motion.author.prepare> {
  return compiler.motion.author.prepare({
    type: "performance", id: "independent-setup", location,
    performers: [{
      id: "extra", location, seed: "independent-setup",
      source: {
        type: "spawn", subject: body,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: AutoMovieMotionHumanChain.subject("extra").play({
        id: "stand", location, ...AutoMovieMotionHumanEveryday.stand({ hold: -1 }),
      }).actions,
    }],
  }, { frames: [{ performer: "extra", type: "joint", path: ["hips"] }] });
}

interface IWitness {
  placed: number;
  released: number;
  closed: number;
  lifted: number;
  join: number;
  liftMetres: number;
}

/**
 * Read the played occurrence and the left hand's custody of this carton.
 *
 * @todo Waits for `compiler.motion.audit` to follow each prop from carrier to
 *   carrier, for any hand and any body: held, at rest or in flight at every
 *   instant, without a jump, and in the order placed, released, closed and lifted.
 *   Then only the height of the lift stays here.
 */
function transferWitness(
  performance: IAutoMoviePerformanceReader,
): IWitness {
  const opening = performance.read({ filmSecond: performance.interval.start });
  if (!opening.success) throw new Error(JSON.stringify(opening.errors));
  if (!opening.value.performers.some(({ id }) => id === receiverId))
    missing("receiver participant");
  const setDown = performance.actions.find(
    (row) => row.performer === giverId && row.action === "set-down",
  );
  const pickup = performance.actions.find(
    (row) => row.performer === receiverId && row.action === "take",
  );
  if (!setDown || !pickup) missing("set-down or take occurrence");

  function played(action: IAutoMoviePerformanceReader.IAction, name: string): number {
    const event = action.events.find((row) => row.name === name);
    if (!event) missing(action.action + "." + name);
    return event.filmSecond;
  }
  const placed: number = played(setDown, "placed");
  const released: number = played(setDown, "release");
  const closed: number = played(pickup, "gripClosed");
  const lifted: number = played(pickup, "lifted");
  if (!(placed < released && released < closed && closed < lifted &&
        lifted <= pickup.interval.end && pickup.interval.end < duration))
    missing("played release, receiving grip and lift in order");

  const grips = performance.contacts.filter(({ kind, part, support }) =>
    kind === "grip" && part === "leftHand" && support.kind === "prop" &&
    support.subject === propId && support.carries !== false,
  );
  const giverGrip = grips.find((row) => row.performer === giverId && row.action === setDown.action);
  const receiverGrip = grips.find((row) => row.performer === receiverId && row.action === pickup.action);
  const held = performance.custody.some((row) =>
    row.prop === propId && row.carrier === receiverId && row.site === "gripLeft" &&
    row.interval.start <= pickup.interval.end && row.interval.end >= pickup.interval.end,
  );
  if (!giverGrip || !receiverGrip || !held ||
      Math.abs(giverGrip.end - placed) > clockTolerance ||
      Math.abs(receiverGrip.start - closed) > clockTolerance)
    missing("played left-hand carton custody on both occurrences");

  const resting = performance.prop(propId, { filmSecond: (released + closed) / 2 });
  const raised = performance.prop(propId, { filmSecond: lifted });
  if (!resting.success) throw new Error(JSON.stringify(resting.errors));
  if (!raised.success) throw new Error(JSON.stringify(raised.errors));
  const miss: number = AutoMovieGeometryVector3.distance(resting.value.position, counterMark);
  if (miss > AutoMovieGeometryFilmToleranceOperations.FILM_SITE)
    throw new Error(`The carton stands ${miss} m from the counter mark.`);
  return {
    placed, released, closed, lifted, join: pickup.interval.end,
    liftMetres: raised.value.position.y - resting.value.position.y,
  };
}

function missing(witness: string): never {
  throw new Error(`Missing ${subject} witness: ${witness}.`);
}

/** Measure the lift and match the exercise cut to one review attempt. */
function exchangeChecks(
  prepare: () => IAutoMoviePerformanceReader,
  inputs: readonly string[],
  reviewDirectory: string = "docs/acceptance/ordinary-prop-exchange/playback-001",
): IAutoMovieProductionCheck {
  return {
    id: subject,
    checks: [
      {
        kind: "measure",
        id: "receiver-lift",
        title: "The receiver lifts the carton after the giver sets it down",
        scope: "Film seconds [0, 8), giver and receiver left hands, carton at the counter mark",
        source,
        inputs,
        unit: "m",
        minimum: 0.09,
        measure: () => transferWitness(prepare()).liftMetres,
      },
      {
        kind: "review",
        id: "delivery-playback",
        title: "The independent viewer sees the set-down, pause and pickup",
        scope: "Complete delivery camera cut at 1x, frames [0, 240)",
        file: "media/automovie/ordinary-prop-exchange/videos/film.mp4",
        observation: `${reviewDirectory}/review.json`,
        subject,
        viewed: "playback",
        frames: { fromFrame: 0, endFrame: duration * fps },
      },
    ],
    required: {
      passage: ["receiver-lift"],
      delivery: ["receiver-lift", "delivery-playback"],
    },
  };
}

/** Shared staging and measurements for the counter transfer scenarios. */
export const ordinaryPropExchange = {
  counterMark,
  exchangeChecks,
  prepareExchange,
  prepareIndependentSetup,
  transferWitness,
};
