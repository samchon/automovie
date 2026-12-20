import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";

/**
 * The refusal of a named state a domain does not declare.
 */
export function undeclaredSoftBodyState(
  domain: Pick<ISoftBodyDomainOrCloth, "id">,
  state: string | null,
): Error {
  return new Error(
    `soft body "${domain.id}" does not declare a named state "${state}"`,
  );
}
