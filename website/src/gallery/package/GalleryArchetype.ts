import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryAffordanceMarks } from "@automovie/geometry";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieError,
  IAutoMovieModelBand,
  IAutoMovieModelProducts,
  IAutoMovieModelSource,
  IAutoMovieResult,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IGalleryRequest } from "../structures/IGalleryRequest";
import type { IGalleryView } from "../structures/IGalleryView";
import { ArchetypeRegistry } from "./ArchetypeRegistry";
import { GalleryCatalogue } from "./GalleryCatalogue";

/**
 * Builds one archetype for the gallery and reads off what the page lists: the
 * dimensions it records with a band, a model or a derived value, as the
 * archetype records them, and its affordances with the range each articulation
 * moves through.
 */
export namespace GalleryArchetype {
  /** The example of a producer: one for all variants, or one under the name of each. It is read only when the gallery needs its subject. */
  function referenceOf(
    producer: GalleryCatalogue.IProducer | undefined,
    variant: string,
  ): GalleryCatalogue.ReferenceParams | undefined {
    const published: GalleryCatalogue.Reference | undefined =
      producer?.reference;
    const reference: GalleryCatalogue.ReferenceParams | undefined = typeof published === "function" ? published() : published;
    const own: unknown = reference !== undefined && Object.hasOwn(reference, variant) ? reference[variant] : undefined;
    return typeof own === "object" && own !== null ? { ...own } : reference;
  }

  /** A source as the page shows it: what it is, what it says and where to open it. */
  function cited(source: IAutoMovieModelSource): string {
    const read = (name: string, reads: string | undefined): string =>
      reads === undefined ? name : `${name}: ${reads}`;
    switch (source.type) {
      case "web":
        return `${read(source.title, source.reads)} (${source.address})`;
      case "document":
        return read(`${source.title}, ${source.place}`, source.reads);
      case "estimate":
        return `An estimate: ${source.reason}`;
      case "several":
        return read(source.sources.map(cited).join("; "), source.reads);
    }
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
  export function build(
    request: IGalleryRequest,
    session?: AutoMovieCompiler,
  ): IAutoMovieResult<IBuilt, IAutoMovieError, IBuilt | null> {
    const producer: GalleryCatalogue.IProducer | undefined =
      GalleryCatalogue.producer(request.subject);
    if (producer === undefined) return ArchetypeRegistry.missingProducer(request.subject);

    const key: string = GalleryCatalogue.variants(producer).key;
    // A dispatcher inherits the selected factory's reference only. A dog's
    // authored specimen mass therefore cannot override an equid's derived mass.
    const params: Record<string, unknown> = {
      ...referenceOf(producer, request.variant),
      ...(Object.hasOwn(producer.producers, request.variant)
        ? referenceOf(producer.producers[request.variant], request.variant)
        : {}),
      ...(key === "" ? {} : { [key]: request.variant }),
    };
    const prepared = ArchetypeRegistry.construct(producer, params, request.seed ?? undefined, session);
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
          axes.map(({ key, home }: IGalleryView.IAxis): number =>
            Object.hasOwn(request.state, key) ? request.state[key]! : (home ?? 0),
          ),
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
                  source: cited(band.source),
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
              },
            ];
          },
        ),

        affordances: rest.affordances.map(
          (place): IGalleryView.IAffordance => ({
            id: place.id,
            kind: place.kind === undefined ? null : place.label ?? place.kind,
            color: `#${AutoMovieGeometryAffordanceMarks.color(place.kind).toString(16).padStart(6, "0")}`,
          }),
        ),
        joints: [...joints],
      },
    };
    const warnings = [...(prepared.warnings ?? []), ...(posed?.warnings ?? [])];
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value, errors, warnings };
  }

  /** The joint that follows by a coupling, with the names of those that lead it, which are several where it adds up their travels. */
  function followed(coupling: IAutoMovieRigCoupling): [string, string][] {
    if (coupling.type === "table") return [[coupling.follower.of, coupling.leader.of]];
    const [first, ...others] = coupling.type === "sum" ? coupling.terms : [];
    if (first === undefined || others.length === 0) return [];
    const ids: readonly string[] = others.flatMap(({ coordinate, times }): string[] =>
      times === undefined ? [coordinate.of] : [coordinate.of, times.of]);
    return [[first.coordinate.of, [...new Set(ids)].join(", ")]];
  }

  /**
   * The joints of a model that move, each with every axis the compiled joint
   * table states. A turn without a range is free, so it is offered half a turn
   * either way. A slide without one states no travel and is offered none. A
   * follower lists none, and an axis without travel stays out with a joint that
   * has no other.
   */
  function jointsOf(model: GalleryCatalogue.Model): IGalleryView.IJoint[] {
    const leaders: ReadonlyMap<string, string> = new Map(
      model.couplings.flatMap(followed).reverse().filter(([id]) => !model.freedoms[id]),
    );
    return model.reader.joints.flatMap(
      ({ id, kind, axes }: IAutoMovieModelProducts.IJoint): IGalleryView.IJoint[] => {
        const follows: string | null = leaders.get(id) ?? null;
        if (follows !== null) return [{ id, kind, follows, axes: [] }];
        const free: IGalleryView.IAxis[] = axes.map(
          ({ channel, range, unit, home }: IAutoMovieModelProducts.IAxis, k: number): IGalleryView.IAxis => {
            const [minimum, maximum]: readonly [number, number] =
              range ?? (unit === "deg" ? [-180, 180] : [0, 0]);
            return {
              key: k === 0 ? id : `${id}:${channel}`,
              name: axes.length === 1 ? null : channel,
              minimum,
              maximum,
              ...(home !== undefined && home !== 0 ? { home } : {}),
              unit: unit === "deg" ? "degrees" : "m",
            };
          },
        );
        return free.some(({ minimum, maximum }): boolean => maximum > minimum)
          ? [{ id, kind, follows, axes: free }]
          : [];
      },
    );
  }
}
