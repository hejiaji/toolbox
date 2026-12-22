const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const webpack = require('webpack');

const publicDir = path.join(__dirname, 'public');
const workerPath = path.join(__dirname, 'sw.js');

// Keep Academy self-contained so the home screen app can run under /academy/
// without downloading Toolbox or relying on the main site's other games.
function offlineAssets(compiler) {
    compiler.hooks.thisCompilation.tap('Academy', compilation => {
        compilation.contextDependencies.add(publicDir);
        compilation.fileDependencies.add(workerPath);
        compilation.hooks.processAssets.tap({
            name: 'Academy',
            stage: webpack.Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE,
        }, () => {
            const { RawSource } = webpack.sources;
            for (const file of fs.readdirSync(publicDir, { recursive: true, withFileTypes: true })) {
                if (!file.isFile() || file.name.startsWith('.')) continue;
                const fullPath = path.join(file.parentPath, file.name);
                const name = path.relative(publicDir, fullPath).split(path.sep).join('/');
                compilation.fileDependencies.add(fullPath);
                compilation.emitAsset(name, new RawSource(fs.readFileSync(fullPath)));
            }
            const template = fs.readFileSync(workerPath, 'utf8');
            const version = createHash('sha256').update(template);
            const assets = [];
            for (const name of Object.keys(compilation.assets).sort()) {
                if (/\.(md|txt|map)$/.test(name)) continue;
                version.update(name).update(compilation.assets[name].buffer());
                assets.push(name === 'index.html' ? './' : name);
            }
            // Stamp the document after hashing so it identifies the exact cache it came from.
            const id = version.digest('hex').slice(0, 16);
            const html = compilation.assets['index.html'].source().toString();
            compilation.updateAsset('index.html', new RawSource(html.replace('__VERSION__', id)));
            const worker = template.replace('__VERSION__', id)
                .replace('__ASSETS__', JSON.stringify(assets));
            compilation.emitAsset('sw.js', new RawSource(worker));
        });
    });
}

function build({ watch = false, output = path.join(__dirname, 'build') } = {}) {
    const compiler = webpack({
        mode: watch ? 'development' : 'production',
        context: __dirname,
        entry: './src/index.js',
        output: { path: output, filename: 'app.js', clean: true },
        module: {
            rules: [{
                test: /\.js$/,
                include: path.join(__dirname, 'src'),
                loader: require.resolve('babel-loader'),
                options: { babelrc: false, configFile: false, presets: [require.resolve('@babel/preset-react')] },
            }],
        },
        plugins: [offlineAssets],
        performance: false,
    });
    function report(error, stats) {
        if (error || stats.hasErrors()) {
            console.error(error || stats.toString({ all: false, errors: true }));
            if (!watch) process.exitCode = 1;
        } else {
            console.log('NS Academy built in', output);
        }
    }
    if (watch) return compiler.watch({ poll: 1000, ignored: /node_modules/ }, report);
    compiler.run((error, stats) => compiler.close(err => report(error || err, stats)));
}

if (require.main === module) build();
module.exports = build;
