/** Types for scripts/shipped-list.mjs (the tests check that the build's list and the app's reading of it agree). */
export const SHIPPED_LIST: string;
export const SHIPPED_ROOTS: string[];
export function shippedFiles(out: string): string[];
export function writeShipped(out: string, version: string): number;
export function shippedDrift(out: string): string[];
