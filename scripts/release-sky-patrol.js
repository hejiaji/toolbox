const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const semver = require('semver');

const root = path.resolve(__dirname, '..');
const src = 'packages/sky-patrol';
const versionFile = src + '/version.js';
const pages = 'origin/gh-pages';
const bumps = ['patch', 'minor', 'major'];
const binary = process.env.GIT || (process.platform === 'darwin' ? '/usr/bin/git' : 'git');
const runGit = (options, args) => execFileSync(binary, args, {
    cwd: root, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'], ...options,
}).trim();
const git = (...args) => runGit({}, args);

function readVersion(text) {
    const match = /^export const version = '(\d+\.\d+\.\d+)';$/.exec(text.trim());
    if (!match || !semver.inc(match[1], 'patch')) throw new Error('Invalid Sky Patrol version.js');
    return match[1];
}

function preflight() {
    git('fetch', '--no-tags', 'origin', 'main', 'gh-pages');
    git('merge-base', '--is-ancestor', 'origin/main', 'HEAD');
    const other = git('diff', '--name-only', 'origin/main', 'HEAD', '--', '.', ':!' + src,
        ':!scripts/release-sky-patrol.js', ':!scripts/test-sky-patrol.mjs', ':!package.json');
    const manifest = ref => {
        const pkg = JSON.parse(git('show', ref + ':package.json'));
        delete pkg.scripts['release:patrol'];
        return JSON.stringify(pkg);
    };
    if (other || manifest('origin/main') !== manifest('HEAD')) {
        throw new Error('Unpublished changes outside Sky Patrol on main.');
    }
}

function differsFromSource(ref) {
    // The production build excludes two source files and prepends a revision to sw.js.
    const diff = git('diff', '--name-only', ref + ':patrol', 'HEAD:' + src, '--',
        '.', ':!README.md', ':!assets/cover.png', ':!sw.js');
    const worker = git('show', ref + ':patrol/sw.js').replace(/^self\.patrolRevision = '[a-f0-9]+';\n/, '');
    return diff || worker !== git('show', 'HEAD:' + src + '/sw.js');
}

function nextVersion(current, published, bump) {
    if (!published && current === '1.0.0') return current;
    if (current === published) return semver.inc(published, bump);
    // A previous atomic push may have failed after the local version commit.
    if (published && bumps.some(kind => semver.inc(published, kind) === current)) return current;
    throw new Error('Unexpected Sky Patrol version v' + current + '. Check version.js against origin/gh-pages.');
}

function publish(tmp, version) {
    // A temporary index lets us replace only patrol/ on Pages without checking
    // out the rest of the site or touching the user's staged files.
    const build = path.join(tmp, 'build');
    const env = { ...process.env, GIT_INDEX_FILE: path.join(tmp, 'index'),
        GIT_DIR: git('rev-parse', '--absolute-git-dir'), GIT_WORK_TREE: build };
    const stage = (...args) => runGit({ cwd: build, env }, args);
    stage('read-tree', pages);
    stage('add', '-f', '-A', '--', 'patrol');
    const tree = stage('write-tree');
    if (differsFromSource(tree)) throw new Error('The built game differs from the committed Sky Patrol files.');
    const source = git('rev-parse', 'HEAD');
    const deployed = git('commit-tree', tree, '-p', pages, '-m',
        'Publish NS Sky Patrol v' + version + ' (' + source.slice(0, 7) + ')');
    git('push', '--atomic', 'origin', source + ':refs/heads/main', deployed + ':refs/heads/gh-pages');
}

function release() {
    const args = process.argv.slice(2);
    const dry = args.includes('--dry-run');
    const [bump = 'patch', extra] = args.filter(arg => arg !== '--dry-run');
    if (extra || !bumps.includes(bump)) throw new Error('Usage: yarn release:patrol [patch|minor|major] [--dry-run]');
    if (git('branch', '--show-current') !== 'main') throw new Error('Release Sky Patrol from main.');
    const dirty = git('status', '--porcelain', '--ignored', '--', src, ':!' + src + '/README.md',
        ':!' + src + '/assets/cover.png');
    if (!dry) {
        if (dirty) throw new Error('Commit the Sky Patrol changes before publishing.\n' + dirty);
        preflight();
    }
    const file = path.join(root, versionFile);
    const original = fs.readFileSync(file, 'utf8');
    const current = readVersion(original);
    const published = git('ls-tree', pages, '--', 'patrol/version.js') &&
        readVersion(git('show', pages + ':patrol/version.js'));
    if (published && !dirty && !differsFromSource(pages)) {
        console.log('NS Sky Patrol v' + published + ' is already published.');
        return;
    }
    const target = nextVersion(current, published, bump);
    console.log((dry ? 'Preview' : 'Releasing') + ' NS Sky Patrol v' + target);
    if (dry) return;

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'patrol-release-'));
    try {
        const options = { cwd: root, stdio: 'inherit',
            env: { ...process.env, BUILD_PATH: path.join(tmp, 'build') } };
        const head = git('rev-parse', 'HEAD');
        const next = original.replace(current, target);
        if (target !== current) fs.writeFileSync(file, next);
        try {
            execFileSync(process.execPath, ['scripts/test-sky-patrol.mjs'], options);
            execFileSync(process.execPath, ['scripts/build.js'], options);
            if (git('rev-parse', 'HEAD') !== head || fs.readFileSync(file, 'utf8') !== next) {
                throw new Error('The checkout changed during the build. Retry the release.');
            }
            if (target !== current) git('commit', '--only', '-m', 'Release NS Sky Patrol v' + target, '--', versionFile);
        } catch (error) {
            if (target !== current && fs.readFileSync(file, 'utf8') === next) fs.writeFileSync(file, original);
            throw error;
        }
        publish(tmp, target);
    } finally {
        fs.rmSync(tmp, { recursive: true });
    }
}

try {
    release();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
