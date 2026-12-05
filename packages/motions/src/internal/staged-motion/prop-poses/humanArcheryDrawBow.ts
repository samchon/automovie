import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanAffordance } from "../../../affordance/AutoMovieMotionHumanAffordance";
import { motionHumanHeld } from "../../compose/motionHumanHeld";
import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * Draw the string back to the anchor, over `presentBow`: the string is read
 * where the bow arm carries the bow (`onBowArm`).
 */
export function humanArcheryDrawBow(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["archery"]["drawBow"]
  >,
): IAutoMovieMotionHumanPrepared {
  return {
    ...AutoMovieMotionHumanAffordance.operate(
      prepareToAnchor(prepareOnBowArm(context)),
    ),
    family: "operate",
  };
}

/**
 * The draw's context with the string drawn to the anchor: the archer draws to
 * the face, never to the bow's own limit, the string to the chin with the index
 * finger under the jaw (the under-chin anchor of target archery), so the
 * drawing hand lies below the face rather than in it. The travel is the
 * string's run along its slider from where it rests to the chin's surface
 * point, at most the travel the composition gives; a chin not ahead along the
 * draw keeps the given travel.
 * Parameter context: The draw's context, its bow read off the bow arm.
 * Returns: The context whose slider travel ends at the anchor.
 */
function prepareToAnchor(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["archery"]["drawBow"]
  >,
): IAutoMovieMotionHumanActionContext<
  IAutoMovieMotionHumanLexiconParams["archery"]["drawBow"]
> {
  const mechanism: IAutoMovieMotionHumanOperate.IMechanism =
    context.params.kind;
  if (mechanism.kind !== "slider" || mechanism.at.kind !== "prop")
    return context;
  const point: string = mechanism.at.point;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(
    mechanism.at.subject,
  );
  if (reader.prop.articulate === undefined) return context;
  const state: Readonly<Record<string, number>> =
    reader.state?.(context.offset) ?? {};
  const rest: number = state[point] ?? 0;
  const frame: IAutoMovieRigidTransform = reader.frame(context.offset);
  // The string's world point at a travel from its rest.
  const at: (travel: number) => IAutoMovieVector3 | undefined =
    prepareStringAt(reader.prop.articulate, state, point, rest, frame);
  const start: IAutoMovieVector3 | undefined = at(0);
  const along: IAutoMovieVector3 | undefined = at(mechanism.travel);
  if (start === undefined || along === undefined) return context;
  const run: number = AutoMovieEngineVector3.distance(start, along);
  if (run <= Number.EPSILON) return context;
  const chin: IAutoMovieVector3 = context.prepareAim({
    kind: "self",
    region: "chin",
  })(context.offset).point;
  // The drawing hand comes to rest against the chin: the string stops the
  // hand's thumb reach from its grip (in the operation's relaxed slider
  // grip) short of the chin, so the hand meets the jaw rather than entering
  // it.
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const thumb: number = AutoMovieEngineVector3.distance(
    humanHandPrepareOffset(context.body, side, "thumbTip", "relaxed")(
      DRAW_CURL,
    ).point,
    humanHandPrepareOffset(context.body, side, "grip")().point,
  );
  const toChin: number =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(chin, start),
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(along, start),
        1 / run,
      ),
    ) - thumb;
  if (toChin <= 0 || toChin >= run) return context;
  return {
    ...context,
    params: {
      ...context.params,
      kind: { ...mechanism, travel: mechanism.travel * (toChin / run) },
    },
  };
}

/**
 * The string's world point at a travel from its rest, found in the affordances
 * articulated at that travel, whose order the prop's author may change.
 * Parameter articulate: The prop's articulation.
 * Parameter state: The prop's slider state at the draw's start.
 * Parameter point: The string's affordance.
 * Parameter rest: The string's travel at the start.
 * Parameter frame: The prop's frame at the start.
 * Returns: The point of a travel, or undefined where the prop has no string.
 */
function prepareStringAt(
  articulate: NonNullable<IAutoMovieMotionHumanProp["articulate"]>,
  state: Readonly<Record<string, number>>,
  point: string,
  rest: number,
  frame: IAutoMovieRigidTransform,
): (travel: number) => IAutoMovieVector3 | undefined {
  return (travel: number): IAutoMovieVector3 | undefined => {
    const posed: IAutoMovieAffordance | undefined = articulate({
      ...state,
      [point]: rest + travel,
    }).affordances.find((a: IAutoMovieAffordance): boolean => a.id === point);
    return posed === undefined
      ? undefined
      : AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            posed.frame.translation,
          ),
        );
  };
}

/**
 * The finger curl over the relaxed shape the drawing hand holds the string in,
 * degrees: the slider grip `operate` takes a slider with (`operateHand`).
 */
