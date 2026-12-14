import Database from 'better-sqlite3';
import { migrate, newerThanThisApp } from './migrations.js';

export type DB = Database.Database;

/**
 * Open (or create) the world database and bring its schema up to date.
 *
 * Power lost during a save (1.1.36): the database keeps a write-ahead log, and `synchronous = FULL` waits for each
 * save to reach the disk before saying it is saved, so a save the GM saw finish is never lost and the file is never
 * left broken. A library from a newer version is refused before anything at all is written to it.
 */
export function openDatabase(file: string, o: { /** Before a library from an earlier version is changed: back it up, and return the backup's name. */ beforeUpgrade?: (db: DB, from: number, to: number) => string | null } = {}): DB {
  const db = new Database(file);
  try {
    db.pragma('busy_timeout = 5000');
    newerThanThisApp(db);
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = FULL');
    db.pragma('foreign_keys = ON');
    migrate(db, { beforeUpgrade: o.beforeUpgrade ? (from, to) => o.beforeUpgrade!(db, from, to) : undefined });
  } catch (e) {
    db.close();
    throw e;
  }
  return db;
}
