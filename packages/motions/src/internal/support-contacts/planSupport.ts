import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBodyFloorShapes } from "../body-fit/prepareBodyFloorShapes";
import { prepareStandClearArms } from "../body-kinematics/prepareStandClearArms";
import { prepareSupportAssist } from "../body-kinematics/prepareSupportAssist";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { type ISupportStepKey } from "../locomotion/ISupportStepKey";
import { type ISupportStepped } from "../locomotion/ISupportStepped";
import { type ISupportTrajectoryStaged } from "../locomotion/ISupportTrajectoryStaged";
import { SUPPORT_MISS } from "../locomotion/SUPPORT_MISS";
import { SUPPORT_SECONDS } from "../locomotion/SUPPORT_SECONDS";
import { standQuietKey } from "../locomotion/standQuietKey";
import { supportPlan } from "../locomotion/supportPlan";
import { prepareSupportPostures } from "../motion-compiler/support/prepareSupportPostures";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IElevatedHeel } from "./IElevatedHeel";
import { type ISupportContactPlaced } from "./ISupportContactPlaced";
import { type ISupportContactStance } from "./ISupportContactStance";
import { type ISupportPlanKey } from "./ISupportPlanKey";
import { type ISupportTrajectoryTrajectory } from "./ISupportTrajectoryTrajectory";
import type { Point } from "./Point";
import { type SupportContactForm } from "./SupportContactForm";
import { type SupportContactPlace } from "./SupportContactPlace";
import { type SupportFloorLaid } from "./SupportFloorLaid";
import { type SupportKeySolve } from "./SupportKeySolve";
import { type SupportStepLocated } from "./SupportStepLocated";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { prepareSupportContactOnSurface } from "./prepareSupportContactOnSurface";
import { prepareSupportElevatedHeel } from "./prepareSupportElevatedHeel";
import { prepareSupportFloor } from "./prepareSupportFloor";
import { prepareSupportKeySolved } from "./prepareSupportKeySolved";
import { prepareSupportPreferredPosture } from "./prepareSupportPreferredPosture";
import { prepareSupportStep } from "./prepareSupportStep";
import { prepareSupportTrajectoryLevels } from "./prepareSupportTrajectoryLevels";
import { supportContactPlacements } from "./supportContactPlacements";
import { supportContactsByIdentity } from "./supportContactsByIdentity";
import { supportTransition } from "./supportTransition";

/**
 * Plan a support sequence.
 * Parameter context: The action's context.
 * Parameter trajectory: A staged route's waypoints, level feet and window reader; the
 * ordinary sequence when absent.
 * Parameter braced: Whether both hands brace on a rigid aid frame throughout,
 * as on a walker, so every key keeps the body's roll (`supportKey.solved`);
 * unbraced when absent.
 * Parameter eventsOf: Optional extension of the solved events by stance.
 * Returns: The plan.
 * When there is no stance, a stance's seconds are not
 * positive, or a key posture leaves a contact more than `MISS` off its
 * target.
 */
