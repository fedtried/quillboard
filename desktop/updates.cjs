// Finding, checking and installing new versions of the site.
//   Downloaded app: fetches a small update file from GitHub Releases.
//   Built from a clone: runs git, then builds.
const { createHash, randomUUID } = require('node:crypto');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

/** Raise this when the site needs something new from the desktop app itself. Older apps then ask for a fresh download. */
const SHELL = 1;
const RELEASES = process.env.QUILLBOARD_RELEASES || 'https://api.github.com/repos/fedtried/quillboard/releases/latest';

/** Something to explain to the person using the app. */
class Problem extends Error {}

let data, bundled, fetch;
const setup = (o) => { ({ data, bundled, fetch } = o); };

function read(dir) {
  try {
    const build = JSON.parse(fs.readFileSync(path.join(dir, 'build.json'), 'utf8'));
    return build.built && build.shell <= SHELL && fs.existsSync(path.join(dir, 'site/index.html')) ? { dir, build } : null;
  } catch { return null; }
}

/** The newest of the version inside the app and the one the Updates button installed. */
function active() {
  let current = null;
  try { current = fs.realpathSync(path.join(data, 'current')); } catch { /* no update installed yet */ }
  const found = [bundled, current].filter(Boolean).map(read).filter(Boolean).sort((a, b) => (a.build.built < b.build.built ? 1 : -1));
  if (!found[0]) throw new Problem("Quillboard's files are missing. Download it again. Your books are safe.");
  return found[0];
}
const info = () => { const { version, commit, built } = active().build; return { version, commit, built }; };

