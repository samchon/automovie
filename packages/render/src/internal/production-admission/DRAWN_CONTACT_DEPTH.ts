/**
 * How far two drawn surfaces together are taken to stand out of the solids that the
 * motion was made with, metres, where their rigs do not state it.
 *
 * This is an estimate for every body and measured on none. A rig that states how far
 * its links are drawn outside of their solids replaces it, but never by more.
 */
export const DRAWN_CONTACT_DEPTH: number = 0.015;
