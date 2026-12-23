const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const semver = require('semver');

const toolbox = path.resolve(__dirname, '../..');
const site = path.resolve(toolbox, '../hejiaji.github.io');
const manifest = path.join(__dirname, 'package.json');
const output = path.join(__dirname, 'build');
const sourcePath = 'packages/academy';
// On macOS the system Git is configured to use the Keychain for both remotes.
const gitExecutable = process.env.GIT || (process.platform === 'darwin' ? '/usr/bin/git' : 'git');

function git(cwd, ...args) {
    return execFileSync(gitExecutable, args, {
        cwd, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'],
    }).trim();
}

function preflight(repo, branch, scope) {
    if (git(repo, 'branch', '--show-current') !== branch) {
        throw new Error('Expected ' + branch + ' in ' + repo);
    }
    if (git(repo, 'status', '--porcelain', '--', scope)) {
        throw new Error('Commit or set aside changes in ' + path.join(repo, scope) + ' first.');
    }
    git(repo, 'fetch', '--no-tags', 'origin', branch);
    if (git(repo, 'rev-list', '--count', 'HEAD..FETCH_HEAD') !== '0') {
        throw new Error('Update ' + repo + ' from origin/' + branch + ' before releasing.');
    }
    // Never include unrelated local commits in either push.
    if (git(repo, 'log', '-1', '--format=%H', 'FETCH_HEAD..HEAD', '--', ':(exclude)' + scope)) {
        throw new Error('Unpublished changes outside ' + scope + ' in ' + repo);
    }
}

function release() {
    preflight(toolbox, 'main', sourcePath);
    preflight(site, 'master', 'academy');

    const original = fs.readFileSync(manifest, 'utf8');
    const pkg = JSON.parse(original);
    const message = version => 'Release NS Academy v' + version;
    // Reuse the last release commit until the game changes again. A failed
    // source or Pages push can then be retried without spending another version.
    const last = git(toolbox, 'log', '-1', '--format=%s', '--', sourcePath);
    const bump = last !== message(pkg.version);
    if (bump) {
        pkg.version = semver.inc(pkg.version, 'patch');
        if (!pkg.version) throw new Error('Invalid Academy version');
        fs.writeFileSync(manifest, JSON.stringify(pkg, null, 2) + '\n');
    }
    try {
        execFileSync(process.execPath, ['build.js'], { cwd: __dirname, stdio: 'inherit' });
        if (bump) git(toolbox, 'commit', '-m', message(pkg.version), '--', sourcePath + '/package.json');
    } catch (error) {
        if (bump) fs.writeFileSync(manifest, original);
        throw error;
    }

    const source = git(toolbox, 'rev-parse', 'HEAD');
    git(toolbox, 'push', 'origin', source + ':refs/heads/main');
    const destination = path.join(site, 'academy');
    // Only prune previously published Academy assets missing from this build.
    for (const file of git(site, 'ls-files', '-z', '--', 'academy/').split('\0')) {
        if (file && !fs.existsSync(path.join(output, path.relative('academy', file)))) {
            fs.unlinkSync(path.join(site, file));
        }
    }
    fs.cpSync(output, destination, { recursive: true });
    if (git(site, 'status', '--porcelain', '--', 'academy')) {
        git(site, 'add', '-A', '--', 'academy');
        git(site, 'commit', '-m', 'Publish NS Academy v' + pkg.version + ' from Toolbox ' +
            source.slice(0, 7), '--', 'academy');
    }
    git(site, 'push', 'origin', 'HEAD:refs/heads/master');
    console.log('NS Academy v' + pkg.version + ' pushed to GitHub Pages.');
}

try {
    if (process.argv.length > 2) throw new Error('Usage: yarn release:academy');
    release();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