function run(build, file, args, timeout) {
  if (!fs.existsSync(build.source)) throw new Problem(`The folder this app was built from has moved or been deleted: ${build.source}`);
  const PATH = [build.nodeDir, '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':');
  return new Promise((resolve) => {
    execFile(file, args, { cwd: build.source, timeout, maxBuffer: 1 << 26, env: { ...process.env, PATH, GIT_TERMINAL_PROMPT: '0' } }, (err, out, errOut) => {
      if (err) console.error('$', file, args.join(' '), '\n' + out.slice(-3000) + errOut.slice(-3000));
      resolve({ ok: !err, out: out.trim() });
    });
  });
}

async function checkSource(b) {
  const git = (...a) => run(b, 'git', a, 60_000);
  if (!(await git('fetch', '--quiet')).ok) throw new Problem("Couldn't reach GitHub. Check your internet connection and try again.");
  const up = await git('rev-parse', '@{upstream}');
  if (!up.ok) throw new Problem("This copy isn't connected to a GitHub branch, so it can't look for updates.");
  if (up.out === b.commit || !(await git('merge-base', '--is-ancestor', b.commit, up.out)).ok) return { available: false, changes: [] };
  return { available: true, changes: (await git('log', '--no-merges', '--format=%s', '-n', '15', `${b.commit}..${up.out}`)).out.split('\n').filter(Boolean) };
}

async function get(url) {
  let r;
  try { r = await fetch(url, { headers: { 'User-Agent': 'Quillboard' }, cache: 'no-store', signal: AbortSignal.timeout(300_000) }); } catch { /* offline */ }
  if (!r?.ok) throw new Problem("Couldn't reach GitHub. Check your internet connection and try again.");
  return Buffer.from(await r.arrayBuffer());
}
async function latest() {
  const r = JSON.parse((await get(RELEASES)).toString());
  return { ...r, version: r.tag_name.replace(/^v/, '') };
}
function newer(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
async function checkRelease(b) {
  const r = await latest();
  if (!newer(r.version, b.version)) return { available: false, changes: [] };
  return { available: true, changes: (r.body || '').split(/\r?\n/).filter((l) => /^\s*[-*] /.test(l)).map((l) => l.replace(/^\s*[-*] /, '').trim()).slice(0, 15) };
}
const check = () => { const { build } = active(); return build.source ? checkSource(build) : checkRelease(build); };

/** Put a finished build in place and switch to it in one step, so there is never a half-installed version. */
function install(from) {
  const build = JSON.parse(fs.readFileSync(path.join(from, 'build.json'), 'utf8'));
  if (build.shell > SHELL) throw new Problem(build.source ? `This update changes the app itself. Run "npm run app" in ${build.source} to install it. Your books are safe.` : 'This one needs a fresh download. Get it from github.com/fedtried/quillboard/releases and drag it into Applications. Your books will still be there.');
  if (!read(from)) throw new Problem("The new version was incomplete, so it wasn't installed.");
  const versions = path.join(data, 'versions');
  const name = `${build.built.replace(/\D/g, '').slice(0, 14)}-${randomUUID().slice(0, 8)}`;
  fs.mkdirSync(versions, { recursive: true });
  fs.cpSync(from, path.join(versions, name), { recursive: true });
  const next = path.join(data, `current-${name}`);
  fs.symlinkSync(path.join('versions', name), next);
  fs.renameSync(next, path.join(data, 'current'));
  for (const old of fs.readdirSync(versions).sort().slice(0, -3)) fs.rmSync(path.join(versions, old), { recursive: true, force: true });
}

async function updateSource(b) {
  if (!(await run(b, 'git', ['merge', '--ff-only', '@{upstream}'], 60_000)).ok) throw new Problem("The code on this Mac has changes of its own, so it can't be updated automatically. Nothing was changed.");
  if (!(await run(b, 'npm', ['ci'], 600_000)).ok || !(await run(b, 'node', ['desktop/build.mjs', 'site', '--source'], 600_000)).ok) throw new Problem("The new version didn't build, so you're still on the old one.");
  install(path.join(b.source, 'build'));
}
async function updateRelease() {
  const r = await latest();
  const asset = r.assets.find((a) => a.name === 'quillboard-update.zip');
  if (!asset?.digest) throw new Problem("That version doesn't have an update file yet. Try again later.");
  const zip = await get(asset.browser_download_url);
  if (`sha256:${createHash('sha256').update(zip).digest('hex')}` !== asset.digest) throw new Problem("The download was damaged, so it wasn't installed. Try again.");
  const tmp = fs.mkdtempSync(path.join(data, 'download-'));
  try {
    fs.writeFileSync(path.join(tmp, 'update.zip'), zip);
    await new Promise((ok, no) => execFile('/usr/bin/ditto', ['-x', '-k', path.join(tmp, 'update.zip'), path.join(tmp, 'files')], (e) => (e ? no(e) : ok())));
    install(path.join(tmp, 'files'));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

let busy = false;
async function update() {
  if (busy) throw new Problem('An update is already running.');
  busy = true;
  try {
    const { build } = active();
    if (!(await check()).available) return { updated: false };
    await (build.source ? updateSource(build) : updateRelease());
    return { updated: true };
  } finally { busy = false; }
}

const isBatch = (s) => /^\d{8}-\d{6}$/.test(s);
/** Keep a copy of a book on disk before updating. Returns its size, so the page can tell it was written in full. */
function saveCopy(batch, id, json) {
  if (!isBatch(batch) || !/^[\w-]{1,64}$/.test(id) || JSON.parse(json)?.book?.id !== id) throw new Problem("The safety copy doesn't look right, so nothing was updated.");
  const copies = path.join(data, 'before-update'), dir = path.join(copies, batch), file = path.join(dir, `${id}.json`);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(`${file}.part`, json, { flush: true });
  fs.renameSync(`${file}.part`, file);
  for (const old of fs.readdirSync(copies).filter(isBatch).sort().slice(0, -10)) fs.rmSync(path.join(copies, old), { recursive: true, force: true });
  return { saved: fs.statSync(file).size };
}

module.exports = { SHELL, Problem, setup, active, info, check, update, saveCopy };
