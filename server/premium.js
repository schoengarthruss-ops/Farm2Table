// Premium codes: made by the game's owner with a Discord command, redeemed from the game's settings.
// Only a fingerprint of each code is stored, so the database never holds a code that still works.
// Secrets used by the Discord side: DISCORD_PUBLIC_KEY and DISCORD_OWNER_ID.
export const MAX_PCS = 3;
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';   // no I, L, O or U, so a code is easy to read aloud
const now = () => Math.floor(Date.now() / 1000);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = text => new Uint8Array((String(text).match(/../g) || []).map(h => parseInt(h, 16)));
const fingerprint = async code => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)));

// what someone typed, as the 15 letters and digits of a code (or '' if it cannot be one)
export function cleanCode(value) {
  let s = String(value ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (s.length === 18 && s.startsWith('F2T')) s = s.slice(3);
  s = s.replace(/O/g, '0').replace(/[IL]/g, '1');
  return s.length === 15 && [...s].every(c => ALPHABET.includes(c)) ? s : '';
}
const pretty = code => `F2T-${code.slice(0, 5)}-${code.slice(5, 10)}-${code.slice(10)}`;

export async function makeCode(env, label) {
  const code = [...crypto.getRandomValues(new Uint8Array(15))].map(b => ALPHABET[b & 31]).join('');
  await env.DB.prepare('INSERT INTO codes (code_hash, tail, label, created) VALUES (?, ?, ?, ?)').bind(await fingerprint(code), code.slice(10), label, now()).run();
  return pretty(code);
}

// Is this code good on this PC? Returns null if so, or why not. `playerId` puts the badge on a leaderboard row.
export async function useCode(env, value, device, playerId) {
  const code = cleanCode(value), wrong = 'That code is not right.';
  if (!code || !/^[0-9a-f]{32}$/.test(String(device))) return wrong;
  const hash = await fingerprint(code);
  const row = await env.DB.prepare('SELECT revoked FROM codes WHERE code_hash = ?').bind(hash).first();
  if (!row || row.revoked) return wrong;
  const known = await env.DB.prepare('SELECT 1 AS yes FROM code_devices WHERE code_hash = ? AND device = ?').bind(hash, device).first();
  if (!known) {
    // counted and added in one statement, so two PCs at once cannot both take the last place
    const added = await env.DB.prepare('INSERT INTO code_devices (code_hash, device, added) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM code_devices WHERE code_hash = ?1) < ?4 RETURNING device')
      .bind(hash, device, now(), MAX_PCS).first();
    if (!added) return `That code is already on ${MAX_PCS} PCs. Ask for it to be reset.`;
  }
  if (playerId) {
    await env.DB.prepare('UPDATE code_devices SET player_id = ? WHERE code_hash = ? AND device = ?').bind(playerId, hash, device).run();
    await env.DB.prepare('UPDATE players SET premium = 1 WHERE id = ?').bind(playerId).run();
  }
  return null;
}

// ---- the owner's commands ---------------------------------------------------
// a full code, or the last five characters that /codes shows
async function find(env, value) {
  const code = cleanCode(value);
  if (code) return env.DB.prepare('SELECT * FROM codes WHERE code_hash = ?').bind(await fingerprint(code)).first();
  const tail = String(value ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return tail.length === 5 ? env.DB.prepare('SELECT * FROM codes WHERE tail = ?').bind(tail).first() : null;
}
const forget = async (env, hash) => {
  await env.DB.prepare('UPDATE players SET premium = 0 WHERE id IN (SELECT player_id FROM code_devices WHERE code_hash = ?)').bind(hash).run();
  await env.DB.prepare('DELETE FROM code_devices WHERE code_hash = ?').bind(hash).run();
};

export async function command(env, name, options) {
  if (name === 'code') {
    const label = String(options.for ?? '').slice(0, 60), n = Math.max(1, Math.min(10, Math.floor(options.count || 1)));
    const codes = [];
    for (let i = 0; i < n; i++) codes.push(await makeCode(env, label));
    return `${n > 1 ? `${n} Premium codes` : 'Premium code'}${label ? ` for **${label}**` : ''}:\n${codes.map(c => `\`${c}\``).join('\n')}\nEnter it in the game under Settings → Premium. Each code works on up to ${MAX_PCS} PCs. Copy it now: it cannot be shown again.`;
  }
  if (name === 'codes') {
    const { results } = await env.DB.prepare('SELECT c.tail, c.label, c.created, c.revoked, (SELECT COUNT(*) FROM code_devices d WHERE d.code_hash = c.code_hash) AS pcs FROM codes c ORDER BY c.created DESC, c.rowid DESC LIMIT 20').all();
    if (!results.length) return 'No codes yet. Use /code to make one.';
    return 'Newest codes (ending · for · PCs):\n' + results.map(r => `\`…${r.tail}\` · ${r.label || 'no name'} · ${r.revoked ? 'revoked' : `${r.pcs}/${MAX_PCS}`} · <t:${r.created}:d>`).join('\n');
  }
  const row = await find(env, options.code);
  if (!row) return 'I could not find that code. Give the whole code, or the last five characters from /codes.';
  const which = `\`…${row.tail}\`${row.label ? ` (${row.label})` : ''}`;
  if (name === 'revoke') {
    await env.DB.prepare('UPDATE codes SET revoked = 1 WHERE code_hash = ?').bind(row.code_hash).run();
    await forget(env, row.code_hash);
    return `Revoked ${which}. Premium turns off on those PCs the next time the game starts online.`;
  }
  if (name === 'resetpcs') {
    if (row.revoked) return `${which} is revoked, so there is nothing to reset.`;
    await forget(env, row.code_hash);
    return `Reset ${which}. It can be used on ${MAX_PCS} PCs again.`;
  }
  return 'I do not know that command.';
}

// Discord calls this for every slash command, signed with the app's key.
export async function discord(env, request) {
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const signature = request.headers.get('x-signature-ed25519'), time = request.headers.get('x-signature-timestamp'), text = await request.text();
  if (!env.DISCORD_PUBLIC_KEY || !signature || !time || text.length > 8192) return reply({ error: 'Unsigned.' }, 401);
  let good = false;
  try {
    const key = await crypto.subtle.importKey('raw', unhex(env.DISCORD_PUBLIC_KEY), { name: 'Ed25519' }, false, ['verify']);
    good = await crypto.subtle.verify('Ed25519', key, unhex(signature), new TextEncoder().encode(time + text));
  } catch { }
  if (!good || Math.abs(now() - Number(time)) > 300) return reply({ error: 'Bad signature.' }, 401);
  const i = JSON.parse(text);
  if (i.type === 1) return reply({ type: 1 });   // Discord checking the address
  const say = content => reply({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } });   // flags 64: only the caller sees it
  if (i.type !== 2) return say('Nothing to do.');
  if (!env.DISCORD_OWNER_ID || (i.member?.user ?? i.user)?.id !== env.DISCORD_OWNER_ID) return say('Only the game’s owner can use this.');
  return say(await command(env, i.data.name, Object.fromEntries((i.data.options || []).map(o => [o.name, o.value]))));
}
