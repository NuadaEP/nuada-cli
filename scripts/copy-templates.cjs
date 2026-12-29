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
