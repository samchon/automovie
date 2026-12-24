import { ArchetypeRegistry } from "@automovie/gallery";
import { AutoMovieGeometryAffordanceMarks } from "@automovie/geometry";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieError,
  IAutoMovieMark,
  IAutoMovieModelBand,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGalleryRequest } from "../structures/IGalleryRequest";
import type { IGalleryView } from "../structures/IGalleryView";
import { GalleryCatalogue } from "./GalleryCatalogue";

/**
 * Builds one archetype for the gallery and reads off what the page lists: the
 * dimensions it records with a band, a model or a derived value, as the
 * archetype records them, and its affordances with the range each articulation
 * moves through.
 */
export namespace GalleryArchetype {
  /** Read a reference recipe only when the gallery needs its subject. */
  function referenceOf(
    producer: GalleryCatalogue.IProducer | undefined,
  ): GalleryCatalogue.ReferenceParams | undefined {
    const reference: GalleryCatalogue.Reference | undefined =
      producer?.reference;
    return typeof reference === "function" ? reference() : reference;
  }

  /** One built archetype. */
  export interface IBuilt {
    /** The archetype, with its articulations at the request's state. */
    archetype: GalleryCatalogue.Model;

    /** What the page lists; the stage adds the floor grid it draws. */
    view: Omit<IGalleryView, "grid">;
  }

  /**
   * Build the archetype a request names.
   *
   * @param request The subject, its variant, the seed and the articulations'
   *   state.
   * @returns The archetype and its listing, or the construction and articulation findings.
   */
  export function build(request: IGalleryRequest): IAutoMovieResult<IBuilt, IAutoMovieError, IBuilt | null> {
    const producer: GalleryCatalogue.IProducer | undefined =
      GalleryCatalogue.producer(request.subject);
    if (producer === undefined) return ArchetypeRegistry.missingProducer(request.subject);

    const key: string = GalleryCatalogue.variants(producer).key;
    // A dispatcher inherits the selected factory's reference only. A dog's
    // authored specimen mass therefore cannot override an equid's derived mass.
    const params: Record<string, unknown> = {
      ...referenceOf(producer),
      ...referenceOf(producer.producers[request.variant]),
      ...(key === "" ? {} : { [key]: request.variant }),
    };
    const prepared = ArchetypeRegistry.construct(producer, params, request.seed ?? undefined);
    const rest: GalleryCatalogue.Model | null = prepared.value;
    const errors: IAutoMovieError[] = prepared.success ? [] : [...prepared.errors];
    if (rest === null) return { success: false, value: null, errors, warnings: prepared.warnings ?? [] };

    // Only the joints the archetype has are moved, so a state kept from
    // another subject asks for nothing. A follower is set by its leader.
    const joints: readonly IGalleryView.IJoint[] = jointsOf(rest);
    const state: Record<string, readonly number[]> = Object.fromEntries(
      joints
        .filter(({ axes }: IGalleryView.IJoint): boolean =>
          axes.some(({ key }: IGalleryView.IAxis): boolean => Object.hasOwn(request.state, key)),
        )
        .map(({ id, axes }: IGalleryView.IJoint): [string, readonly number[]] => [
          id,
          axes.map(({ key }: IGalleryView.IAxis): number => request.state[key] ?? 0),
        ]),
    );
    const posed = Object.keys(state).length === 0 ? null : ArchetypeRegistry.pose(rest, state);
    if (posed !== null && !posed.success) errors.push(...posed.errors);
    const archetype: GalleryCatalogue.Model = posed?.value ?? rest;

    // Each dimension is listed from the archetype's own record of where it came
    // from: a drawn one with the band it was drawn in, a picked model's figure
    // as that fixed value in its dimension's unit, named by the model it
    // belongs to. A derived value has only its recorded unit.
    const provenance: IAutoMovieCompiledModel.IProvenance<string> =
      rest.provenance;
    const drawn: Readonly<Partial<Record<string, number>>> =
      archetype.dimensions;
    const value: IBuilt = {
      archetype,
      view: {
        name: archetype.name ?? request.subject,
        dimensions: Object.entries(drawn).flatMap(
          ([name, value]): IGalleryView.IDimension[] => {
            if (value === undefined) return [];
            const band: IAutoMovieModelBand | undefined =
              provenance.bands[name];
            if (band !== undefined)
              return [
                {
                  name,
                  value,
                  minimum: band.minimum,
                  maximum: band.maximum,
                  unit: band.unit,
                  source: band.source,
                  provisional: false,
                },
              ];
            const axis: string | undefined = provenance.figures[name];
            return [
              {
                name,
                value,
                minimum: value,
                maximum: value,
                unit: provenance.units[name] ?? "",
                source:
                  axis === undefined
                    ? "Derived by the archetype"
                    : `${axis} ${provenance.models[axis]}`,
                provisional: false,
              },
            ];
          },
        ),

        affordances: rest.affordances.map(
          ({ id, kind }): IGalleryView.IAffordance => ({ id, kind, color: color(kind) }),
        ),
        joints: [...joints],
      },
    };
    const warnings = [...(prepared.warnings ?? []), ...(posed?.warnings ?? [])];
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value, errors, warnings };
  }

  /**
   * The joints of a model that move, each with every axis the compiled joint
   * table states. A follower lists none, and an axis without travel stays out
   * with a joint that has no other.
   */
  function jointsOf(model: GalleryCatalogue.Model): IGalleryView.IJoint[] {
    const leaders: ReadonlyMap<string, string> = new Map(
      model.affordances.flatMap(({ id, follows }): [string, string][] =>
        follows === undefined ? [] : [[id, follows.id]],
      ),
    );
    return model.reader.joints.flatMap(
      ({ id, kind, axes }: IAutoMovieModelProducts.IJoint): IGalleryView.IJoint[] => {
        const follows: string | null = leaders.get(id) ?? null;
        if (follows !== null) return [{ id, kind, follows, axes: [] }];
        const free: IGalleryView.IAxis[] = axes.map(
          ({ channel, range, unit }: IAutoMovieModelProducts.IAxis, k: number): IGalleryView.IAxis => ({
            key: k === 0 ? id : `${id}:${channel}`,
            name: axes.length === 1 ? null : channel,
            minimum: range?.[0] ?? -180,
            maximum: range?.[1] ?? 180,
            unit: unit === "deg" ? "degrees" : "m",
          }),
        );
        return free.some(({ minimum, maximum }): boolean => maximum > minimum)
          ? [{ id, kind, follows, axes: free }]
          : [];
      },
    );
  }

  /**
   * The colour the package draws an affordance kind in.
   *
   * @todo Read it from `geometry`, once it publishes the colour with each
   *   affordance kind. The invented contact and the stored colours then go.
   *
   * @param kind The affordance kind.
   * @returns The colour as `#rrggbb`.
   */
  export function color(kind: string): string {
    const known: string | undefined = COLORS.get(kind);
    if (known !== undefined) return known;

    // The package keeps its palette to itself, so the colour is read from
    // the mark it makes for a contact of that kind.
    const mark: IAutoMovieMark | undefined = AutoMovieGeometryAffordanceMarks.of({
      path: "probe",
      arrow: 1,
      affordances: [
        {
          id: "probe",
          kind: kind as never,
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          extent: null,
        },
      ],
    })[0];
    const hex: string = `#${(mark?.color ?? 0x808080).toString(16).padStart(6, "0")}`;
    COLORS.set(kind, hex);
    return hex;
  }

  /** The colours read so far, by affordance kind. */
  const COLORS: Map<string, string> = new Map();
}
