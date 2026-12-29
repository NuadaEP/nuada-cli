const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const source = path.join(root, 'src', 'templates');
const destination = path.join(root, 'build', 'src', 'templates');

if (!fs.existsSync(source)) {
  throw new Error(`Templates directory not found: ${source}`);
}

fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });

const qualitySource = path.join(root, 'scripts', 'quality');
const qualityDestination = path.join(destination, 'support', 'quality');
if (fs.existsSync(qualitySource)) {
  fs.mkdirSync(path.dirname(qualityDestination), { recursive: true });
  fs.cpSync(qualitySource, qualityDestination, { recursive: true });
}
