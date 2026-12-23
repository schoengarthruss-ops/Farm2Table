// Commits the project to GitHub through the signed-in `gh` tool, for PCs without git.
//   node tools/publish-source.js "What changed"
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const REPO = 'schoengarthruss-ops/Farm2Table';
const root = path.join(__dirname, '..');
const message = process.argv[2] || 'Update';

const gh = (endpoint, body, method = body ? 'POST' : 'GET') => JSON.parse(execFileSync('gh', ['api', endpoint, '-X', method, ...(body ? ['--input', '-'] : [])],
  { input: body ? JSON.stringify(body) : undefined, maxBuffer: 64 * 1024 * 1024, encoding: 'utf8' }));

// the same things .gitignore leaves out
const skip = rel => /(^|\/)(node_modules|\.wrangler)(\/|$)|(^|\/)\.dev\.vars$|^installer\/(cache|dist|build)(\/|$)|^game\/_|^plans(\/|$)/.test(rel);
function files(dir = '') {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e => {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    return skip(rel) ? [] : e.isDirectory() ? files(rel) : [rel];
  });
}

const user = gh('user');
const who = { name: user.login, email: `${user.id}+${user.login}@users.noreply.github.com` };   // keeps the real address out of the history
const head = gh(`repos/${REPO}/git/ref/heads/main`).object.sha;
const list = files();
const tree = list.map(rel => ({ path: rel, mode: '100644', type: 'blob', sha: gh(`repos/${REPO}/git/blobs`, { content: fs.readFileSync(path.join(root, rel)).toString('base64'), encoding: 'base64' }).sha }));
const made = gh(`repos/${REPO}/git/trees`, { tree });
const commit = gh(`repos/${REPO}/git/commits`, { message, tree: made.sha, parents: [head], author: who, committer: who });
gh(`repos/${REPO}/git/refs/heads/main`, { sha: commit.sha }, 'PATCH');
console.log(`committed ${list.length} files: ${list.join(', ')}`);