const DRAW_CURL: number = 40;

/**
 * The draw's context with the bow read off the bow arm, never off the bow's
 * displayed frame. The bow is rigid in the other hand's grip frame
 * (`motionHumanHeld`, read at the entry), so the string the drawing
 * hand takes rides that grip. Over a carrier (the draw over `presentBow`), the
 * grip is the one the carrier's own bow-arm goal asks at the same instant, so
 * the string is where the raised arm puts the bow. On its own, the draw holds
 * the entry's posture, so the bow stays where the entry held it. Reading the
 * displayed bow instead would read the very posture being fitted, since the bow
 * hangs on this performer's own hand. A draw on a prop the other hand does not
 * hold is left as it is.
 * Parameter context: The draw's context.
 * Returns: The context whose bow reader and aim read the bow arm's grip.
 */
function prepareOnBowArm(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["archery"]["drawBow"]
  >,
): IAutoMovieMotionHumanActionContext<
  IAutoMovieMotionHumanLexiconParams["archery"]["drawBow"]
> {
  const mechanism: IAutoMovieMotionHumanOperate.IMechanism =
    context.params.kind;
  if (mechanism.kind === "insert" || mechanism.at.kind !== "prop")
    return context;
  const bow: string = mechanism.at.subject;
  const side: AutoMovieHumanSide =
    (context.params.hand ?? "right") === "left" ? "right" : "left";
  if (context.entry.holds[side] !== bow) return context;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(bow);
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    bow,
  );
  const entered: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const grip: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    side,
    "grip",
  )().point;
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  const carrier: IAutoMovieMotionHumanActionContext.ICarrier | undefined =
    context.carrier;
  function frame(t: number): IAutoMovieRigidTransform {
    if (carrier === undefined) return entered;
    const goal: IAutoMovieHumanLimbGoal | undefined = carrier.posture(
      t - context.offset,
    ).limbs[limb];
    // A goal in a bone's frame or without a turn names no world grip; the
    // bow is then kept where the entry held it.
    if (
      goal === undefined ||
      goal.on !== undefined ||
      goal.rotation === undefined
    )
      return entered;
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(goal.rotation, grip),
    );
    return {
      position: AutoMovieEngineVector3.add(
        socket,
        AutoMovieEngineQuaternion.rotateVector(
          goal.rotation,
          held.frame.position,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(goal.rotation, held.frame.rotation),
      ),
    };
  }
  const heldBow: IAutoMovieMotionHumanPropReader = { ...reader, frame };
  function position(
    t: number,
    contact: IAutoMovieAffordance,
  ): ReturnType<ReturnType<IAutoMovieMotionHumanActionContext["prepareAim"]>> {
    const shown: IAutoMovieRigidTransform = frame(t);
    return {
      point: AutoMovieEngineVector3.add(
        shown.position,
        AutoMovieEngineQuaternion.rotateVector(
          shown.rotation,
          contact.frame.translation,
        ),
      ),
      normal: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          shown.rotation,
          contact.frame.rotation,
        ),
        { x: 0, y: 1, z: 0 },
      ),
    };
  }
  return {
    ...context,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === bow ? heldBow : context.prop(subject),
    prepareAim: (
      target: IAutoMovieMotionTarget,
    ): ReturnType<IAutoMovieMotionHumanActionContext["prepareAim"]> => {
      if (target.kind !== "prop" || target.subject !== bow)
        return context.prepareAim(target);
      const id: string = target.point;
      const local = (a: IAutoMovieAffordance): boolean => a.id === id;
      const { articulate }: IAutoMovieMotionHumanProp = reader.prop;
      const rest = reader.prop.affordances ?? [];
      const slot: number = rest.findIndex(local);
      if (articulate === undefined) {
        const contact: IAutoMovieAffordance | undefined = rest[slot];
        return contact === undefined
          ? context.prepareAim(target)
          : (t: number) => position(t, contact);
      }
      const narrow = AutoMovieMotionHumanObject.articulateSite(reader.prop);
      return (t: number) => {
        const state = reader.state?.(t) ?? {};
        const single = narrow?.call(reader.prop, id, state);
        if (single !== undefined) return position(t, single);
        const posed: IAutoMovieMotionHumanProp.IPosed = articulate.call(
          reader.prop,
          state,
        );
        const expected = posed.affordances[slot];
        // Preserve the fallback for providers outside the fixed-slot contract.
        const contact: IAutoMovieAffordance | undefined =
          expected?.id === id ? expected : posed.affordances.find(local);
        if (contact === undefined) return context.prepareAim(target)(t);
        return position(t, contact);
      };
    },
  };
}
