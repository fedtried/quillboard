// node desktop/build.mjs site [--source]   build the site into build/
//                        app               build the Mac app from this clone and install it (npm run app)
//                        package           make the files people download, in release/ (npm run package)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const pkg = require('../package.json');
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'quillboard-'));

function site(source) {
  run('npm', 'run', 'build');
  const out = path.join(root, 'build');
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'dist'), path.join(out, 'site'), { recursive: true });
  let commit = 'unknown';
  try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim(); } catch { /* not a clone */ }
  const info = { version: pkg.version, commit, built: new Date().toISOString(), shell: require('./updates.cjs').SHELL };
  // Lets the Updates button use git. Downloads leave this out.
  if (source) Object.assign(info, { source: root, nodeDir: path.dirname(process.execPath) });
  fs.writeFileSync(path.join(out, 'build.json'), JSON.stringify(info, null, 2));
  return out;
}

/** The certificate for handing out Mac apps outside the App Store, if this Mac has one. */
function developerId() {
  try { return execFileSync('security', ['find-identity', '-v', '-p', 'codesigning']).toString().match(/"(Developer ID Application: [^"]+)"/)?.[1]; } catch { return undefined; }
}

async function macApp(arch, source, identity) {
  const { packager } = await import('@electron/packager');
  const dir = tmp(), stage = path.join(dir, 'app');
  fs.mkdirSync(path.join(stage, 'desktop'), { recursive: true });
  for (const f of ['main.cjs', 'preload.cjs', 'updates.cjs']) fs.copyFileSync(path.join(root, 'desktop', f), path.join(stage, 'desktop', f));
  fs.cpSync(site(source), path.join(stage, 'bundle'), { recursive: true });
  fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: 'quillboard', productName: 'Quillboard', version: pkg.version, main: 'desktop/main.cjs' }));
  const [out] = await packager({
    dir: stage, out: path.join(dir, 'out'), name: 'Quillboard', platform: 'darwin', arch, electronVersion: require('electron/package.json').version,
    icon: path.join(root, 'desktop/AppIcon.icns'), appBundleId: 'io.github.fedtried.quillboard', appCategoryType: 'public.app-category.productivity', prune: false, quiet: true,
    // Signed with the hardened runtime, then scanned by Apple. The login is kept in the keychain under this name (see CONTRIBUTING.md).
    ...(identity && { osxSign: { identity, optionsForFile: () => ({ hardenedRuntime: true }) }, osxNotarize: { keychainProfile: 'quillboard' } }),
  });
  const app = path.join(out, 'Quillboard.app');
  if (identity) {
    run('codesign', '--verify', '--deep', '--strict', app);
    run('xcrun', 'stapler', 'validate', app);
    run('spctl', '--assess', '--type', 'execute', '--verbose', app);
  } else run('codesign', '--force', '--deep', '-s', '-', app);
  return app;
}

const [task, flag] = process.argv.slice(2);
if (task === 'site') site(flag === '--source');
else if (task === 'app') {
  const app = await macApp(process.arch, true);
  let dest = '/Applications';
  try { fs.accessSync(dest, fs.constants.W_OK); } catch { dest = path.join(os.homedir(), 'Applications'); fs.mkdirSync(dest, { recursive: true }); }
  const target = path.join(dest, 'Quillboard.app');
  try { execFileSync('pgrep', ['-f', `${target}/Contents/MacOS/Quillboard`]); console.error('Quit Quillboard first, then run this again.'); process.exit(1); } catch { /* not running */ }
  fs.rmSync(target, { recursive: true, force: true });
  run('ditto', app, target);
  console.log(`Installed ${target}`);
} else if (task === 'package') {
  const identity = developerId();
  console.log(identity ? `Signing as ${identity}` : 'No Developer ID certificate, so people will see a warning the first time they open the app.');
  const app = await macApp('universal', false, identity), release = path.join(root, 'release'), disk = path.join(tmp(), 'disk');
  fs.rmSync(release, { recursive: true, force: true });
  fs.mkdirSync(release); fs.mkdirSync(disk);
  run('ditto', app, path.join(disk, 'Quillboard.app'));
  fs.symlinkSync('/Applications', path.join(disk, 'Applications'));
  if (!identity) fs.copyFileSync(path.join(root, 'desktop/first-time.txt'), path.join(disk, 'First time opening.txt'));
  run('hdiutil', 'create', '-quiet', '-volname', 'Quillboard', '-srcfolder', disk, '-fs', 'HFS+', '-format', 'ULMO', path.join(release, 'Quillboard.dmg'));
  if (identity) {
    // The disk image is what people download, so it needs scanning as well as the app inside it.
    const dmg = path.join(release, 'Quillboard.dmg');
    run('codesign', '--timestamp', '-s', identity, dmg);
    run('xcrun', 'notarytool', 'submit', dmg, '--keychain-profile', 'quillboard', '--wait');
    run('xcrun', 'stapler', 'staple', dmg);
    run('spctl', '--assess', '--type', 'open', '--context', 'context:primary-signature', '--verbose', dmg);
  }
  run('ditto', '-c', '-k', path.join(root, 'build'), path.join(release, 'quillboard-update.zip'));
  for (const f of fs.readdirSync(release)) console.log(f, (fs.statSync(path.join(release, f)).size / 1e6).toFixed(1), 'MB');
} else { console.error('Use: site, app or package'); process.exit(1); }
