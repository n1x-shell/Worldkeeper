/**
 * Reading a file out of a ZIP someone gave the app (1.1.36, release plan step 4). A ZIP says how large each file in it
 * is, and the reader never unpacks more than that; but what it says can be anything. A 3 MB file can say it holds a
 * 3 GB note, and unpacking it would take all the computer's memory ("a ZIP bomb"). So nothing is unpacked that says it
 * is larger than its kind of file ever is, and an archive's files together are kept under a total.
 */
import type AdmZip from 'adm-zip';
import { badRequest } from './errors.js';

type IZipEntry = AdmZip.IZipEntry;

export const MB = 1024 * 1024;
/** The largest a library's database (or all its pictures) is taken to be when it comes in a file: 2 GB. */
export const LARGEST_LIBRARY = 2048 * MB;

/** A file's bytes, if it says it is no larger than `max`; otherwise a plain refusal naming it. */
export function entryBytes(entry: IZipEntry, max: number, what = 'That file'): Buffer {
  if (entry.header.size > max) throw badRequest(`${what} holds a file that is too large to read (${entry.entryName.slice(0, 120)}).`);
  return entry.getData();
}

/** Counts what an archive's files add up to, refusing once they pass `max`. */
export function budget(max: number, what = 'That file') {
  let used = 0;
  return (entry: IZipEntry, each: number): Buffer => {
    used += entry.header.size;
    if (used > max) throw badRequest(`${what} holds more than can be read at once.`);
    return entryBytes(entry, each, what);
  };
}
