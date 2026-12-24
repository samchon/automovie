/**
 * Characters of a filter a command line still takes. Windows refuses a command
 * of more than 32,767 characters, which also holds the program and the paths.
 *
 * @reference Microsoft, "CreateProcessW function", `lpCommandLine`.
 */
export const FILTER_TEXT_LIMIT: number = 16_384;
