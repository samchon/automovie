import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import type { IPlaced as IHumanBallPlaced } from "../ballStrike/human-ball/IPlaced";
import { preparePlaced as humanBallPreparePlaced } from "../ballStrike/human-ball/preparePlaced";
import { humanContactSeconds } from "../human-contact-windows/humanContactSeconds";
import type { ICatchObjectInterception } from "./ICatchObjectInterception";
import type { IStagedCatchRead } from "./IStagedCatchRead";
import type { IStagedCatchTime } from "./IStagedCatchTime";
import { planCatchObject } from "./catch-object/planCatchObject";
import { stageCatchHands } from "./stageCatchHands";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** The staged plan and the source prop and launch it admitted. */
export function prepareStageCatch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IStageParams>,
  staged?: IStagedCatchTime,
): IAutoMovieResult<IStagedCatchRead, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null> {
  const {
    ball,
    partner: from,
  }: IAutoMovieMotionHumanCatchObject.IStageParams = context.params;
  const anchor = context.action(from);
  if (!anchor.success) return anchor;
  const source: IAutoMovieMotionHumanPlacedAction = anchor.value;
  const launches: readonly IAutoMovieMotionPropLaunch[] =
    source.motion.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean => launch.prop === ball,
    );
  const launch: IAutoMovieMotionPropLaunch | undefined = launches[0];
  if (launches.length !== 1 || launch === undefined)
    return refuseHumanMotion({
      kind: "participant",
      axis: "partner",
      value: from,
      reason: `the anchored action must publish one launch of ${ball}`,
      fix: "name the action that releases the ball in from",
    });

  const reader: IAutoMovieMotionHumanPropReader = context.prop(ball);
  if (
    reader.prop.fixed === true ||
    reader.prop.motion !== undefined ||
    reader.prop.worn !== undefined ||
    reader.prop.body?.drag !== undefined
  )
    return refuseHumanMotion({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason:
        "stageCatch plans the interception of a portable drag-free prop",
      fix: "use a prop whose motion is driven by its launch",
    });

  const released: number = source.offset + launch.time;
  const specified: number | undefined = staged === undefined
    ? context.params.intercept
    : context.offset + staged.time - released;
  const hands: readonly AutoMovieHumanSide[] = stageCatchHands(
    context.params,
    AutoMovieMotionHumanDominance.hand(context),
  );
  const sphereHands: boolean =
    specified !== undefined &&
    launch.sphere !== undefined &&
    context.params.glove === undefined &&
    context.params.hands !== "one";
  let placedBall: IHumanBallPlaced | undefined;
  let interception: ICatchObjectInterception | undefined;
  let approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined;
  let pinned: number | undefined;
  if (specified !== undefined) {
    const at: number = staged === undefined ? released + specified : context.offset + staged.time;
    if (specified <= 0 || at <= context.offset)
      return refuseHumanMotion({
        kind: "reach",
        axis: "intercept",
        value: specified,
        reason:
          "the prop must be on the anchored launch during the placed interception",
        fix: "give positive seconds after release, within the catcher's window",
      });
    pinned = at;
    const previous: number = at - Math.min((at - released) / 2, 1e-4);
    // The flight as the catch takes it: its declared hands (`catches`),
    // which this plan places, are no obstacle on the way, as the admitted
    // capture's are not.
    const reading:
      | IAutoMovieMotionHumanPropReader.IFlightApproach
      | undefined = reader.flightApproach?.(at, previous);
    approach = reading;
    if (reading === undefined || reading.launch !== launch)
      return refuseHumanMotion({
        kind: "reach",
        axis: "partner",
        value: from,
        reason: "the anchored launch must own the prop at interception",
        fix: "place the catch before another grip or launch takes the prop",
      });
    const geometry: IHumanBallPlaced = humanBallPreparePlaced(
      reader.prop,
      "ball",
    );
    placedBall = geometry;
    const expected: IAutoMovieVector3 = geometry.read(reading.frame).centre;
    const movement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      expected,
      geometry.read(reading.before).centre,
    );
    if (AutoMovieEngineVector3.length(movement) <= 0)
      return refuseHumanMotion({
        kind: "reach",
        axis: "intercept",
        value: specified,
        reason: "the ball has already come to rest at interception",
        fix: "intercept the ball in motion, or pick it up after it settles",
      });
    const contact: number = staged?.time ?? at - context.offset;
    interception = {
      contact,
      radius: geometry.radius,
      ...(sphereHands ? { sphereHands: true } : {}),
      ...(staged === undefined ? {} : { posture: staged.posture }),
      speed: AutoMovieEngineVector3.scale(movement, 1 / (at - previous)),
      before: (t: number): IAutoMovieVector3 =>
        t < contact
          ? geometry.read(
              reading.sample(Math.max(released, context.offset + t)),
            ).centre
          : expected,
    };
  }
  const planned = planCatchObject(
    context,
    interception,
  );
  if (!planned.success) return planned;
  const plan: IAutoMovieMotionHumanCatchObject.IPlan = planned.value;
  const contact: number | undefined = humanContactSeconds(plan);
  if (
    contact === undefined ||
    released < source.entryTime ||
    context.offset + contact <= released
  )
    return refuseHumanMotion({
      kind: "reach",
      axis: "partner",
      value: from,
      reason:
        "the source action must release the ball before the interception",
      fix: "place the catch after the anchored action's release",
    });

  const placedAt: number = pinned ?? context.offset + contact;
  const approached:
    | IAutoMovieMotionHumanPropReader.IFlightApproach
    | undefined = approach ?? reader.flightApproach?.(placedAt, placedAt);
  if (
    (approached === undefined
      ? reader.launchAt?.(placedAt)
      : approached.launch) !== launch
  )
    return refuseHumanMotion({
      kind: "reach",
      axis: "partner",
      value: from,
      reason: "the anchored launch must own the prop at interception",
      fix: "place the catch before another grip or launch takes the prop",
    });

  // The placed flight and the arm plan must see the same ball at contact.
  // The projectile campaign's parity contract bounds this difference in metres.
  const flightParity: number = 1e-6;
  const expected: IAutoMovieVector3 = plan.object(contact);
  const prepare: number | undefined =
    specified !== undefined &&
    launch.sphere !== undefined &&
    context.params.glove === undefined
      ? plan.events.find((event): boolean => event.name === "prepare")?.time
      : undefined;
  // The fitted sphere hands are tangent at contact, so closure checks the
  // palms and every digit at that instant.
  const reception: IAutoMovieMotionPropHold.Reception | undefined =
    sphereHands ? "palms" : undefined;
  const geometry: IHumanBallPlaced =
    placedBall ?? humanBallPreparePlaced(reader.prop, "ball");
  const capture: NonNullable<IAutoMovieMotionPropHold["capture"]> = {
    launch,
    ...(pinned === undefined ? {} : { at: pinned }),
    ...(prepare === undefined
      ? {}
      : {
          handContactStart: sphereHands
            ? placedAt
            : context.offset + prepare,
        }),
    ...(reception === undefined ? {} : { reception }),
    matches: (frame: IAutoMovieRigidTransform): boolean =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(geometry.read(frame).centre, expected),
      ) <= flightParity,
  };
  if (!capture.matches(approached?.frame ?? reader.frame(placedAt)))
    return refuseHumanMotion({
      kind: "reach",
      axis: "ball",
      value: ball,
      reason:
        "the recorded flight misses the catch plan's interception point",
      fix: "align the published launch and the catch on the same unobstructed path",
    });

  // The catching hands are this plan's own: name them, so over a
  // carrier the overlay keeps posing a hand that holds the ball instead
  // of handing it to the carrier's carry fit.
  const warnings: readonly IAutoMovieMotionError[] = [...(anchor.warnings ?? []), ...(planned.warnings ?? [])];
  const value: IStagedCatchRead = {
    launch,
    reader,
    plan: {
      ...plan,
      hands: [...(plan.hands ?? []), ...hands],
      holds: [
        ...(plan.holds ?? []),
        ...hands.map(
          (side: AutoMovieHumanSide): IAutoMovieMotionPropHold => ({
            side,
            prop: ball,
            start: contact / plan.end,
            capture,
          }),
        ),
      ],
    },
  };
  return { success: true, value, ...(warnings.length === 0 ? {} : { warnings }) };
}
