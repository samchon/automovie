import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanSurface,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { rise } from "../../everyday/internal/rise";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanSurfaceSupportStep, humanSurfaceBoardRide } from "../../internal/ground-contact/surface-motion/HumanSurface";

/*
 * Winter recreation on one shared piece of equipment. A snowboard binds both
 * feet to one board pose, so its turn is read from that board's two edges
 * (binding reaction forces on one board, J-STAGE sposun 26:233; turn pressure
 * on the board, SCITEPRESS 79522), apart from bilateral ski support. A runner
 * sled carries a seated rider on its deck, with the rider's hands optionally on
 * its side rails (Paricon's seated steel-runner sled). The production authors
 * each prop's trajectory; these laws admit the contacts and carry the rider.
 */
export namespace sceneWinter {
  /*
   * A snowboard run: step onto the staged board, ride it with the chosen
   * edge change, and either step off after the stop or stay bound for a
   * continuing run.
   * Parameter chain: The rider's chain, standing beside the board.
   * Parameter run: The mount point, the ride and the optional dismount.
   * Returns: The chain ending bound on the board or standing beside it.
   */
  export function snowboardRun<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    run: IAutoMovieMotionHumanScene.ISnowboardRun,
  ): Chain {
    const ridden: Chain = chain
      .play({
        name: humanSurfaceSupportStep.name,
        template: supportStep,
        params: { to: run.mount, onto: run.ride.on },
        anchor: `${run.id}/bind`,
      })
      .play({
        name: "snowboardRide",
        template: snowboardRide,
        params: run.ride,
        anchor: `${run.id}/ride`,
      });
    return run.dismount === undefined
      ? ridden
      : ridden.play({
          name: humanSurfaceSupportStep.name,
          template: supportStep,
          params: { to: run.dismount, from: run.ride.on },
          anchor: `${run.id}/off`,
        });
  }

  /*
   * A sled run: sit on the stationary sled, ride its authored descent to the
   * stop within the sit's hold, and stand up off it onto the ground.
   * Parameter chain: The rider's chain, standing at the sled.
   * Parameter run: The ride and the side to stand up to.
   * Returns: The chain ending standing beside the sled.
   */
  export function sledRun<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    run: IAutoMovieMotionHumanScene.ISledRun,
  ): Chain {
    return chain
      .play({
        name: "sledRide",
        template: sledRide,
        params: run.ride,
        anchor: `${run.id}/ride`,
      })
      .play({
        name: "rise",
        template: rise.template,
        params: run.exit === undefined ? {} : { to: run.exit },
        anchor: `${run.id}/off`,
      });
  }

  /*
   * A board ride admitted with each foot on its binding and one chosen edge on
   * the snow at `edgeAt`. It publishes `edge` at that second.
   */
  function snowboardRide(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      edge,
      edgeAt,
      snow,
      ...ride
    }: IAutoMovieMotionHumanScene.ISnowboardRide = context.params;
    if (edgeAt <= 0 || edgeAt >= ride.duration)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "edgeAt",
        value: edgeAt,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: ride.duration,
          unit: "s",
        },
        reason: "the edge change falls inside the ride",
        fix: "set the edge between the ride's start and end",
      });
    const board: IAutoMovieMotionHumanPropReader = context.prop(ride.on);
    admitBindings(context, board);
    admitEdge(board, edge, context.offset + edgeAt, snow);
    const plan: IAutoMovieMotionHumanActionPlan =
      humanSurfaceBoardRide.plan({ ...context, params: ride });
    return prepareWinterPlan(context, humanSurfaceBoardRide, plan, {
      name: "edge",
      time: edgeAt,
    });
  }

  /*
   * A seated ride on a runner sled: the sit follows the sled's authored trajectory
   * as its carrier. The deck must hold the seated hips, and each gripping hand
   * must be free and rests on the sled's `leftRail` or `rightRail`.
   */
  function sledRide(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISledRide>,
  ): IAutoMovieMotionHumanPrepared {
    const { deck, grip, ...seated }: IAutoMovieMotionHumanScene.ISledRide =
      context.params;
    const carrier: string | undefined = seated.seat.carrier;
    if (carrier === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "seat",
        value: null,
        reason:
          "a sled ride sits on the moving sled, so its seat names the sled as its carrier",
        fix: "build the seat with the sled's subject as its carrier",
      });
    const sled: IAutoMovieMotionHumanPropReader = context.prop(carrier);
    const surface: IAutoMovieAffordance | undefined =
      sled.prop.affordances?.find(
        (site: IAutoMovieAffordance): boolean => site.id === deck,
      );
    const hips: number =
      2 *
      (context.body.measure.hipHalfWidth +
        context.body.measure.thighRadius);
    const across: number = surface === undefined ? 0 : span(surface);
    if (surface === undefined || across < hips)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "deck",
        value: deck,
        feasible: {
          kind: "range",
          minimum: hips,
          maximum: null,
          unit: "m",
        },
        reason:
          surface === undefined
            ? `${carrier} has no surface ${deck} to sit on`
            : `the ${across.toFixed(3)} m deck is narrower than the ${hips.toFixed(3)} m seated hips`,
        fix: "seat the rider on a sled deck at least as wide as the seated hips",
      });
    const armrests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> =
      {};
    for (const side of grip ?? []) {
      if (context.entry.holds[side] !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "grip",
          value: side,
          reason: `the ${side} hand holds ${context.entry.holds[side]}, so it cannot hold the sled`,
          fix: "grip with the free hand, or set the held prop down first",
        });
      const rail: IAutoMovieRigidTransform | undefined = sled.prepareSite?.(
        `${side}Rail`,
      )(context.offset);
      if (rail === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "grip",
          value: `${side}Rail`,
          reason: `${carrier} has no ${side}Rail for the ${side} hand`,
          fix: "give the sled side rail affordances, or ride without gripping",
        });
      armrests[side] = rail.position;
    }
    const params: IAutoMovieMotionHumanSit.IParams =
      Object.keys(armrests).length === 0
        ? seated
        : { ...seated, seat: { ...seated.seat, armrests } };
    return AutoMovieMotionHumanEveryday.sit({ ...context, params });
  }
}

function supportStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISupportStepParams>,
): IAutoMovieMotionHumanPrepared {
  const step = humanSurfaceSupportStep;
  return prepareWinterPlan(context, step, step.plan(context));
}

function prepareWinterPlan(
  context: IAutoMovieMotionHumanActionContext,
  law: Pick<IAutoMovieMotionHumanActionLaw, "interrupts" | "yields">,
  plan: IAutoMovieMotionHumanActionPlan,
  event?: { name: string; time: number },
): IAutoMovieMotionHumanPrepared {
  const motion: IHumanPlan = planHumanAction(plan, context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: motion.end, fixed: true, event: false }],
  });
  const yields = plan.yields ?? law.yields;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(
      event === undefined
        ? motion
        : {
            ...motion,
            events: [...motion.events, { name: event.name, time: event.time }],
          },
    ),
    parts: [],
    interrupts: law.interrupts,
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
    ...(yields === undefined ? {} : { yields }),
  });
}

/*
 * How far an ankle may lie from its binding's centre, metres: the binding's
 * half length along the foot (provisional).
 */
const BINDING: number = 0.08;

/*
 * How far a biting edge may lie from the snow plane, metres (provisional).
 */
const BITE: number = 0.02;

// The deck's width across the sled: its declared width, or its footprint's
// spread along the sled's X.
function span(deck: IAutoMovieAffordance): number {
  if (deck.width !== undefined) return deck.width;
  const xs: number[] = (deck.extent ?? []).map(
    (point: IAutoMovieVector3): number => point.x,
  );
  return xs.length === 0 ? 0 : Math.max(...xs) - Math.min(...xs);
}

function admitBindings(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide>,
  board: IAutoMovieMotionHumanPropReader,
): void {
  const ankles: readonly IAutoMovieVector3[] = [
    context.entry.feet.left.ankle,
    context.entry.feet.right.ankle,
  ];
  for (const binding of ["frontBinding", "rearBinding"] as const) {
    const site: IAutoMovieRigidTransform | undefined = board.prepareSite?.(
      binding,
    )(context.offset);
    const near: boolean =
      site !== undefined &&
      ankles.some(
        (ankle: IAutoMovieVector3): boolean =>
          Math.hypot(ankle.x - site.position.x, ankle.z - site.position.z) <=
          BINDING,
      );
    if (!near)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "on",
        value: binding,
        reason:
          site === undefined
            ? `${board.prop.subject} has no ${binding}`
            : `no foot stands within ${BINDING} m of the board's ${binding}`,
        fix: "step onto the board so each foot lands on its binding",
      });
  }
}

function admitEdge(
  board: IAutoMovieMotionHumanPropReader,
  edge: IAutoMovieMotionHumanScene.ISnowboardRide["edge"],
  t: number,
  snow: number,
): void {
  const other: IAutoMovieMotionHumanScene.ISnowboardRide["edge"] =
    edge === "leftEdge" ? "rightEdge" : "leftEdge";
  const biting: IAutoMovieRigidTransform | undefined = board.prepareSite?.(edge)(
    t,
  );
  const free: IAutoMovieRigidTransform | undefined = board.prepareSite?.(other)(
    t,
  );
  if (
    biting === undefined ||
    free === undefined ||
    biting.position.y >= free.position.y ||
    Math.abs(biting.position.y - snow) > BITE
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "edge",
      value: edge,
      reason:
        biting === undefined || free === undefined
          ? `${board.prop.subject} has no ${edge} and ${other}`
          : `at ${t.toFixed(3)} s the board's ${edge} is ${AutoMovieEngineVector3.distance(
              biting.position,
              { ...biting.position, y: snow },
            ).toFixed(
              3,
            )} m from the snow and ${biting.position.y < free.position.y ? "below" : "not below"} its ${other}`,
      fix: "roll the board's authored trajectory onto that edge on the snow plane at that second, or choose the other edge",
    });
}
