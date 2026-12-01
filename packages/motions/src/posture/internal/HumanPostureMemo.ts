import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One body's resolved postures, each distinct input solved once.
 *
 * A posture resolve (assembly, the ordered limb fits and the digits) is a pure
 * function of the body, the posture, the continuation seeds, the requested
 * bones and the projector: it reads no clock, performance or other mutable
 * state, and a lent FK reader supplies exact FK only. Readers ask the same
 * resolve again and again (an arm plan's reads, a grasp search, a blade's
 * anchor, an overlay's legs, each re-read by the next reader of the same
 * instant): on the stock scenes 32% (workshop) to 68% (sword-drill) of the
 * owned resolves repeat an earlier one exactly. Each repeat is answered from
 * the first solve, so the result is the same to the bit and only its cost
 * changes.
 *
 * Each body keeps its own memo, released with the body (a `WeakMap`), holding
 * at most `CAPACITY` results and dropping the least recently used beyond it.
 * Every result is stored as its own copy (`copy`) and every hit hands out a
 * fresh one, so no caller shares a record with the memo or with another
 * caller. A solve that throws stores nothing.
 */
export namespace HumanPostureMemo {
  /*
   * Results one body keeps, the least recently used dropped beyond it.
   *
   * A repeat is answered while fewer than `CAPACITY` other inputs were
   * resolved on the body since its last use (its reuse distance). On the
   * stock scenes the largest measured is 2,613 (workshop; sword-drill's is
   * 908), so the next power of two keeps every measured repeat; a longer one
   * is solved again, the same result at the cost of a solve. An entry holds
   * its key (the canonical input text, about 2-3 kB) and the stored result (a
   * pose of one record a bone with its seeds and values, about 4 kB as JSON,
   * some 10 kB as objects), so one body's memo holds at most about 50 MB.
   */
  export const CAPACITY: number = 4096;

  /*
   * Resolve a posture through the body's memo.
   * Parameter body: The performer's body; its memo lives and dies with it.
   * Parameter posture: The posture; read for its key only.
   * Parameter near: Each limb's nearby fit to continue, part of the key.
   * Parameter requested: The bones demanded, part of the key; absent, all.
   * Parameter projection: The projector passed along, by identity; absent, the
   * body's own.
   * Parameter solve: The resolve itself, run on a miss.
   * Returns: The resolve's result, a record set no other caller holds.
   */
  export function resolve(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear,
    requested: ReadonlySet<AutoMovieHumanoidBone> | undefined,
    projection: IAutoMovieMotionHumanPosture.Projection | undefined,
    solve: () => IAutoMovieMotionHumanResolveHumanPosture.ISeeded,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    let memo: IMemo | undefined = MEMOS.get(body);
    if (memo === undefined) {
      memo = { entries: new Map(), identities: new WeakMap(), next: 0 };
      MEMOS.set(body, memo);
    }
    const key: string = keyOf(memo, posture, near, requested, projection);
    const known: IAutoMovieMotionHumanResolveHumanPosture.ISeeded | undefined =
      memo.entries.get(key);
    if (known !== undefined) {
      // Most recently used last, so the first key is the one to drop.
      memo.entries.delete(key);
      memo.entries.set(key, known);
      return copy(known);
    }
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = solve();
    memo.entries.set(key, copy(solved));
    if (memo.entries.size > CAPACITY)
      memo.entries.delete(memo.entries.keys().next().value!);
    return solved;
  }
}

/*
 * One body's memo: its results by key, most recently used last, and the
 * numbers that stand for objects read by identity.
 */
interface IMemo {
  entries: Map<string, IAutoMovieMotionHumanResolveHumanPosture.ISeeded>;
  identities: WeakMap<object, number>;
  next: number;
}

const MEMOS: WeakMap<IAutoMovieMotionHumanBody, IMemo> = new WeakMap();

/*
 * A copy of a resolve's result no reader shares: every array and plain record
 * built afresh member by member, in its own key order, an `undefined` member,
 * an array's hole, -0 and NaN kept as they are, and every other primitive
 * taken as it is. A result is plain data (a pose's records, the seeds and
 * values), which `structuredClone` copies through its serialisation at about
 * five times the cost; a value of any other kind (a class instance, a typed
 * array, a map) still goes through `structuredClone`. Two members holding one
 * record come out as two records, which only a reader that writes through one
 * member and reads through the other could tell.
 */
function copy<T>(value: T): T {
  if (typeof value !== "object" || value === null) return value;
  if (Array.isArray(value)) {
    const out: unknown[] = new Array<unknown>(value.length);
    for (let i: number = 0; i < value.length; ++i)
      if (i in value) out[i] = copy(value[i]);
    return out as T;
  }
  const prototype: object | null = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null)
    return structuredClone(value);
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value))
    out[key] = copy((value as Record<string, unknown>)[key]);
  return out as T;
}

