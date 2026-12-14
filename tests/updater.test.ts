/**
 * The updater (1.1.36, release plan step 4): the desktop app installs only updates signed with this project's key.
 * Tauri's updater makes that check inside the app; scripts/verify-update.mjs makes the same check before a release is
 * published. These hold the script to refusing what the app would refuse, and the app's settings to the project's
 * own key and releases.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { tempDir } from './helpers.js';
// @ts-expect-error a plain .mjs script, without types
import { keyIdHex, readPublicKey, verifyFolder, verifySignature } from '../scripts/verify-update.mjs';

const root = path.resolve(import.meta.dirname, '..');
const conf = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri/tauri.conf.json'), 'utf8')) as { plugins: { updater: { pubkey: string; endpoints: string[] } } };
const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64');

/** A minisign key of our own, as `tauri signer generate` makes one, and a signer with it. */
function makeKey() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const keyId = crypto.randomBytes(8);
  const raw = Buffer.from(publicKey.export({ format: 'jwk' }).x!, 'base64url');
  const pubkey = b64(`untrusted comment: minisign public key: ${keyIdHex(keyId)}\n${b64(Buffer.concat([Buffer.from('Ed'), keyId, raw]))}\n`);
  const sign = (data: Buffer, o: { comment?: string; legacy?: boolean } = {}) => {
    const message = o.legacy ? data : crypto.createHash('blake2b512').update(data).digest();
    const sig = crypto.sign(null, message, privateKey);
    const comment = o.comment ?? 'timestamp:1796257205\tfile:update.exe\tversion:9.9.9';
    const global = crypto.sign(null, Buffer.concat([sig, Buffer.from(comment)]), privateKey);
    return b64(`untrusted comment: signature from tauri secret key\n${b64(Buffer.concat([Buffer.from(o.legacy ? 'Ed' : 'ED'), keyId, sig]))}\ntrusted comment: ${comment}\n${b64(global)}\n`);
  };
  return { pubkey, sign };
}

describe('an update’s signature', () => {
  const update = crypto.randomBytes(4096);

  it('is accepted when the file is the one signed, with the key the app trusts', () => {
    const k = makeKey();
    expect(verifySignature(k.pubkey, k.sign(update), update)).toEqual({ ok: true, reason: '' });
    expect(verifySignature(k.pubkey, k.sign(update, { legacy: true }), update).ok).toBe(true);
  });

  it('is refused for a changed file, another key, a changed comment, or something that is no signature', () => {
    const k = makeKey();
    const other = makeKey();
    const changed = Buffer.from(update);
    changed[100] ^= 1;
    expect(verifySignature(k.pubkey, k.sign(update), changed)).toMatchObject({ ok: false, reason: 'the file does not match its signature' });
    expect(verifySignature(k.pubkey, other.sign(update), update)).toMatchObject({ ok: false, reason: expect.stringContaining('not the app') });
    // The same key id, but another key's signature (a forged id): refused all the same.
    const forged = Buffer.from(other.sign(update), 'base64').toString('utf8').split('\n');
    const realId = Buffer.from(Buffer.from(k.sign(update), 'base64').toString('utf8').split('\n')[1], 'base64').subarray(2, 10);
    const line = Buffer.from(forged[1], 'base64');
    realId.copy(line, 2);
    forged[1] = line.toString('base64');
    expect(verifySignature(k.pubkey, b64(forged.join('\n')), update)).toMatchObject({ ok: false, reason: 'the file does not match its signature' });
    // The trusted comment names the file and version: changing it breaks the signature over it.
    const text = Buffer.from(k.sign(update), 'base64').toString('utf8').replace('version:9.9.9', 'version:99.0.0');
    expect(verifySignature(k.pubkey, b64(text), update)).toMatchObject({ ok: false, reason: 'the trusted comment does not match its signature' });
    expect(verifySignature(k.pubkey, b64('hello'), update).ok).toBe(false);
    expect(verifySignature('not a key', k.sign(update), update).ok).toBe(false);
  });

  it('is checked for every update file in a release folder', () => {
    const k = makeKey();
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, 'nsis'));
    fs.writeFileSync(path.join(dir, 'nsis', 'good.exe'), update);
    fs.writeFileSync(path.join(dir, 'nsis', 'good.exe.sig'), k.sign(update));
    expect(verifyFolder(dir, k.pubkey)).toEqual([{ file: path.join('nsis', 'good.exe'), ok: true, reason: '' }]);
    fs.writeFileSync(path.join(dir, 'bad.AppImage'), Buffer.concat([update, Buffer.from('more')]));
    fs.writeFileSync(path.join(dir, 'bad.AppImage.sig'), k.sign(update));
    fs.writeFileSync(path.join(dir, 'alone.tar.gz.sig'), k.sign(update));
    const r = verifyFolder(dir, k.pubkey) as { file: string; ok: boolean }[];
    expect(r.filter((x) => !x.ok).map((x) => x.file)).toEqual(['alone.tar.gz', 'bad.AppImage']);
  });
});

describe('the app’s updater settings', () => {
  it('trust one minisign key, the project’s own', () => {
    const k = readPublicKey(conf.plugins.updater.pubkey) as { keyId: Buffer };
    expect(keyIdHex(k.keyId)).toBe('DF2173ABA7286DC8');
  });

  it('look for updates only at the project’s own releases, over HTTPS', () => {
    expect(conf.plugins.updater.endpoints).toEqual(['https://github.com/n1x-shell/Worldkeeper/releases/latest/download/latest.json']);
    const shell = fs.readFileSync(path.join(root, 'src-tauri/src/lib.rs'), 'utf8');
    expect(shell).toContain('const RELEASE_DOWNLOADS: &str = "https://github.com/n1x-shell/Worldkeeper/releases/download";');
    // A different address for trying the updater is read only in a development build.
    expect(shell).toMatch(/Ok\(dev\) if cfg!\(debug_assertions\) => dev/);
    // The release is checked before it is published.
    expect(fs.readFileSync(path.join(root, '.github/workflows/desktop.yml'), 'utf8')).toContain('scripts/verify-update.mjs installers');
  });
});