export function planSupport(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
  trajectory?: ISupportTrajectoryTrajectory,
  braced: boolean = false,
  eventsOf?: (
    events: readonly IAutoMovieMotionEvent[],
    stances: readonly IAutoMovieMotionHumanBase.ISupportStanceEvents[],
  ) => IAutoMovieMotionEvent[],
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null> {
  const body: IAutoMovieMotionHumanBody = context.body;
  // Each contact marked by the stance it was set down in.
  const authored: readonly IAutoMovieMotionHumanSupport.IStance[] =
    context.params.stances;
  const stances: readonly ISupportContactStance[] =
    trajectory?.placements ??
    supportContactPlacements(
      context.params.assist === undefined || authored.length === 0
        ? authored
        : [
            ...authored.slice(0, -1),
            { ...authored.at(-1)!, prefer: standQuietKey(body) },
          ],
    );
  if (stances.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "stances",
      value: 0,
      reason: "a support sequence needs at least one stance",
      fix: "give the stances the body rests on, in order",
    });
  const opening: ISupportContactStance | undefined =
    trajectory?.openingStance === true ? stances[0] : undefined;
  const first: number = opening === undefined ? 0 : 1;

  // A move takes time: a key reached in no time would carry the body
  // between postures at an unbounded speed.
  for (let i: number = first; i < stances.length; ++i) {
    const { duration }: ISupportContactStance = stances[i]!;
    if (duration !== undefined) {
      const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
        "seconds",
        duration,
        {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "s",
        },
      );
      if (!admitted.success) return admitted;
    }
  }

  // The posture the body enters with, by its joint angles: the preference
  // every key stays nearest to.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const preferred: IAutoMovieMotionHumanPosture = {
    root: entry.root,
    yaw: entry.yaw,
    pitch: entry.pitch,
    roll: entry.roll,
    joints: Object.fromEntries(
      context.entry.pose.joints.map(
        (
          j: IAutoMovieJointPose,
        ): [AutoMovieHumanoidBone, readonly [number, number, number]] => [
          j.bone,
          [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0],
        ],
      ),
    ),
    limbs: {},
  };

  // Each stance's key second: the end of its move, the instant its key is
  // solved at.
  const ends: number[] = [];
  for (const stance of stances)
    ends.push((ends.at(-1) ?? 0) + (stance.duration ?? SUPPORT_SECONDS));

  // Each contact's target. A prop moves on its own track, which the scene
  // knows at every second, so a contact on a prop is read where the prop
  // stands at the key that places it (a hand on a crutch the walk carries
  // forward); every other target is read once at the start, a partner's
  // pose being unsettled while the schedule is still being placed.
  const on: IAutoMovieMotionTarget | undefined = context.params.on;
  const contacts: ReturnType<typeof supportContactsByIdentity> =
    supportContactsByIdentity(stances.flatMap(({ contacts }) => contacts));
  const heelContact: ISupportContactPlaced | undefined = contacts.find(
    (contact) => contact?.socket === "heel",
  );
  const selected: IAutoMovieResult<IElevatedHeel | undefined, IAutoMovieMotionError, null> =
    heelContact === undefined
      ? { success: true, value: undefined }
      : prepareSupportElevatedHeel(context, stances, heelContact, ends.at(-1)!);
  if (!selected.success) return selected;
  const heel: IElevatedHeel | undefined = selected.value;
  const surfaces: readonly (
    | ReturnType<typeof prepareSupportContactOnSurface>
    | undefined
  )[] = Array.from(contacts, (contact: ISupportContactPlaced | undefined) =>
    contact?.target === "on"
      ? prepareSupportContactOnSurface(body, contact)
      : undefined,
  );
  // The aim of each contact's target, by identity, and of the surface.
  const aims: readonly (
    | ReturnType<typeof context.prepareAim>
    | undefined
  )[] = Array.from(
    contacts,
    (
      contact: ISupportContactPlaced | undefined,
    ): ReturnType<typeof context.prepareAim> | undefined => {
      if (heel !== undefined && contact?.identity === heel.identity)
        return (): ReturnType<ReturnType<typeof context.prepareAim>> => ({ success: true, value: heel.aim });
      if (contact?.target === undefined || contact.target === "on")
        return undefined;
      // A route's own staged place for the contact, read by its identity.
      const staged: ISupportTrajectoryStaged | undefined =
        trajectory?.staged?.(contact);
      return staged === undefined
        ? context.prepareAim(contact.target)
        : (): ReturnType<ReturnType<typeof context.prepareAim>> => ({ success: true, value: staged });
    },
  );
  const aimOn: ReturnType<typeof context.prepareAim> | undefined =
    on === undefined ? undefined : context.prepareAim(on);
  const aimErrors: IAutoMovieMotionError[] = [];
  function at(c: ISupportContactPlaced, t: number = 0): Point {
    if (c.target === undefined) return null;
    const reading: ReturnType<ReturnType<typeof context.prepareAim>> =
      c.target === "on"
        ? aimOn!(context.offset + (on?.kind === "prop" ? t : 0))
        : aims[c.identity]!(context.offset + (c.target.kind === "prop" ? t : 0));
    sampledWarnings.push(...(reading.warnings ?? []));
    if (!reading.success) {
      aimErrors.push(...reading.errors);
      return null;
    }
    return c.target === "on"
      ? surfaces[c.identity]!(reading.value.point, entry.yaw)
      : reading.value.point;
  }

  function missingSurface(
    onStance: readonly ISupportContactPlaced[],
    time: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
    if (on !== undefined) return undefined;
    const contact: ISupportContactPlaced | undefined =
      onStance.find(
        (placed: ISupportContactPlaced): boolean => placed.target === "on",
      );
    if (contact === undefined) return undefined;
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "on",
      value: contact.part,
      reason: `the ${contact.part} is placed on the action's surface, and none is given`,
      fix: "give the surface the row's contacts touch as `on`",
    }], time, entry.root);
  }

  const assistance: ReturnType<typeof prepareSupportAssist> = prepareSupportAssist(
    context,
  );
  if (
    !assistance.success &&
    (assistance.value === null ||
    assistance.value.phases <= first)
  )
    return withContactWarnings({ ...assistance, value: null }, selected);
  const { read: paired, phases: available }: NonNullable<typeof assistance.value> = assistance.value!;
  const expectedOpening: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined =
    missingSurface(opening?.contacts ?? stances[0]!.contacts, 0);
  if (expectedOpening !== undefined)
    return withContactWarnings(expectedOpening, selected, assistance);
  const sampledWarnings: IAutoMovieMotionError[] = [
    ...(selected.warnings ?? []),
    ...(assistance.warnings ?? []),
  ];
  const floor: ReturnType<typeof prepareSupportFloor> = prepareSupportFloor(
    body,
    context.entry,
    opening === undefined ? stances[0]!.contacts : [],
    (c: ISupportContactPlaced): Point => paired?.(c)(0) ?? at(c),
    context,
  );
  if (aimErrors.length !== 0)
    return withContactWarnings({ success: false, value: null, errors: aimErrors }, { warnings: sampledWarnings });
  if (
    heel !== undefined &&
    floor.inherited.some((contact) => contact.identity === heel.identity)
  ) {
    const checked: ReturnType<IElevatedHeel["check"]> = heel.check();
    if (!checked.success)
      return withContactWarnings(checked, { warnings: sampledWarnings });
    sampledWarnings.push(...(checked.warnings ?? []));
  }
  const locate =
    (phase: number, t: number): SupportStepLocated =>
    (laid: SupportFloorLaid): SupportContactPlace =>
    (c: ISupportContactPlaced): Point =>
      paired?.(c)(phase) ?? at(c, t) ?? laid[c.identity] ?? null;

  // Root translation may differ at the bridge and its following stance.
  // Both place the same authored angular configuration and floor shape.
  const poses = new Map<NonNullable<ISupportContactStance["prefer"]>, IAutoMovieMotionHumanLieDown.IPose>();
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  const settle = prepareSupportPostures(context, preferred);
  for (let i = 0; i < Math.min(stances.length, available); ++i) {
    const posture = stances[i]!.prefer;
    if (posture === undefined || poses.has(posture)) continue;
    const placed = settle({ posture }, `stances[${i}].prefer`, ends[i]!);
    if (!placed.success) return withContactWarnings(placed, { warnings: sampledWarnings });
    sampledWarnings.push(...(placed.warnings ?? []));
    uses.push(...placed.value.uses);
    poses.set(posture, placed.value.posture);
  }
  const preference: ReturnType<typeof prepareSupportPreferredPosture> =
    prepareSupportPreferredPosture(body, preferred, poses);

  // A trajectory's level feet keep their heels level on their fixture.
  const heels: ReturnType<typeof prepareSupportTrajectoryLevels> =
    prepareSupportTrajectoryLevels(body, trajectory);

  // Every key and swing on this body shares the same anatomical datums.
  const demandedToes: Set<"leftToes" | "rightToes"> = new Set();
  for (const stance of stances.slice(0, available))
    for (const contact of stance.contacts)
      if (contact.socket !== "heel" && contact.part.endsWith("Foot"))
        demandedToes.add(contact.part === "leftFoot" ? "leftToes" : "rightToes");
  const form: SupportContactForm = prepareSupportContactForm(
    body,
    true,
    heel?.aim.normal,
    [...demandedToes],
  );
  const bodyShapes: ReturnType<typeof prepareBodyFloorShapes> =
    prepareBodyFloorShapes(body);
  const solve: SupportKeySolve = prepareSupportKeySolved(
    body,
    SUPPORT_MISS,
    form,
    braced,
    heel === undefined
      ? trajectory?.fixedStation
      : (contact) => contact.identity === heel.identity,
    context,
    bodyShapes,
    context.params.assist?.role === "helped",
  );
  const transfers: ReturnType<typeof supportTransition>[] =
    stances.slice(0, available).map(supportTransition);
  const step: ReturnType<typeof prepareSupportStep> | undefined =
    transfers.some(({ moved }): boolean => moved.length !== 0)
      ? prepareSupportStep({
          body,
          form,
          solve,
          heels,
          record: floor.record,
          trajectory,
        })
      : undefined;

  // A key's solve starts from the nearest posture that already bears on
  // its contacts: an l1 penalty method started from a far parent can stop
  // at a stationary point of the violation (Nocedal and Wright 2006,
  // chapter 17). The first stance starts from its stated posture, else
  // the entry; every later key from the key before, which bears on all its
  // contacts but the one being set down.
  const keys: ISupportStepKey[] = [
    {
      posture: preferred,
      time: 0,
      name: "start",
      contacts: opening?.contacts ?? floor.inherited,
      located: locate(0, 0),
      legs: [],
    },
  ];
  // The latest key before the last one (the solve's own `from`) that bore on
  // the same parts in the same ways as a key's contacts: a stance returned to
  // (the feet set back beside the hands after a handstand) bore there before,
  // so that key seeds its solve where the merit finds it the least violated.
  // A part set down anew is a new contact by identity, so the parts and their
  // kinds are compared.
  function bore(
    on: readonly ISupportContactPlaced[],
  ): IAutoMovieMotionHumanPosture[] {
    for (let k: number = keys.length - 2; k >= 0; --k) {
      const key: ISupportStepKey = keys[k]!;
      if (
        key.contacts.length === on.length &&
        on.every((c: ISupportContactPlaced): boolean =>
          key.contacts.some(
            (p: ISupportContactPlaced): boolean =>
              p.part === c.part && p.kind === c.kind,
          ),
        )
      )
        return [key.posture];
    }
    return [];
  }
  // The floor places so far, which every key's place reads.
  let laid: SupportFloorLaid = floor.laid;
  // Repetitions may return to the same authored shape between unlike
  // keys. Group by authored shape and match the active contact parts, kinds
  // and target bindings so repeated prop-support cycles (e.g. step-ups onto
  // and off a box) reuse their solved stances without accumulating drift.
  const returned: Map<NonNullable<ISupportContactStance["prefer"]>, ISupportStepKey[]> = new Map();
  function rememberReturned(
    preferKey: NonNullable<ISupportContactStance["prefer"]>,
    stepKey: ISupportStepKey,
  ): void {
    const bucket: ISupportStepKey[] = returned.get(preferKey) ?? [];
    const sameIdx: number = bucket.findIndex(
      (entry: ISupportStepKey): boolean =>
        entry.contacts.length === stepKey.contacts.length &&
        entry.contacts.every((c: ISupportContactPlaced): boolean =>
          stepKey.contacts.some(
            (s: ISupportContactPlaced): boolean =>
              s.part === c.part && s.kind === c.kind && s.target === c.target,
          ),
        ),
    );
    if (sameIdx >= 0) bucket[sameIdx] = stepKey;
    else bucket.push(stepKey);
    returned.set(preferKey, bucket);
  }
  function findReturned(
    preferKey: NonNullable<ISupportContactStance["prefer"]> | undefined,
    activeContacts: readonly ISupportContactPlaced[],
  ): ISupportStepKey | undefined {
    if (preferKey === undefined) return undefined;
    const bucket: ISupportStepKey[] | undefined = returned.get(preferKey);
    if (bucket === undefined) return undefined;
    return bucket.find(
      (entry: ISupportStepKey): boolean =>
        entry.contacts.length === activeContacts.length &&
        entry.contacts.every((c: ISupportContactPlaced): boolean =>
          activeContacts.some(
            (s: ISupportContactPlaced): boolean =>
              s.part === c.part && s.kind === c.kind && s.target === c.target,
          ),
        ),
    );
  }
  let time: number = 0;
  // Scoped strictly to this single `planSupport` preparation call and discarded
  // before returning; every reused lift key is validated against full merit.
  const solvedLifts: Map<string, IAutoMovieMotionHumanPosture> = new Map();
  const events: IAutoMovieMotionHumanBase.ISupportStanceEvents[] | undefined =
    eventsOf === undefined ? undefined : [];
  function fitStance(
    i: number,
  ): IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
    const stance: ISupportContactStance = stances[i]!;
    const missing: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined =
      missingSurface(stance.contacts, ends[i]!);
    if (missing !== undefined) return missing;
    const move: number = stance.duration ?? SUPPORT_SECONDS;
    const located: SupportStepLocated = locate(i, ends[i]!);
    const before: ISupportStepKey = keys[keys.length - 1]!;
    const { previous, kept, added, moved, from, stationary } = transfers[i]!;
    if (
      stationary &&
      i > first &&
      trajectory === undefined &&
      paired === undefined &&
      heel === undefined
    ) {
      time = ends[i]!;
      keys.push({
        posture: before.posture,
        time,
        name: stance.event ?? `stance${i}`,
        contacts: stance.contacts,
        located,
        legs: [],
      });
      events?.push({ stance: keys.length - 2, bear: undefined });
      return { success: true, value: undefined };
    }
    const prefer: ReturnType<typeof preference> = preference(stance);
    let bear: number | undefined;
    if (step !== undefined && moved.length > 0) {
      // The lift still stands in the stance it leaves: it keeps that
      // stance's posture and starts from the key before; the set-down
      // places the limb where the stance it arrives at lays it, from the
      // lift, which holds every support but the swinging limb's.
      const prevMatch: ISupportStepKey | undefined =
        trajectory === undefined && paired === undefined
          ? findReturned(stance.prefer, stance.contacts)
          : undefined;
      const repeatedForStep: IAutoMovieMotionHumanPosture | undefined =
        prevMatch?.posture;
      const movedStep: ReturnType<typeof step> = step({
        index: i,
        before: before.posture,
        laid,
        moved,
        from,
        kept,
        added,
        stance,
        old: before.located,
        located,
        leaving: preference({ ...stances[i - 1]!, contacts: previous }),
        arriving: prefer,
        ...(repeatedForStep === undefined ? {} : { repeated: repeatedForStep }),
        solvedLifts,
        time,
        move,
      });
      sampledWarnings.push(...(movedStep.warnings ?? []));
      if (!movedStep.success) return movedStep;
      const stepped: ISupportStepped = movedStep.value;
      keys.push(...stepped.keys);
      if (events !== undefined) bear = keys.length - 2;
      laid = stepped.laid;
    } else if (
      i > 0 &&
      (added.length > 0 || (paired !== undefined && i === 1))
    ) {
      const union: ISupportContactPlaced[] = [...previous, ...added];
      // The helped performer sets the feet down halfway from take to seat.
      // The helper needs the same grip key to follow the same timed trajectory.
      time += move / 2;
      const midway: SupportStepLocated =
        paired !== undefined && i === 1 ? locate(i - 0.5, time) : located;
      const place: SupportContactPlace = midway(laid);
      const heldAt: ReturnType<SupportKeySolve> = solve(
        prefer(before.posture, place),
        before.posture,
        union,
        place,
        `bear${i}`,
        heels(union, place),
        false,
        stance.prefer !== undefined,
        bore(union),
        time,
      );
      sampledWarnings.push(...(heldAt.warnings ?? []));
      if (!heldAt.success) return heldAt;
      const posture: IAutoMovieMotionHumanPosture = heldAt.value;
      keys.push({
        posture,
        time,
        name: `bear${i}`,
        contacts: union,
        located: midway,
        legs: [],
      });
      if (events !== undefined) bear = keys.length - 2;
      laid = floor.record(laid, posture, union);
    }
    // Use the same instant as the placed contacts. Adding the lift and
    // set-down intervals can end the track just before its final sample.
    time = ends[i]!;
    const prior: ISupportStepKey = keys.at(-1)!;
    const place: SupportContactPlace = located(laid);
    const intended: IAutoMovieMotionHumanPosture = prefer(prior.posture, place);
    const bearing: ReturnType<typeof supportContactsByIdentity> =
      supportContactsByIdentity(prior.contacts);
    const lastStance: ISupportContactStance | undefined = stances[i - 1];
    // A stepping foot has already landed in this stance's preference.
    // A stationary floor and an unchanged contact set carry that exact
    // admitted posture through the remaining hold without re-solving.
    const landed: boolean = moved.length > 0 && prior !== before &&
      trajectory === undefined && paired === undefined &&
      stance.contacts.every((c: ISupportContactPlaced): boolean => c.target === undefined);
    const held: boolean =
      (landed || stance.prefer === undefined ||
        (lastStance !== undefined && lastStance.prefer === stance.prefer &&
          lastStance.turn === stance.turn)) &&
      prior.located === located &&
      prior.contacts.length === stance.contacts.length &&
      stance.contacts.every(
        (c: ISupportContactPlaced): boolean =>
          bearing[c.identity] !== undefined,
      );
    if (landed && held && heel === undefined) {
      keys.push({
        posture: prior.posture,
        time,
        name: stance.event ?? `stance${i}`,
        contacts: stance.contacts,
        located,
        legs: [],
      });
      if (stance.prefer !== undefined)
        rememberReturned(stance.prefer, keys.at(-1)!);
      events?.push({ stance: keys.length - 2, bear });
      laid = floor.record(laid, prior.posture, stance.contacts);
      return { success: true, value: undefined };
    }
    const repeated: ISupportStepKey | undefined =
      trajectory === undefined && paired === undefined
        ? findReturned(stance.prefer, stance.contacts)
        : undefined;
    const fitted: ReturnType<SupportKeySolve> = solve(
      intended,
      i === 0 && stance.prefer !== undefined ? intended : prior.posture,
      stance.contacts,
      place,
      `stance${i}`,
      heels(stance.contacts, place),
      held,
      stance.prefer !== undefined,
      bore(stance.contacts),
      time,
      repeated !== undefined && repeated.posture.yaw === intended.yaw &&
      repeated.contacts.length === stance.contacts.length &&
      repeated.contacts.every((c: ISupportContactPlaced, k: number): boolean =>
        c.identity === stance.contacts[k]!.identity,
      ) ? repeated.posture : undefined,
    );
    sampledWarnings.push(...(fitted.warnings ?? []));
    if (!fitted.success) return fitted;
    let posture: IAutoMovieMotionHumanPosture = fitted.value;
    // A final upright foot-only standing stance with unauthored arms may place
    // the thighs wider than the quiet stance (e.g. exiting a handstand after a
    // wide tumble landing); abduct hanging relaxed arms just enough so the
    // digits clear the thighs before the next action begins.
    if (
      i === stances.length - 1 &&
      Math.abs(posture.pitch) < 15 &&
      Math.abs(posture.roll) < 15 &&
      stance.contacts.every((c: ISupportContactPlaced): boolean => c.part.endsWith("Foot")) &&
      stance.prefer?.joints.leftUpperArm === undefined &&
      stance.prefer?.joints.rightUpperArm === undefined
    ) {
      const cleared: ReturnType<ReturnType<typeof prepareStandClearArms>> =
        prepareStandClearArms(body)([posture]);
      if (cleared.success) {
        posture = {
          ...posture,
          joints: { ...posture.joints, ...cleared.value },
        };
      }
    }
    if (heel !== undefined) {
      const checked: ReturnType<IElevatedHeel["check"]> = heel.check(
        posture,
        time,
      );
      sampledWarnings.push(...(checked.warnings ?? []));
      if (!checked.success) return checked;
    }
    keys.push({
      posture,
      time,
      name: stance.event ?? `stance${i}`,
      contacts: stance.contacts,
      located,
      legs: [],
    });
    if (
      trajectory === undefined &&
      paired === undefined &&
      stance.prefer !== undefined
    )
      rememberReturned(stance.prefer, keys.at(-1)!);
    events?.push({ stance: keys.length - 2, bear });
    laid = floor.record(laid, posture, stance.contacts);
    return { success: true, value: undefined };
  }
  let failure: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined;
  for (let i: number = first; i < Math.min(stances.length, available); ++i) {
    const count: number = keys.length;
    const completed: number = events?.length ?? 0;
    const priorFloor: SupportFloorLaid = laid;
    const priorTime: number = time;
    const read: IAutoMovieResult<ReturnType<typeof fitStance>, IAutoMovieMotionError, null> =
      readHumanValidation(
        context,
        (): ReturnType<typeof fitStance> => fitStance(i),
        priorTime,
      );
    const fitted: ReturnType<typeof fitStance> = read.success
      ? read.value
      : read;
    if (fitted.success && aimErrors.length === 0) continue;
    // A missing authored target cannot be replaced with a solved floor place.
    failure = aimErrors.length !== 0
      ? { success: false, value: null, errors: aimErrors.splice(0) }
      : fitted.success ? undefined : fitted;
    // A failed transfer cannot publish the bear or lift keys before its
    // unfinished stance. Keep the last complete stance and its floor places.
    keys.length = count;
    if (events !== undefined) events.length = completed;
    laid = priorFloor;
    time = priorTime;
    break;
  }
  const errors: readonly IAutoMovieMotionError[] = [
    ...(assistance.success ? [] : assistance.errors),
    ...(failure?.errors ?? []),
  ];
  const incomplete: boolean = !assistance.success || failure !== undefined;
  if (incomplete && keys.length === 1)
    return withContactWarnings({ success: false, value: null, errors }, { warnings: sampledWarnings });
  const places: SupportFloorLaid = laid;
  const validated: IAutoMovieResult<ReturnType<typeof supportPlan>, IAutoMovieMotionError, null> =
    readHumanValidation(context, (): ReturnType<typeof supportPlan> =>
      supportPlan(
        context,
        keys.map(
          ({ located, ...key }: ISupportStepKey): ISupportPlanKey => ({
            ...key,
            place: located(places),
          }),
        ),
        time,
        opening === undefined ? entry : preferred,
        trajectory,
        bodyShapes,
      ),
    );
  const prepared: ReturnType<typeof supportPlan> = validated.success
    ? validated.value
    : validated;
  sampledWarnings.push(...(prepared.warnings ?? []));
  const notices: Pick<ReturnType<typeof planSupport>, "warnings"> =
    sampledWarnings.length === 0 ? {} : { warnings: sampledWarnings };
  if (aimErrors.length !== 0)
    return { success: false, value: null, errors: [...errors, ...aimErrors, ...(prepared.success ? [] : prepared.errors)], ...notices };
  if (!prepared.success)
    return { ...prepared, errors: [...errors, ...prepared.errors], ...notices };
  const plan: IAutoMovieMotionHumanActionPlan = uses.length === 0
    ? prepared.value
    : { ...prepared.value, variations: [...uses, ...(prepared.value.variations ?? [])] };
  if (incomplete) return { success: false, value: plan, errors, ...notices };
  return {
    success: true,
    value: events === undefined
      ? plan
      : {
          ...plan,
          events: eventsOf!(plan.events, events),
        },
    ...notices,
  };
}
