/**
 * Static import + re-export for versioned selector configuration (D-10).
 *
 * Selectors are bundled at build time via resolveJsonModule.
 * To update selectors, replace selectors-v1.json and increment the version.
 */

import selectorsV1 from "./selectors-v1.json" with { type: "json" };

import type { SelectorsConfig } from "./types.js";

/** Version 1 selector configuration -- bundled at build time. */
export const SELECTORS_V1: SelectorsConfig = selectorsV1;

export { SelectorLevel } from "./types.js";
export type { SelectorEntry, PageSelectors, SelectorsConfig } from "./types.js";
