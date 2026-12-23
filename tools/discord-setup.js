// Adds the Premium commands (/code, /codes, /revoke, /resetpcs) to your Discord app.
// Run it with "Set up Discord commands.cmd". The bot token is used once, here, and is not saved anywhere.
const readline = require('readline');

const text = (name, description, required) => ({ type: 3, name, description, required });
const COMMANDS = [
  { name: 'code', description: 'Make a Farm2Table Premium code', options: [text('for', 'Who it is for', false), { type: 4, name: 'count', description: 'How many (1 to 10)', min_value: 1, max_value: 10 }] },
  { name: 'codes', description: 'List the newest Premium codes' },
  { name: 'revoke', description: 'Turn a Premium code off for good', options: [text('code', 'The code, or its last five characters', true)] },
  { name: 'resetpcs', description: 'Let a code be used on new PCs again', options: [text('code', 'The code, or its last five characters', true)] }
  // hidden from everyone but server admins; the server also checks that it is you
].map(c => ({ ...c, default_member_permissions: '0', contexts: [0] }));

function ask(question, hidden) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(question, answer => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(answer.trim()); });
    if (hidden) rl._writeToOutput = () => {};
  });
}

async function register(app, token, base = 'https://discord.com/api/v10') {
  const res = await fetch(`${base}/applications/${app}/commands`, { method: 'PUT', headers: { authorization: 'Bot ' + token, 'content-type': 'application/json' }, body: JSON.stringify(COMMANDS) });
  if (!res.ok) throw new Error(res.status === 401 ? 'Discord refused that token. Copy it again from the Bot page.' : `Discord said ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

module.exports = { COMMANDS, register };
if (require.main === module) (async () => {
  console.log('This adds the Premium commands to your Discord app.\n');
  const app = await ask('Application ID (General Information page): ');
  if (!/^\d{17,20}$/.test(app)) throw new Error('An Application ID is a long number.');
  const token = await ask('Bot token (Bot page, "Reset Token"). Right-click to paste; nothing will show: ', true);
  if (token.length < 50) throw new Error('That is too short to be a bot token.');
  await register(app, token);
  console.log('\nDone. The commands are added. You can close this window.');
})().catch(e => { console.error('\n' + e.message); process.exitCode = 1; });