/*
 * The canonical text of a resolve's input. Every number is written exactly
 * (its shortest round-trip decimal, negative zero apart from zero), every
 * string as JSON, so two inputs share a key only when every value they hold
 * is the same. Records (joints, limbs, digits, near) are written in their own
 * key order, an `undefined` entry included, as their readers iterate them.
 * Two kinds of value are read by identity: a function (the projector) and a
 * physical shape. A shape is an asset, built once and never rewritten (a
 * hull's optional faces only derive from its points), while its placement
 * (`IFramed.pose`) is written by value. A field a contract gains fails to
 * compile in its writer table (`fields`) until it joins the key: by value,
 * or by identity where it holds functions or assets.
 */
function keyOf(
  memo: IMemo,
  posture: IAutoMovieMotionHumanPosture,
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
  requested: ReadonlySet<AutoMovieHumanoidBone> | undefined,
  projection: IAutoMovieMotionHumanPosture.Projection | undefined,
): string {
  const out: IWriter = { text: "", memo };
  POSTURE(out, posture);
  record(out, near, NEAR);
  if (requested === undefined) out.text += "~";
  else {
    out.text += "[";
    for (const bone of requested) out.text += JSON.stringify(bone) + ",";
    out.text += "]";
  }
  out.text += projection === undefined ? "~" : `#${identity(memo, projection)}`;
  return out.text;
}

interface IWriter {
  text: string;
  memo: IMemo;
}

type Write<T> = (out: IWriter, value: T) => void;

/*
 * A writer of every field of an object type, in one fixed order. The table
 * names each field of `T`, optional ones included, so a field added to the
 * contract fails to compile here until it joins the key.
 */
function fields<T extends object>(table: {
  [K in keyof Required<T>]: Write<NonNullable<T[K]>>;
}): Write<T> {
  const keys: (keyof T)[] = Object.keys(table) as (keyof T)[];
  return (out: IWriter, value: T): void => {
    out.text += "{";
    for (const key of keys) {
      const field: T[keyof T] = value[key];
      if (field === undefined) out.text += "~";
      else
        (table[key] as Write<NonNullable<T[keyof T]>>)(
          out,
          field as NonNullable<T[keyof T]>,
        );
      out.text += ";";
    }
    out.text += "}";
  };
}

function record<K extends string, V>(
  out: IWriter,
  value: Partial<Record<K, V>>,
  write: Write<V>,
): void {
  out.text += "<";
  for (const key of Object.keys(value) as K[]) {
    out.text += JSON.stringify(key) + ":";
    const entry: V | undefined = value[key];
    if (entry === undefined) out.text += "~";
    else write(out, entry);
    out.text += ";";
  }
  out.text += ">";
}

function list<T>(write: Write<T>): Write<readonly T[]> {
  return (out: IWriter, value: readonly T[]): void => {
    out.text += "[";
    for (const item of value) {
      write(out, item);
      out.text += ",";
    }
    out.text += "]";
  };
}

function identity(memo: IMemo, value: object): number {
  let id: number | undefined = memo.identities.get(value);
  if (id === undefined) {
    id = ++memo.next;
    memo.identities.set(value, id);
  }
  return id;
}

const NUMBER: Write<number> = (out: IWriter, value: number): void => {
  out.text += Object.is(value, -0) ? "-0" : String(value);
};
const TEXT: Write<string> = (out: IWriter, value: string): void => {
  out.text += JSON.stringify(value);
};
const FLAG: Write<boolean> = (out: IWriter, value: boolean): void => {
  out.text += value ? "1" : "0";
};
const VECTOR: Write<IAutoMovieVector3> = fields<IAutoMovieVector3>({
  x: NUMBER,
  y: NUMBER,
  z: NUMBER,
});
const QUATERNION: Write<IAutoMovieQuaternion> = fields<IAutoMovieQuaternion>({
  x: NUMBER,
  y: NUMBER,
  z: NUMBER,
  w: NUMBER,
});
const TRIPLE: Write<readonly [number, number, number]> = (
  out: IWriter,
  value: readonly [number, number, number],
): void => {
  NUMBER(out, value[0]);
  out.text += ",";
  NUMBER(out, value[1]);
  out.text += ",";
  NUMBER(out, value[2]);
};
const TRANSFORM: Write<IAutoMovieRigidTransform> =
  fields<IAutoMovieRigidTransform>({
    position: VECTOR,
    rotation: QUATERNION,
  });
