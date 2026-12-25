import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPlace,
  IAutoMovieModelPoseSample,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Compile a declared model once for its page: the parts it draws, what it
 * records of its dimensions, and the reader that moves its joints.
 *
 * @returns The model, or the best of it that the compiler could make beside
 *   what is wrong with it. The value is null when nothing of it can be drawn.
 */
export function prepareArchetypeModel(
  declaration: IAutoMovieModelDeclaration,
): IAutoMovieResult<
  prepareArchetypeModel.IModel,
  IAutoMovieError,
  prepareArchetypeModel.IModel | null
> {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  function read<Value, Fallback>(
    result: IAutoMovieResult<Value, IAutoMovieError, Fallback>,
  ): Value | Fallback {
    warnings.push(...(result.warnings ?? []));
    if (!result.success) errors.push(...result.errors);
    return result.value;
  }
  try {
    const publication = read(session.model.compile(declaration));
    if (publication === null) return { success: false, value: null, errors, warnings };
    const scene = read(session.model.product(publication, { type: "scene" }));
    if (scene === null) return { success: false, value: null, errors, warnings };
    const reader = read(session.model.prepare(publication, { tables: ["pose"], sites: [] }));
    if (reader === null) return { success: false, value: null, errors, warnings };
    const freedoms = read(session.model.product(publication, { type: "freedoms" }));
    const rig = read(session.model.product(publication, { type: "statedRig" }));
    const { model } = publication;
    const value: prepareArchetypeModel.IModel = {
      ...scene,
      declaration,
      reader,
      archetype: model.archetype,
      dimensions: model.dimensions,
      properties: model.properties,
      provenance: model.provenance,
      affordances: model.affordances,
      freedoms: freedoms ?? {},
      couplings: rig?.couplings ?? [],
    };
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value, errors, warnings };
  } finally {
    session.close();
  }
}

export namespace prepareArchetypeModel {
  /** A compiled archetype with its records and the reader of its joints. */
  export interface IModel extends IAutoMovieModel {
    readonly declaration: IAutoMovieModelDeclaration;
    readonly reader: IAutoMovieModelReader;
    readonly archetype: string;
    readonly dimensions: IAutoMovieCompiledModel["dimensions"];
    readonly properties: IAutoMovieCompiledModel["properties"];
    readonly provenance: IAutoMovieCompiledModel["provenance"];
    affordances: IAutoMovieModelPlace[];

    /** How many coordinates of each joint a pose may choose. */
    readonly freedoms: IAutoMovieModelProducts["freedoms"];

    /** What ties its joints to each other. */
    readonly couplings: NonNullable<IAutoMovieModelProducts.IStatedRig["couplings"]>;
  }

  /** Every coordinate of each named joint, in the order of the joint's axes. */
  type State = Readonly<Record<string, readonly number[]>>;

  /**
   * Move named joints in their authored units.
   *
   * @returns The posed model. A failure still shows it: a coordinate past the
   *   range of its joint stands at the nearest end of it, and a joint that the
   *   reader does not accept beside the ones before it rests.
   */
  export function pose(model: IModel, state: State): IAutoMovieResult<IModel, IAutoMovieError> {
    function read(
      joints: State,
    ): IAutoMovieResult<IAutoMovieModelPoseSample, IAutoMovieError, IAutoMovieModelPoseSample | null> {
      return model.reader.read({ type: "pose", state: joints });
    }
    const result = read(state);
    if (result.success) return { ...result, value: posed(model, result.value) };
    const accepted: Record<string, readonly number[]> = {};
    for (const [name, value] of Object.entries(state)) {
      const axes = model.reader.joints.find(({ id }): boolean => id === name)?.axes;
      const nearest: readonly number[] = value.map((coordinate: number, index: number): number => {
        const range = axes?.[index]?.range;
        return range ? Math.min(range[1], Math.max(range[0], coordinate)) : coordinate;
      });
      if (read({ ...accepted, [name]: nearest }).success) accepted[name] = nearest;
    }
    const shown = read(accepted);
    return { ...result, value: shown.success ? posed(model, shown.value) : model };
  }

  /** Put the parts and the contacts of one posed frame in place of the model's. */
  function posed(
    model: IModel,
    { parts, affordances }: IAutoMovieModelPoseSample,
  ): IModel {
    return { ...model, parts: [...parts], affordances: [...affordances] };
  }
}
