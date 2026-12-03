// Zips the packaged app into dist/Pips-Rust-Sprint-<version>-win-x64.zip, ready to attach to a GitHub release.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const { version } = require(path.join(root, 'package.json'));
const dir = path.join(root, 'dist', "Pip's Rust Sprint-win32-x64");
if (!fs.existsSync(dir)) throw new Error('Run `npm run package` first.');
const zip = path.join(root, 'dist', `Pips-Rust-Sprint-${version}-win-x64.zip`);
fs.rmSync(zip, { force: true });
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -LiteralPath '${dir.replace(/'/g, "''")}' -DestinationPath '${zip}' -CompressionLevel Optimal`], { stdio: 'inherit' });
console.log('release zip:', zip, (fs.statSync(zip).size / 1048576).toFixed(1), 'MB');