const SHAPES: Write<readonly IAutoMoviePhysicalShape[]> =
  list<IAutoMoviePhysicalShape>(
    (out: IWriter, shape: IAutoMoviePhysicalShape): void => {
      out.text += `#${identity(out.memo, shape)}`;
    },
  );
const PLACED: Write<IAutoMovieMotionHumanColliders.IPlaced> =
  fields<IAutoMovieMotionHumanColliders.IPlaced>({
    bone: TEXT,
    pose: TRANSFORM,
    shapes: SHAPES,
  });
const PRESSED: Write<IAutoMovieMotionHumanColliders.IPressed> =
  fields<IAutoMovieMotionHumanColliders.IPressed>({
    bones: list<AutoMovieHumanoidBone>(TEXT),
    depth: NUMBER,
  });
const EXTERNAL: Write<IAutoMovieMotionHumanColliders.IExternal> =
  fields<IAutoMovieMotionHumanColliders.IExternal>({
    subject: TEXT,
    part: TEXT,
    pose: TRANSFORM,
    shapes: SHAPES,
    rigid: FLAG,
    pressed: PRESSED,
  });
const ARC: Write<IAutoMovieSwivelArcs.IArc> = fields<IAutoMovieSwivelArcs.IArc>(
  {
    from: NUMBER,
    to: NUMBER,
  },
);
const SEED: Write<IAutoMovieSwivelSeed> = fields<IAutoMovieSwivelSeed>({
  swivel: NUMBER,
  branch: NUMBER,
  twist: NUMBER,
  admitted: ARC,
  feasible: ARC,
  vanished: FLAG,
  unreached: FLAG,
  aim: VECTOR,
});
const NEAR: Write<IAutoMovieSwivelNear> = fields<IAutoMovieSwivelNear>({
  swivel: NUMBER,
  branch: NUMBER,
  twist: NUMBER,
  admitted: ARC,
  feasible: ARC,
  vanished: FLAG,
  unreached: FLAG,
  aim: VECTOR,
  tolerance: NUMBER,
  steps: NUMBER,
  prescribed: FLAG,
});
const GOAL: Write<IAutoMovieHumanLimbGoal> = fields<IAutoMovieHumanLimbGoal>({
  point: VECTOR,
  reach: TEXT,
  bend: VECTOR,
  elbow: TEXT,
  rotation: QUATERNION,
  planted: FLAG,
  contact: VECTOR,
  limits: list<IAutoMovieHumanEffectorPointLimit>(
    fields<IAutoMovieHumanEffectorPointLimit>({
      contact: VECTOR,
      bound: NUMBER,
    }),
  ),
  on: TEXT,
  reference: fields<IAutoMovieHumanLimbReference>({
    upper: TRIPLE,
    lower: TRIPLE,
    weight: NUMBER,
  }),
  seed: SEED,
  clear: list(PLACED),
  clearExternal: list(EXTERNAL),
  clearance: NUMBER,
  rests: list(PLACED),
  restsOwn: list(TEXT),
  clearanceOn: fields<IAutoMovieHumanLimbGoal.IClearance>({
    clear: list(PLACED),
    rests: list(PLACED),
  }),
  // The planner's choice among the law's goals: it holds the law's readers
  // and is read by identity.
  family: (out: IWriter, value: IAutoMovieHumanLimbGoal.IFamily): void => {
    out.text += `#${identity(out.memo, value)}`;
  },
  touch: FLAG,
  freedom: (out: IWriter, value: IAutoMovieMotionContactFreedom): void => {
    out.text += JSON.stringify(value);
  },
});
const DIGIT: Write<IAutoMovieHumanDigitGoal> = fields<IAutoMovieHumanDigitGoal>(
  {
    point: VECTOR,
    normal: VECTOR,
    surface: TEXT,
    slide: FLAG,
    on: TEXT,
    contact: FLAG,
  },
);
const POSTURE: Write<IAutoMovieMotionHumanPosture> =
  fields<IAutoMovieMotionHumanPosture>({
    root: VECTOR,
    yaw: NUMBER,
    pitch: NUMBER,
    roll: NUMBER,
    joints: (
      out: IWriter,
      value: IAutoMovieMotionHumanPosture["joints"],
    ): void => record(out, value, TRIPLE),
    limbs: (
      out: IWriter,
      value: IAutoMovieMotionHumanPosture.LimbGoals,
    ): void => record(out, value, GOAL),
    rotation: fields<IAutoMovieHumanPostureRotation>({
      about: VECTOR,
      turn: QUATERNION,
      planted: FLAG,
    }),
    digits: (
      out: IWriter,
      value: NonNullable<IAutoMovieMotionHumanPosture["digits"]>,
    ): void => record(out, value, DIGIT),
    compression: NUMBER,
  });
