#!/usr/bin/env node
/**
 * Are a release's update files signed with the key the app trusts? (1.1.36, release plan step 4.)
 *
 * The desktop app installs an update only if its signature was made with this project's update key: Tauri's updater
 * checks it against the public key in src-tauri/tauri.conf.json (a minisign key), and refuses anything else. This does
 * the same check here, in plain Node, so that a release whose files were signed with another key (a key changed in
 * the repository's secrets but not in the app, or the other way round) is stopped before it is published, rather than
 * found by every GM's "Update and restart" failing.
 *
 *   node scripts/verify-update.mjs <folder with the update files and their .sig files> [tauri.conf.json]
 *
 * Exits 1, naming the file, when a signature doesn't match; 0 when every .sig beside an update file matches (or there
 * are none: a build without the update key).
 *
 * The format (minisign, as Tauri writes it): the public key and each .sig are base64 of a small text file. The key's
 * second line is base64 of "Ed", an 8-byte key id and the 32-byte Ed25519 key. A signature's second line is base64 of
 * "ED" (the file hashed with BLAKE2b-512 first) or "Ed" (the file itself), the key id, and the 64-byte signature; its
 * fourth line signs the signature and the trusted comment together, so the comment can't be changed either.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const lines = (b64) =>
  Buffer.from(String(b64).trim(), 'base64')
    .toString('utf8')
    .split(/\r?\n/)
    .filter((l) => l.length);

/** The public key's id and Ed25519 key, from tauri.conf.json's `pubkey`. */
export function readPublicKey(pubkeyB64) {
  const raw = Buffer.from(lines(pubkeyB64)[1] ?? '', 'base64');
  if (raw.length !== 42 || raw.subarray(0, 2).toString('latin1') !== 'Ed') throw new Error('That is not a minisign public key');
  return { keyId: raw.subarray(2, 10), key: crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: raw.subarray(10).toString('base64url') }, format: 'jwk' }) };
}

/** The key id as minisign prints it (the 8 bytes read as a little-endian number, in hex). */
export const keyIdHex = (keyId) => Buffer.from(keyId).reverse().toString('hex').toUpperCase();

/** Does this signature (a .sig file's contents) sign these bytes with this key? `{ ok, reason }`. */
export function verifySignature(pubkeyB64, sigB64, data) {
  let pub;
  try {
    pub = readPublicKey(pubkeyB64);
  } catch (e) {
    return { ok: false, reason: e.message };
  }
  const l = lines(sigB64);
  if (l.length < 4 || !l[0].startsWith('untrusted comment:') || !l[2].startsWith('trusted comment:')) return { ok: false, reason: 'not a minisign signature' };
  const sig = Buffer.from(l[1], 'base64');
  const global = Buffer.from(l[3], 'base64');
  if (sig.length !== 74 || global.length !== 64) return { ok: false, reason: 'not a minisign signature' };
  const alg = sig.subarray(0, 2).toString('latin1');
  if (alg !== 'ED' && alg !== 'Ed') return { ok: false, reason: `unknown signature kind ${JSON.stringify(alg)}` };
  if (!sig.subarray(2, 10).equals(pub.keyId)) return { ok: false, reason: `signed with key ${keyIdHex(sig.subarray(2, 10))}, not the app's key ${keyIdHex(pub.keyId)}` };
  const message = alg === 'ED' ? crypto.createHash('blake2b512').update(data).digest() : data;
  if (!crypto.verify(null, message, pub.key, sig.subarray(10))) return { ok: false, reason: 'the file does not match its signature' };
  const comment = Buffer.from(l[2].slice('trusted comment:'.length).replace(/^ /, ''), 'utf8');
  if (!crypto.verify(null, Buffer.concat([sig.subarray(10), comment]), pub.key, global)) return { ok: false, reason: 'the trusted comment does not match its signature' };
  return { ok: true, reason: '' };
}

/** Every .sig in a folder (and below) checked against the file beside it. */
export function verifyFolder(dir, pubkeyB64) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.sig')) {
        const file = full.slice(0, -4);
        const r = fs.existsSync(file) ? verifySignature(pubkeyB64, fs.readFileSync(full, 'utf8'), fs.readFileSync(file)) : { ok: false, reason: 'no file beside it' };
        out.push({ file: path.relative(dir, file), ...r });
      }
    }
  };
  walk(dir);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [dir, conf = path.resolve(import.meta.dirname, '../src-tauri/tauri.conf.json')] = process.argv.slice(2);
  if (!dir) {
    console.error('usage: verify-update.mjs <folder> [tauri.conf.json]');
    process.exit(1);
  }
  const pubkey = JSON.parse(fs.readFileSync(conf, 'utf8')).plugins.updater.pubkey;
  const results = verifyFolder(dir, pubkey);
  for (const r of results) console.error(`${r.ok ? 'signed with the app’s key' : `REFUSED (${r.reason})`}: ${r.file}`);
  if (!results.length) console.error('No signed update files: nothing to check.');
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
