/* ---------- round 5: sync targets, reach from anywhere, keys and recovery ---------- */
// Everything here is simulated. Domains are placeholders (yourdomain.com, example.net, 203.0.113.x),
// devices are fictional, and no real token, key, QR code or recovery word appears anywhere.

const RA_HOST = 'fluidlibrary.yourdomain.com', RA_API = 'fluidlibrary-api.yourdomain.com', RA_SVC = 'http://fluidlibrary:7801', RA_LAN = '192.168.1.24:7800';
if (!S.prefs.ra) S.prefs.ra = {m: {cloudflare: {step: 5, done: true}}, approve: 'any', strict: false, wordsAt: 'Dec 9', restoreDays: 34, firstRun: false};

/* ---------- presence: a fresh fingerprint or PIN for risky actions ---------- */
const FP = '<svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 11v3a8 8 0 0 0 1 4"/><path d="M8.5 12a3.5 3.5 0 0 1 7 0v1.5a12 12 0 0 0 .8 4"/><path d="M5.5 15.5A8 8 0 0 1 5 12a7 7 0 0 1 12.5-4.3"/><path d="M19 10.5a7 7 0 0 1 .3 2"/><path d="M9.6 20a11 11 0 0 1-1.6-5"/><path d="M7.5 4.6A9.5 9.5 0 0 1 16.5 4"/></svg>';
function presence(what, then) {
  const ov = sheet('Confirm it\'s you', `<div style="display:grid;place-items:center;gap:10px;text-align:center;padding:10px 0">
    <span style="color:var(--acc)">${FP}</span><p style="margin:0"><b>${esc(what)}</b></p>
    <p class="muted sm" style="margin:0;max-width:34ch">This needs your fingerprint or device PIN every time, even while the app is unlocked.</p>
    <div style="display:flex;gap:8px;margin-top:6px"><button class="btn pri" data-pfp>Use fingerprint</button><button class="btn ghost" data-ppin>Use PIN instead</button></div></div>`, {center: true});
  const ok = () => { $('.body', ov).innerHTML = `<div style="display:grid;place-items:center;gap:8px;padding:30px 0;color:var(--ok)">${ico('check', 40)}<b>Confirmed</b></div>`; setTimeout(() => { closeOv(ov); then(); }, 550); };
  ov.querySelector('[data-pfp]').onclick = ok;
  ov.querySelector('[data-ppin]').onclick = () => { $('.body', ov).innerHTML = `<div style="display:grid;gap:12px;padding:10px 0"><label class="fld"><span>Device PIN</span><input type="password" inputmode="numeric" placeholder="••••" autofocus></label><button class="btn pri" data-pgo>Confirm</button></div>`; ov.querySelector('[data-pgo]').onclick = ok; };
}

/* ---------- sync targets (built for hundreds) ---------- */
const SYNC_KINDS = [['server','FluidLibrary server','shield'],['webdav','WebDAV / Nextcloud','cloud'],['gdrive','Google Drive','cloud'],['dropbox','Dropbox','cloud'],['onedrive','OneDrive','cloud'],['s3','S3 storage','archive'],['sftp','SFTP','key'],['smb','SMB share','folder'],['syncthing','Syncthing folder','refresh']];
const SYNC_ST = {ok: ['Synced', ''], setup: ['Not set up', 'warn'], err: ['Error', 'err'], pause: ['Paused', 'warn']};
const SYNC = (() => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const places = ['Home NAS','Office','Mom\'s house','Cabin','Studio','Book club','Backup box','Garage Pi','Work laptop','Library server','Travel drive','Kids\' tablet','Shared family','Old desktop','University','Sister\'s Nextcloud','Basement rack','Seedbox','Coworking','Holiday flat'];
  const ago = ['just now','2 min ago','14 min ago','1 hour ago','3 hours ago','yesterday','2 days ago','last week'];
  const out = [{id: 's0', n: 'Home server', k: 'server', addr: 'library.example.net', st: 'ok', at: '2 min ago'}];
  for (let i = 1; i < 200; i++) {
    const k = SYNC_KINDS[Math.floor(rnd() * SYNC_KINDS.length)][0], p = places[Math.floor(rnd() * places.length)], r = rnd();
    const st = i === 3 || i === 41 || i === 117 ? 'err' : i % 29 === 5 ? 'setup' : i % 61 === 9 ? 'pause' : r < .035 ? 'setup' : 'ok';
    const host = p.toLowerCase().replace(/[^a-z]+/g, '') + (i % 7) + '.example.net';
    const addr = {server: host, webdav: `https://${host}/remote.php/dav`, gdrive: 'Google account · FluidLibrary folder', dropbox: 'Dropbox · /Apps/FluidLibrary', onedrive: 'OneDrive · /FluidLibrary', s3: `s3://${p.toLowerCase().replace(/[^a-z]+/g, '-')}-${i}`, sftp: `sftp://${host}/books`, smb: `\\\\${p.replace(/[^A-Za-z]+/g, '')}\\Books`, syncthing: `Folder “fluidlibrary-${i}”`}[k];
    out.push({id: 's' + i, n: `${p} ${['', '2', 'B', 'mirror'][i % 4]}`.trim() + (i > 20 ? ` #${i}` : ''), k, addr, st, at: st === 'setup' ? '' : ago[Math.floor(rnd() * ago.length)],
      why: st === 'err' ? ['The server turned down the sign-in', 'Certificate changed since linking', 'Storage is full'][i % 3] : st === 'setup' ? ['Needs a password', 'Needs a folder', 'Waiting for you to sign in'][i % 3] : st === 'pause' ? 'Paused by you' : ''});
  }
  return out;
})();
const syncKind = k => SYNC_KINDS.find(x => x[0] === k) || SYNC_KINDS[0];
const syncCounts = () => { const c = {ok: 0, setup: 0, err: 0, pause: 0}; SYNC.forEach(s => c[s.st]++); return c; };
const syncOrder = (list, how) => list.slice().sort(how === 'name' ? (a, b) => a.n.localeCompare(b.n) : (a, b) => ['err', 'setup', 'pause', 'ok'].indexOf(a.st) - ['err', 'setup', 'pause', 'ok'].indexOf(b.st));
const syncRow = s => { const [l, c] = SYNC_ST[s.st], kk = syncKind(s.k);
  return `<div class="row srow syncrow" data-sync-id="${s.id}" data-sq="${esc((s.n + ' ' + kk[1] + ' ' + s.addr + ' ' + l).toLowerCase())}" data-sst="${s.st}" data-skk="${s.k}">
    <span class="ic">${ico(kk[2], 20)}</span><span class="grow" style="min-width:0"><b>${esc(s.n)}</b><small class="ell">${esc(kk[1])} · ${esc(s.addr)}</small></span>
    <span class="sstat ${c}"><span class="dot ${c}"></span>${l}${s.st === 'ok' ? ` · ${s.at}` : s.why ? `<small>${esc(s.why)}</small>` : ''}</span>
    ${s.st === 'ok' ? `<button class="btn sm ghost" data-act5="syncinfo" data-id="${s.id}">Details</button>` : `<button class="btn sm ${s.st === 'err' ? 'pri' : ''}" data-act5="syncinfo" data-id="${s.id}">${s.st === 'setup' ? 'Set up' : s.st === 'err' ? 'Fix' : 'Resume'}</button>`}</div>`; };
const syncSummary = () => { const c = syncCounts(); return `${SYNC.length} targets · <span class="okc">${c.ok} synced</span>${c.err ? ` · <span class="errc">${c.err} with errors</span>` : ''}${c.setup ? ` · <span class="warnc">${c.setup} not set up</span>` : ''}${c.pause ? ` · ${c.pause} paused` : ''}`; };

SETS.sync = () => group('Sync targets', `<p class="sm" style="margin:6px 0 4px">${syncSummary()}</p><p class="xs muted" style="margin:0 0 6px">Problems first. Everything is end-to-end encrypted, so a target only stores scrambled data.</p>
    <div class="slist">${syncOrder(SYNC).slice(0, 5).map(syncRow).join('')}</div>
    <div class="row" style="border:0;gap:8px"><button class="btn sm pri" data-go="prefs-synclist">See all ${SYNC.length}${ico('chevr', 16)}</button><button class="btn sm" data-act5="addsync">${ico('plus', 16)}Add a target</button></div>`) +
  group('Every target', sw('x.sbooks', true, 'Sync book files too', 'Off: only positions, notes and settings') + sw('x.swifi', false, 'Only on Wi-Fi') +
    `<div class="row"><span class="grow">Encryption<small>End to end, hybrid post-quantum: X25519 + ML-KEM-1024 keys, XChaCha20-Poly1305 data, keys that ratchet forward. Targets only see scrambled data and its size.</small></span><span class="pill ok">${ico('lock', 12)}On</span></div>`) +
  group('Away from home', raCard()) +
  group('Self-hosting', `<p class="sm muted">Run the FluidLibrary server on a Raspberry Pi, NAS or small VPS with Docker. It uses about 25 MB of RAM when idle, serves the web app and keeps your sync and backups.</p><button class="btn sm ghost" data-act="selfhost">Setup guide</button>`);

SETS.synclist = () => { const c = syncCounts();
  return `<div class="brtools"><label class="search">${ico('search', 18)}<input id="syq" type="search" placeholder="Search ${SYNC.length} targets by name, address or type" aria-label="Search sync targets"></label>
      <select id="sykind" aria-label="Type"><option value="">Every type</option>${SYNC_KINDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
      <select id="sysort" aria-label="Sort"><option value="st">Problems first</option><option value="name">Name</option></select></div>
    <div class="views" style="padding:8px 0" role="group" aria-label="Status">${[['all', 'All', SYNC.length], ['attn', 'Needs attention', c.err + c.setup + c.pause], ['ok', 'Synced', c.ok], ['setup', 'Not set up', c.setup], ['err', 'Errors', c.err], ['pause', 'Paused', c.pause]].map(([k, l, n]) => `<button class="chip ${(S.syF || 'all') === k ? 'on' : ''}" data-syf="${k}">${l} <span class="muted">${n}</span></button>`).join('')}</div>
    <p class="xs muted" id="sycount" style="margin:2px 0 6px"></p>
    <div class="slist" id="syall">${syncOrder(SYNC, S.sySort).map(syncRow).join('')}</div>
    <p class="sm muted" id="synone" hidden>No targets match.</p>
    <div class="row" style="border:0;gap:8px"><button class="btn sm" data-act5="addsync">${ico('plus', 16)}Add a target</button><button class="btn sm ghost" data-act5="syncall">Sync all now</button></div>`; };
function syFilter() {
  const q = (($('#syq') || {}).value || '').toLowerCase().trim(), k = ($('#sykind') || {}).value || '', f = S.syF || 'all';
  let n = 0;
  $$('#syall .syncrow').forEach(r => { const st = r.dataset.sst, ok = (!q || q.split(/\s+/).every(w => r.dataset.sq.includes(w))) && (!k || r.dataset.skk === k) && (f === 'all' || (f === 'attn' ? st !== 'ok' : st === f)); r.hidden = !ok; if (ok) n++; });
  const c = $('#sycount'); if (c) c.textContent = n === SYNC.length ? `All ${n} targets` : `Showing ${n} of ${SYNC.length}`;
  const no = $('#synone'); if (no) no.hidden = n > 0;
}
function syncInfo(id) {
  const s = SYNC.find(x => x.id === id), kk = syncKind(s.k), [l, c] = SYNC_ST[s.st];
  const fix = s.st === 'setup' ? `<div class="group" style="margin-top:10px"><h3>To finish setting it up</h3>${s.why === 'Needs a password' ? `<label class="fld"><span>App password</span><input type="password" placeholder="From your ${esc(kk[1])} account"></label>` : s.why === 'Needs a folder' ? `<label class="fld"><span>Folder</span><input type="text" value="/FluidLibrary"></label>` : `<button class="btn sm">Sign in to ${esc(kk[1])}</button>`}</div>`
    : s.st === 'err' ? `<div class="lockcard" style="margin-top:10px">${ico('info', 20)}<span class="grow"><b>${esc(s.why)}</b><small>${s.why.startsWith('Certificate') ? 'The target shows a different certificate than when you linked it. If you didn\'t change it, don\'t continue: link it again at home.' : s.why.startsWith('Storage') ? 'Free some space on the target, or turn off book files for it.' : 'Check the app password for this target, then test again.'}</small></span></div>` : '';
  const ov = sheet(s.n, `<div class="row"><span class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--bg2);display:grid;place-items:center">${ico(kk[2])}</span><span class="grow"><b>${esc(kk[1])}</b><small>${esc(s.addr)}</small></span><span class="sstat ${c}"><span class="dot ${c}"></span>${l}</span></div>
    ${s.st === 'ok' ? `<p class="sm muted">Last synced ${esc(s.at)} · end-to-end encrypted</p>` : ''}${fix}
    <div class="row" style="gap:8px;border:0;flex-wrap:wrap"><button class="btn sm pri" data-act5="testconn">Test connection</button>${s.st === 'pause' ? '<button class="btn sm" data-sy-do="resume">Resume</button>' : '<button class="btn sm" data-sy-do="now">Sync now</button><button class="btn sm ghost" data-sy-do="pause">Pause</button>'}<button class="btn sm ghost" data-sy-do="remove" style="color:var(--danger)">${ico('trash', 16)}Remove</button></div>`);
  ov.addEventListener('click', e => { const t = e.target.closest('[data-sy-do]'); if (!t) return; const v = t.dataset.syDo;
    if (v === 'remove') return presence(`Remove ${s.n}`, () => { SYNC.splice(SYNC.indexOf(s), 1); closeOv(ov); render(true); toast(`${s.n} removed · in the trash for 7 days`, 'Undo', () => {}); });
    s.st = v === 'pause' ? 'pause' : 'ok'; s.at = 'just now'; s.why = v === 'pause' ? 'Paused by you' : ''; closeOv(ov); render(true); toast(v === 'pause' ? 'Paused' : 'Synced'); });
}
function addSyncSheet() {
  const ov = sheet('Add a sync target', `<p class="sm muted">Your library is encrypted on this device before it leaves, so any of these works safely.</p><div class="thm" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${SYNC_KINDS.map(([k, l, i]) => `<button data-addk="${k}" style="padding:12px;display:grid;gap:6px">${ico(i, 22)}<span style="padding:0">${l}</span></button>`).join('')}</div>`, {center: true});
  ov.addEventListener('click', e => { const t = e.target.closest('[data-addk]'); if (!t) return; const k = t.dataset.addk; SYNC.unshift({id: 's' + uid(), n: 'New ' + syncKind(k)[1], k, addr: 'Not set up yet', st: 'setup', at: '', why: 'Needs a password'}); closeOv(ov); render(true); toast('Added · finish setting it up'); });
}

/* ---------- reach from anywhere: the methods and their steps ---------- */
const RA = {
  cloudflare: {n: 'Cloudflare Tunnel', ic: 'cloud', effort: 'Easy · about 15 minutes', cost: 'Free', sees: 'That you connected, when, from where and how much. Never your data.', ports: 'None', dash: 'Open the Cloudflare dashboard',
    steps: [
      {t: 'Create a tunnel', d: 'In Cloudflare, open Zero Trust › Networks › Tunnels and create a tunnel of the type Cloudflared. Copy its token and paste it here. FluidLibrary runs the connector for you, so no port opens at home.', path: ['Zero Trust', 'Networks', 'Tunnels'], btn: 'Create a tunnel', input: ['Tunnel token', 'Paste the token from the tunnel\'s page'], ck: 'The tunnel connects', ok: 'Connected · 4 connections to the nearest Cloudflare locations', bad: 'Cloudflare didn\'t accept the token. Copy it again from the tunnel\'s page; it\'s the long text after --token.'},
      {t: 'Add two public hostnames', d: 'Browsers and apps get their own address, so each can have the gate that fits it. In your tunnel, open Public hostnames and add both, pointing at this server.', path: ['Networks', 'Tunnels', 'Public hostnames'], btn: 'Add a public hostname', copy: [['For browsers', RA_HOST], ['For apps', RA_API], ['Service for both', RA_SVC]], ck: 'Both addresses reach this server, and the server identity key matches', ok: 'Both reach this server · identity key matches (ML-DSA-87 + Ed25519)', bad: `${RA_API} answers, but not with this server's identity key. Check that the service is ${RA_SVC}.`},
      {t: 'Guard the browser address', opt: true, d: 'In Access › Applications, add a self-hosted application for the browser address. Allow your email, with a login that supports passkeys: GitHub, Google, Microsoft, a self-hosted Pocket ID or Authentik, or Cloudflare\'s own security-key MFA. Never rely on emailed one-time codes alone. Set the session to 30 days so you aren\'t asked twice.', path: ['Access', 'Applications', 'Add an application'], btn: 'Self-hosted', copy: [['Application domain', RA_HOST], ['Session duration', '30 days']], ck: 'A browser that isn\'t signed in is stopped', ok: 'An anonymous browser was stopped at Cloudflare', bad: 'An anonymous browser got through. Check that the application covers the whole domain and has an Allow rule.'},
      {t: 'Let your apps in with device certificates', opt: true, d: 'Each device gets its own certificate, from a key that never leaves its security chip. Turn on client certificates for the apps address (SSL/TLS › Client Certificates › Hosts), add this firewall rule with the action Block, then paste an API token that can only manage client certificates for this zone.', path: ['SSL/TLS', 'Client Certificates', 'Hosts'], btn: 'Edit hosts', copy: [['Host', RA_API], ['WAF custom rule (action: Block)', `(http.host eq "${RA_API}" and not cf.tls_client_auth.cert_verified)`]], input: ['API token', 'Permission: SSL and Certificates › Edit, this zone only'], ck: 'A request without a certificate is blocked, and a test certificate gets through', ok: 'Blocked without a certificate · test certificate got through · certificates will be issued per device', bad: 'Cloudflare is asking for a login on the apps address. Check that the Access application only covers the browser address.', note: 'If your plan doesn\'t include client certificates, FluidLibrary gives each device its own Access service token instead. The device list then shows "Token gate" for those devices.'},
      {t: 'Tighten the settings', d: 'Set the minimum TLS version to 1.3, turn on HSTS, add a cache rule that bypasses the cache for both addresses, turn Bot Fight Mode off for the apps address, and add a rate limit on sign-in.', path: ['SSL/TLS', 'Edge Certificates'], btn: 'Minimum TLS version', copy: [['Rate limit path', '/api/signin'], ['Cache rule', `(http.host in {"${RA_HOST}" "${RA_API}"})`]], ck: 'The server checks each setting', ok: 'TLS 1.3 ✓ · HSTS ✓ · cache bypass ✓ · Bot Fight Mode off for apps ✓ · sign-in rate limit ✓', bad: 'Missing: HSTS. Turn it on under SSL/TLS › Edge Certificates, then check again.'}]},
  pangolin: {n: 'Self-hosted tunnel', sub: 'Pangolin on a small VPS (frp and rathole too)', ic: 'shield', effort: 'Medium · about 30 minutes', cost: 'A small VPS, from about $4 a month', sees: 'Only you: you run the VPS. Its host sees encrypted traffic.', ports: 'None at home', dash: 'Open the Pangolin docs',
    steps: [
      {t: 'Set up Pangolin on a VPS', d: 'Rent a small VPS, install Pangolin with its guide, and point your domain at the VPS.', path: ['Your VPS', 'Terminal'], btn: 'Install', copy: [['Domain for FluidLibrary', RA_HOST]], ck: 'Your domain points at the VPS and Pangolin answers', ok: 'Pangolin answers at pangolin.yourdomain.com', bad: 'The domain still points somewhere else. DNS changes can take a few minutes.'},
      {t: 'Connect this server as a site', d: 'In Pangolin, add a site, choose Newt, and paste the site\'s ID and secret here. FluidLibrary runs Newt for you.', path: ['Sites', 'Add a site', 'Newt'], btn: 'Create site', input: ['Newt ID and secret', 'Paste both from the site page'], ck: 'Newt connects to your VPS', ok: 'Connected through WireGuard to your VPS', bad: 'Newt couldn\'t sign in. Copy the ID and secret again.'},
      {t: 'Add a resource', d: 'Add an HTTP resource for FluidLibrary on your domain, with this server as its target.', path: ['Resources', 'Add a resource'], btn: 'Create resource', copy: [['Domain', RA_HOST], ['Target', RA_SVC]], ck: 'It reaches this server, and the identity key matches', ok: 'Reaches this server · identity key matches', bad: 'The resource answers, but not with this server\'s identity key. Check the target.'},
      {t: 'Add Pangolin\'s login for browsers', opt: true, d: 'Turn on Pangolin authentication for browsers, and add a rule that lets FluidLibrary\'s apps through with their own per-device header.', path: ['Resources', 'Authentication', 'Rules'], btn: 'Add rule', copy: [['Rule: allow when header present', 'X-FluidLibrary-Device']], ck: 'A browser that isn\'t signed in is stopped, and an app gets through', ok: 'Anonymous browser stopped · app got through', bad: 'Pangolin is asking apps for a login. Check the rule for the device header.'}],
    extra: 'Using frp or rathole instead? FluidLibrary makes a ready-to-paste config for both.'},
  domain: {n: 'Own domain + reverse proxy', sub: 'Caddy, nginx or Traefik with a forwarded port', ic: 'globe', effort: 'Medium · about 20 minutes', cost: 'A domain, about $10 a year', sees: 'Nobody else. But your home IP address becomes public.', ports: '443 on your router', dash: '',
    steps: [
      {t: 'Point your domain at home', d: 'Add a DNS record for your domain that points at your home IP, or use a dynamic DNS name if your IP changes.', path: ['Your DNS provider', 'DNS records'], btn: 'Add record', copy: [['Name', RA_HOST], ['Your home IP right now', '203.0.113.24']], ck: 'The name points at your home', ok: `${RA_HOST} → 203.0.113.24`, bad: 'The name points at a different address. DNS changes can take a few minutes.'},
      {t: 'Forward port 443', d: 'On your router, forward port 443 (TCP) to this machine.', path: ['Router', 'Port forwarding'], btn: 'Add rule', copy: [['Forward to', '192.168.1.24:443']], ck: 'Port 443 is reachable from outside', ok: 'Reachable from outside', bad: 'Nothing answers on 443 from outside. Some internet providers block it; a tunnel is the easier way then.'},
      {t: 'Add the proxy config', d: 'Paste this into your proxy. It gets a certificate on its own, uses TLS 1.3, and tells FluidLibrary which proxy to trust.', snippet: true, ck: 'A valid certificate, it reaches this server, and the identity key matches', ok: 'Valid certificate · reaches this server · identity key matches', bad: 'The certificate isn\'t valid yet. Caddy needs port 80 too for the first certificate.'},
      {t: 'Add a login gate for browsers', opt: true, d: 'Put Authelia, Authentik or oauth2-proxy in front with forward-auth, and let the app paths through when they carry their per-device credential.', path: ['Proxy config', 'forward_auth'], btn: 'Add', copy: [['Paths that accept device credentials', '/api/*']], ck: 'A browser that isn\'t signed in is stopped, and an app gets through', ok: 'Anonymous browser stopped · app got through', bad: 'Your gate is asking apps for a login. Check its rule for /api/*.'},
      {t: 'Recommended: block attackers', opt: true, d: 'Your home IP is now public. CrowdSec or fail2ban blocks addresses that keep trying, on top of FluidLibrary\'s own limits.', path: ['Server', 'Security'], btn: 'Install', ck: 'A blocker is watching the proxy logs', ok: 'CrowdSec is watching', bad: 'No blocker found. This step is optional.'}]},
  hosted: {n: 'Other hosted tunnel', sub: 'Tailscale Funnel, ngrok and similar', ic: 'link', effort: 'Easy', cost: 'Free or paid', sees: 'That provider sees when, from where and how much. Never your data.', ports: 'None', dash: '',
    steps: [{t: 'Paste the public address', d: 'Start the tunnel with your provider so it points at this server, then paste the public HTTPS address it gives you.', path: ['Your tunnel', 'Public URL'], btn: 'Copy URL', copy: [['Point the tunnel at', RA_SVC]], input: ['Public HTTPS address', 'https://…'], ck: 'It reaches this server, and the identity key matches', ok: 'Reaches this server · identity key matches', bad: 'That address answers, but not with this server\'s identity key.'}]},
  vpn: {n: 'VPN', sub: 'Tailscale, WireGuard or ZeroTier. Optional, never required', ic: 'lock', effort: 'Easy, but every device needs the VPN app', cost: 'Free', sees: 'WireGuard: nobody. Tailscale and ZeroTier: which of your devices connect, not your data.', ports: 'None for Tailscale and ZeroTier; one for WireGuard', dash: '',
    steps: [
      {t: 'Install the VPN', d: 'Install Tailscale, WireGuard or ZeroTier on this server and on each device you want to use away from home.', path: ['VPN app', 'Devices'], btn: 'Add device', ck: 'This server is on the VPN', ok: 'This server is on the VPN at 100.64.0.7', bad: 'This server isn\'t on a VPN yet.'},
      {t: 'Add the VPN address', d: 'FluidLibrary found this address. Apps try it when your home network isn\'t around.', copy: [['VPN address', '100.64.0.7:7800']], ck: 'Reachable over the VPN, with the certificate and identity key pinned', ok: 'Reachable · certificate and identity key match', bad: 'Not reachable over the VPN. Is the VPN app on?'}]},
  home: {n: 'Home only', sub: 'Nothing to set up', ic: 'home', effort: 'None', cost: 'Free', sees: 'Nobody', ports: 'None', dash: '', steps: []}
};
const raOn = () => Object.keys(RA).filter(k => S.prefs.ra.m[k] && S.prefs.ra.m[k].done);
const raChips = () => { const on = raOn().filter(k => k !== 'home'); return on.length ? on.map(k => `<span class="pill ok">${ico('check', 12)}${esc(RA[k].n.replace(' Tunnel', '').replace('Own domain + reverse proxy', 'Own domain').replace('Self-hosted tunnel', 'Pangolin').replace('Other hosted tunnel', 'Hosted tunnel'))}</span>`).join('') : '<span class="pill warn">Not set up</span>'; };
const isServerUI = () => S.plat === 'web';
function raCard() {
  return `<div class="racard"><div class="row" style="border:0;padding:4px 0"><span class="ic big">${ico('globe', 22)}</span><span class="grow"><b>Reach FluidLibrary from anywhere</b><small>No VPN needed. At home your devices talk to the server directly.</small></span></div>
    <div class="rastat"><span class="sm"><b>Away from home:</b></span>${raChips()}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm pri" data-go="prefs-remote">${raOn().length ? 'Manage' : 'Set up'}${ico('chevr', 16)}</button><button class="btn sm" data-act5="testconn">Test connection</button></div></div>`;
}

/* ---------- the "Reach from anywhere" page ---------- */
SETS.remote = () => {
  const ra = S.prefs.ra, on = raOn();
  const methods = Object.entries(RA).filter(([k]) => k !== 'home').map(([k, m]) => { const st = ra.m[k] || {}, n = m.steps.length;
    return `<div class="row srow"><span class="ic">${ico(m.ic, 20)}</span><span class="grow"><b>${esc(m.n)}</b><small>${st.done ? `Working · ${k === 'cloudflare' ? RA_HOST + ' and ' + RA_API : k === 'vpn' ? '100.64.0.7' : RA_HOST}` : st.step ? `Set up ${st.step} of ${n} steps · you can carry on where you left off` : esc(m.sub || m.effort)}</small></span>
      ${st.done ? `<span class="pill ok">${ico('check', 12)}On</span><button class="btn sm ghost" data-ra-open="${k}">Steps</button>` : `<button class="btn sm ${st.step ? 'pri' : ''}" data-ra-open="${k}">${st.step ? 'Continue' : 'Set up'}</button>`}</div>`; }).join('');
  const client = !isServerUI() ? `<div class="lockcard" style="margin-bottom:12px">${ico('info', 20)}<span class="grow"><b>The setup happens on your server</b><small>This app can't sign in to Cloudflare or a VPS for you. Open the server's setup in a browser at home, or read the same steps here.</small></span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm pri" data-act5="openserver">Open the server's setup</button><button class="btn sm" data-ra-pick="ro">Show me the steps here</button></span></div>` : '';
  return client + `<div class="racard"><div class="rastat"><span class="sm"><b>Away from home:</b></span>${raChips()}</div><p class="xs muted" style="margin:6px 0 0">Apps try your home network first, then each way in below, in order, and switch on their own. Switching providers never means linking devices again.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${isServerUI() ? `<button class="btn sm pri" data-ra-pick="new">${ico('plus', 16)}Add a way in</button>` : ''}<button class="btn sm" data-act5="testconn">Test connection</button><button class="btn sm ghost" data-act5="trouble">Troubleshooting</button></div></div>` +
    group('Ways in', `<div class="row srow"><span class="ic">${ico('home', 20)}</span><span class="grow"><b>Home network</b><small>${RA_LAN} · certificate and identity key pinned</small></span><span class="pill ok">${ico('check', 12)}Always on</span></div>${methods}`) +
    group('Keys and recovery', `<div class="row"><span class="grow">Your personal key<small>Created Dec 9 · signs every device you link · sealed by this device's security chip</small></span><span class="pill ok">${ico('key', 12)}Sealed</span></div>
      <div class="row"><span class="grow">Recovery words<small>24 words, written down and checked ${esc(ra.wordsAt)}. They bring back your personal key if you lose every device.</small></span><button class="btn sm" data-act5="words">Show again</button></div>
      <div class="row"><span class="grow">Approve new devices on</span>${seg('raapprove', [['this', 'This phone'], ['any', 'Any linked device']], ra.approve)}</div>
      ${sw('ra.strict', ra.strict, 'Strict mode', ra.strict ? 'On: nothing runs, not even sync, unless you unlocked FluidLibrary recently. Waiting work goes in a queue.' : 'Off: sync and backups keep running in the background while the app is locked. They only move encrypted data and can\'t read your library.')}
      ${selRow('Stay unlocked after leaving the app', 'x.ralock', ['Right away', '1 minute', '5 minutes', '15 minutes'])}
      <div class="row"><span class="grow">Test restore<small>${ra.restoreDays > 90 ? '<span class="errc">No restore tested in over 90 days</span>' : `Last tested ${ra.restoreDays} days ago · you'll get a reminder after 90 days`}</small></span><button class="btn sm" data-act5="testrestore">Test restore</button></div>
      <div class="row"><span class="grow">Lost a device?<small>Removes it, cuts off its keys and gate access, and changes the keys it could reach, in one step</small></span><button class="btn sm" data-act5="lost" style="color:var(--danger)">Lost device</button></div>
      <p class="xs muted" style="margin:10px 0 0">${ico('info', 12)} Lost recovery words and every device means lost data. Nobody can reset this, not even the server.</p>`) +
    group('What each way in can see', `<p class="sm muted" style="margin:6px 0">Everything goes through FluidLibrary's own end-to-end encrypted channel, so a provider can never read, change or pretend to be your server. It can still see that you connected, when, from where and how much.</p>${Object.values(RA).filter(m => m.steps.length).map(m => `<div class="row"><span class="grow">${esc(m.n)}<small>${esc(m.sees)}</small></span></div>`).join('')}`);
};

/* ---------- the guide (wizard) ---------- */
function raGuide(k, at, ro) {
  ro = ro || !isServerUI();
  const ov = sheet('Reach FluidLibrary from anywhere', '<div id="raw"></div>', {center: true});
  ov.querySelector('.sheet').classList.add('wiz');
  let m = k, i = at || 0; const res = {};
  const draw = () => {
    const box = $('#raw', ov);
    if (!m) {
      box.innerHTML = `<p class="sm" style="margin:6px 0 12px">Pick how your devices reach this server when you're away. You can add another way later, and several can be on at once.</p>
        <div class="ratable"><div class="rth"><span></span><span>Setup</span><span>Cost</span><span>Open ports</span><span>What a third party can see</span></div>
        ${Object.entries(RA).map(([key, x]) => `<button class="rtr ${S.prefs.ra.m[key] && S.prefs.ra.m[key].done ? 'done' : ''}" data-rapick="${key}"><span class="rtn">${ico(x.ic, 20)}<span><b>${esc(x.n)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}${key === 'cloudflare' ? '<small class="acc">Easiest</small>' : key === 'pangolin' ? '<small class="acc">Most private</small>' : ''}</span></span><span data-l="Setup">${esc(x.effort)}</span><span data-l="Cost">${esc(x.cost)}</span><span data-l="Open ports">${esc(x.ports)}</span><span data-l="Can see">${esc(x.sees)}</span></button>`).join('')}</div>`;
      return;
    }
    const x = RA[m], n = x.steps.length;
    if (!n) { box.innerHTML = `<div class="radone">${ico('home', 40)}<h3>Home only</h3><p class="sm muted">Nothing to set up. Away from home, your devices keep your books and notes offline, and sync the moment they're back on your Wi-Fi. Sharing links and the web app won't work away from home.</p><button class="btn" data-rapick="">Pick another way</button></div>`; return; }
    if (i >= n) {
      S.prefs.ra.m[m] = {step: n, done: true}; save('prefs');
      box.innerHTML = `<div class="radone"><span style="color:var(--ok)">${ico('check', 44)}</span><h3>Away from home: ${esc(x.n)} ✓</h3><p class="sm muted">Your linked devices pick this up on their own. Devices you link from now on get it in their QR code.</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn pri" data-act5="linkqr">Link a device now</button><button class="btn" data-rapick="">Add another way in</button><button class="btn ghost" data-sclose2>Done</button></div></div>`;
      return;
    }
    const s = x.steps[i], r = res[i];
    if (!ro) { S.prefs.ra.m[m] = Object.assign({}, S.prefs.ra.m[m], {step: Math.max(i, (S.prefs.ra.m[m] || {}).step || 0)}); save('prefs'); }
    box.innerHTML = `<div class="raprog"><button class="btn sm ghost" data-rapick="">${ico('chevl', 16)}Ways in</button><span class="grow"><b>${esc(x.n)}</b> · step ${i + 1} of ${n}${s.opt ? ' · optional' : ''}</span>${ro ? '<span class="pill">Read only</span>' : ''}</div>
      <div class="rabar"><i style="width:${(i + (r && r.ok ? 1 : 0)) / n * 100}%"></i></div>
      <div class="rastep"><div class="rtext"><h3>${i + 1}. ${esc(s.t)}</h3><p>${esc(s.d)}</p>
        ${(s.copy || []).map(([l, v]) => `<div class="racopy"><span>${esc(l)}</span><code>${esc(v)}</code><button class="btn sm ghost" data-racopy="${esc(v)}">${ico('copy', 14)}Copy</button></div>`).join('')}
        ${s.snippet ? raSnippet() : ''}
        ${s.input ? `<label class="fld"><span>${esc(s.input[0])}</span><input type="password" placeholder="${esc(s.input[1])}" ${ro ? 'disabled' : ''} autocomplete="off"></label><p class="xs muted" style="margin:4px 0 0">Stored sealed on the server. It's never shown again or written to logs.</p>` : ''}
        ${s.note ? `<p class="xs muted">${ico('info', 12)} ${esc(s.note)}</p>` : ''}${x.extra && i === 0 ? `<p class="xs muted">${esc(x.extra)} <a href="#" data-act5="frp">Show the config</a></p>` : ''}
        <div class="raacts">${x.dash ? `<button class="btn sm" data-act5="dash" data-n="${esc(x.dash)}">${ico('link', 16)}${esc(x.dash)}</button>` : ''}${ro ? '' : `<button class="btn sm pri" data-racheck>${ico('refresh', 16)}Check this step</button>`}</div>
        <div class="racheck">${r ? r.busy ? `<span class="spin"></span>Checking: ${esc(s.ck)}…` : r.ok ? `<span class="okc">${ico('check', 16)} ${esc(s.ok)}</span>` : `<span class="errc">${ico('x', 16)} ${esc(s.bad)}</span>` : `<span class="muted xs">Check: ${esc(s.ck)}</span>`}</div></div>
        <div class="rill">${raIllo(s)}</div></div>
      <div class="ranav"><button class="btn ghost" data-rago="-1" ${i ? '' : 'disabled'}>Back</button><span class="grow"></span>${s.opt ? '<button class="btn ghost" data-rago="1">Skip</button>' : ''}<button class="btn ${r && r.ok || ro ? 'pri' : ''}" data-rago="1">${i === n - 1 ? 'Finish' : 'Next'}</button></div>`;
  };
  ov.addEventListener('click', e => {
    const t = e.target.closest('[data-rapick],[data-rago],[data-racheck],[data-racopy],[data-sclose2],[data-snip]'); if (!t) return;
    if (t.dataset.rapick !== undefined) { m = t.dataset.rapick || null; i = m && S.prefs.ra.m[m] && !S.prefs.ra.m[m].done ? S.prefs.ra.m[m].step || 0 : 0; Object.keys(res).forEach(x => delete res[x]); return draw(); }
    if (t.dataset.rago) { i = Math.max(0, i + +t.dataset.rago); return draw(); }
    if (t.dataset.racopy !== undefined) { try { navigator.clipboard.writeText(t.dataset.racopy); } catch (_) {} return toast('Copied'); }
    if (t.dataset.snip) { S.raSnip = t.dataset.snip; return draw(); }
    if (t.dataset.sclose2 !== undefined) { closeOv(ov); return render(true); }
    if (t.dataset.racheck !== undefined) { const at = i; res[at] = {busy: true}; draw(); setTimeout(() => { res[at] = {ok: !(S.demo === 'error' && at === 1) && !(S.demo === 'offline' && at === 0)}; if (at === i) draw(); }, 900); }
  });
  ov._onClose = () => { if (S.view === 'prefs') render(true); };
  draw();
}
function raSnippet() {
  const k = S.raSnip || 'caddy';
  const code = {caddy: `${RA_HOST} {\n  tls {\n    protocols tls1.3\n  }\n  reverse_proxy ${RA_SVC.replace('http://', '')}\n}`,
    nginx: `server {\n  listen 443 ssl;\n  server_name ${RA_HOST};\n  ssl_protocols TLSv1.3;\n  # certificates from certbot\n  location / {\n    proxy_pass ${RA_SVC};\n    proxy_set_header X-Forwarded-For $remote_addr;\n  }\n}`,
    traefik: `http:\n  routers:\n    fluidlibrary:\n      rule: "Host(\`${RA_HOST}\`)"\n      service: fluidlibrary\n      tls:\n        certResolver: le\n        options: tls13\n  services:\n    fluidlibrary:\n      loadBalancer:\n        servers:\n          - url: "${RA_SVC}"`}[k];
  return `<div class="views" style="padding:6px 0">${['caddy', 'nginx', 'traefik'].map(x => `<button class="chip ${k === x ? 'on' : ''}" data-snip="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div><pre class="rapre">${esc(code)}</pre>
    <div class="racopy"><span>On the server, in .env</span><code>TRUSTED_PROXIES=172.20.0.0/16</code><button class="btn sm ghost" data-racopy="TRUSTED_PROXIES=172.20.0.0/16">${ico('copy', 14)}Copy</button></div><button class="btn sm ghost" data-racopy="${esc(code)}">${ico('copy', 14)}Copy the config</button>`;
}
// An original, unbranded sketch of where to click: a generic dashboard with the path highlighted.
function raIllo(s) {
  const p = s.path || ['Settings'], last = p[p.length - 1];
  return `<svg viewBox="0 0 260 180" role="img" aria-label="Where to click: ${esc(p.join(' then '))}">
    <rect x="1" y="1" width="258" height="178" rx="10" fill="var(--bg)" stroke="var(--line)"/><rect x="1" y="1" width="258" height="20" rx="10" fill="var(--bg2)"/><circle cx="12" cy="11" r="3" fill="var(--line)"/><circle cx="22" cy="11" r="3" fill="var(--line)"/><circle cx="32" cy="11" r="3" fill="var(--line)"/>
    <rect x="1" y="21" width="72" height="158" fill="var(--bg2)"/>
    ${[0, 1, 2, 3, 4, 5].map(j => { const lbl = p[j < p.length - 1 ? j : -1]; const hl = j === Math.min(p.length - 2, 5); return j < p.length - 1 ? `<rect x="7" y="${32 + j * 22}" width="60" height="16" rx="5" fill="${hl ? 'var(--accs)' : 'transparent'}" ${hl ? 'stroke="var(--acc)"' : ''}/><text x="12" y="${43 + j * 22}" font-size="8.5" fill="${hl ? 'var(--acc)' : 'var(--ink2)'}" font-weight="${hl ? 700 : 500}">${esc(lbl.length > 14 ? lbl.slice(0, 13) + "…" : lbl)}</text>` : `<rect x="12" y="${37 + j * 22}" width="${30 + (j * 7) % 20}" height="6" rx="3" fill="var(--line)"/>`; }).join('')}
    <text x="86" y="40" font-size="11" font-weight="700" fill="var(--ink)">${esc(last.slice(0, 22))}</text>
    <rect x="86" y="50" width="150" height="7" rx="3.5" fill="var(--line)"/><rect x="86" y="62" width="110" height="7" rx="3.5" fill="var(--line)"/>
    <rect x="86" y="82" width="160" height="40" rx="7" fill="var(--bg2)" stroke="var(--line)"/><rect x="96" y="93" width="90" height="6" rx="3" fill="var(--line)"/><rect x="96" y="105" width="120" height="6" rx="3" fill="var(--line)"/>
    <rect x="86" y="136" width="${Math.min(150, 20 + (s.btn || 'Save').length * 6)}" height="24" rx="12" fill="var(--acc)"/><text x="96" y="152" font-size="9.5" font-weight="700" fill="var(--acc-ink)">${esc((s.btn || 'Save').slice(0, 24))}</text>
    <circle cx="${86 + Math.min(150, 20 + (s.btn || 'Save').length * 6) - 6}" cy="156" r="9" fill="none" stroke="var(--acc)" stroke-width="2" opacity=".5"/></svg><p class="xs muted" style="text-align:center;margin:4px 0 0">${esc(p.join(' › '))}</p>`;
}

/* ---------- test connection ---------- */
function testConn() {
  const err = S.demo === 'error', off = S.demo === 'offline', cf = raOn().includes('cloudflare');
  const rows = [
    ['Home network', off ? [false, 'Not found: you\'re away from home', null] : [true, `Found at ${RA_LAN}`]],
    [cf ? `${RA_API} (Cloudflare)` : 'Away-from-home address', !cf ? [false, 'Not set up yet', ['', 0]] : off ? [false, 'Cloudflare is offline, check the server', ['cloudflare', 0]] : [true, 'Reachable']],
    ['Secure connection', [true, 'TLS 1.3 · certificate pinned']],
    ['Server identity', [true, 'Matches your server']],
    ['Gate', err ? [false, 'Cloudflare is asking for a login; check its rule for apps', ['cloudflare', 3]] : cf ? [true, 'Certificate gate passed'] : [true, 'Not used']],
    ['This device\'s key', [true, 'Accepted · hardware-backed']],
    ['Encrypted channel', [true, 'Post-quantum hybrid ✓ (X25519 + ML-KEM-1024)']],
    ['Sync', err ? [false, 'Waiting for the gate', ['cloudflare', 3]] : [true, 'Working']],
    ['Path in use', [true, off ? (cf ? 'Cloudflare' : 'None') : 'Home']]];
  const ov = sheet('Test connection', `<div id="tcrows">${rows.map(([l], j) => `<div class="tcrow" data-j="${j}"><span class="tci"><span class="spin"></span></span><span class="grow"><b>${esc(l)}</b><small>Checking…</small></span></div>`).join('')}</div>`, {center: true, foot: '<button class="btn" data-tcagain>Check again</button>'});
  rows.forEach(([l, [ok, msg, fix]], j) => setTimeout(() => { const r = $(`.tcrow[data-j="${j}"]`, ov); if (!r) return;
    r.innerHTML = `<span class="tci ${ok ? 'okc' : 'errc'}">${ico(ok ? 'check' : 'x', 18)}</span><span class="grow"><b>${esc(l)}</b><small>${esc(msg)}</small></span>${fix ? `<button class="btn sm pri" data-tcfix="${fix[0]}:${fix[1]}">Fix this</button>` : ''}`; }, 220 + j * 170));
  ov.addEventListener('click', e => { const f = e.target.closest('[data-tcfix]'); if (f) { const [k, st] = f.dataset.tcfix.split(':'); closeOv(ov); return raGuide(k || null, +st); } if (e.target.closest('[data-tcagain]')) { closeOv(ov); testConn(); } });
}

/* ---------- troubleshooting ---------- */
const TROUBLE = [
  ['Works at home but not away', 'Check that a way in is set up and that the server is running. Test connection shows which step fails.', 'testconn'],
  ['Keeps asking to log in', 'A gate in front is asking apps for a login. Check its rule for apps: device certificates or per-device credentials must be let through.', 'gate'],
  ['Uploads stop at 100 MB', 'Some providers cut off big requests. FluidLibrary uploads in pieces under 100 MB and resumes; update the app on that device if it still stops.', 'testconn'],
  ['Certificate changed', 'The server shows a different certificate than when you linked. If you didn\'t change it, don\'t continue. Link this device again at home.', 'linkqr'],
  ['"This isn\'t your server"', 'Something answered with a different identity key. Don\'t continue: it may not be your server. Link again at home.', 'linkqr'],
  ['Access denied by the gate', 'The gate doesn\'t know this device. Remove and link it again, so it gets a new certificate or token.', 'gate'],
  ['Streaming stutters away from home', 'Read-aloud audio and big files are throttled by some providers. Try another way in, or download the book first.', 'testconn'],
  ['Lost a device', 'Use Lost device: it removes the device and changes every key it could reach, in one step.', 'lost'],
  ['Lost the recovery words', 'If any linked device still works, show new words from it now. If every device and the words are lost, the data can\'t be recovered.', 'words'],
  ['Switching to a different provider', 'Set up the new way in, then turn the old one off. Your devices keep working; only the address changes, and the identity key stays the same.', 'pick']];
function troubleSheet() {
  const ov = sheet('Troubleshooting', TROUBLE.map(([q, a, act], j) => `<details class="trb"><summary><b>${esc(q)}</b></summary><p class="sm muted">${esc(a)}</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm pri" data-trb="${act}">${{testconn: 'Test connection', gate: 'Open the gate step', linkqr: 'Link again', lost: 'Lost device', words: 'Show recovery words', pick: 'Add a way in'}[act]}</button><button class="btn sm ghost" data-trb="testconn">Check again</button></div></details>`).join(''));
  ov.addEventListener('click', e => { const t = e.target.closest('[data-trb]'); if (!t) return; const a = t.dataset.trb; closeOv(ov);
    if (a === 'testconn') testConn(); else if (a === 'gate') raGuide('cloudflare', 3); else if (a === 'linkqr') linkFlow(); else if (a === 'lost') lostDevice(); else if (a === 'words') presence('Show your recovery words', () => wordsSheet(false)); else raGuide(null); });
}

/* ---------- recovery words ---------- */
// Placeholder words only: never a real wallet or account phrase.
const WORDS = ['maple', 'harbor', 'lantern', 'velvet', 'orbit', 'pebble', 'quill', 'meadow', 'cinder', 'atlas', 'willow', 'saffron', 'tundra', 'echo', 'garnet', 'ripple', 'sparrow', 'canyon', 'ember', 'juniper', 'mosaic', 'nectar', 'opal', 'thistle'];
function wordsSheet(first, done) {
  const ov = sheet(first ? 'Your recovery words' : 'Recovery words', `<p class="sm">${first ? 'Write these 24 words on paper, in order, and keep them somewhere safe. They are the only way back into your library if you lose every device.' : 'These are the same 24 words you wrote down.'}</p>
    <div class="words">${WORDS.map((w, j) => `<span><i>${j + 1}</i>${w}</span>`).join('')}</div>
    <p class="xs muted">${ico('info', 12)} Lost recovery words and every device means lost data. Nobody can reset this. Don't take a screenshot or store them in a notes app.</p>`, {center: true, foot: first ? '<button class="btn pri" data-wcheck>I wrote them down</button>' : '<button class="btn" data-wdone>Done</button>'});
  ov.addEventListener('click', e => {
    if (e.target.closest('[data-wdone]')) closeOv(ov);
    if (e.target.closest('[data-wcheck]')) {
      const ask = [3, 11, 20]; let k = 0;
      const q = () => { const j = ask[k], opts = [WORDS[j], WORDS[(j + 5) % 24], WORDS[(j + 13) % 24]].sort();
        $('.body', ov).innerHTML = `<p class="sm">Check that you wrote them down: which is word <b>${j + 1}</b>?</p><div style="display:flex;gap:8px;flex-wrap:wrap">${opts.map(o => `<button class="btn" data-wpick="${o}">${o}</button>`).join('')}</div><p class="xs muted" style="margin-top:12px">Question ${k + 1} of ${ask.length}</p>`;
        $('.foot', ov).innerHTML = '<button class="btn ghost" data-wback>Show the words again</button>'; };
      q();
      ov.addEventListener('click', ev => { const p = ev.target.closest('[data-wpick]'); if (ev.target.closest('[data-wback]')) { closeOv(ov); return wordsSheet(true, done); } if (!p) return;
        if (p.dataset.wpick !== WORDS[ask[k]]) { p.classList.add('wrong'); return toast('Not that one. Look at your paper again.'); }
        if (++k < ask.length) return q();
        S.prefs.ra.wordsAt = 'today'; save('prefs'); closeOv(ov); toast('Checked. Keep the paper somewhere safe.'); done && done(); });
    }
  });
}

/* ---------- devices ---------- */
if (!S.devs) S.devs = [
  {id: 'd1', n: 'Pixel 8', ic: 'phone', type: 'Android phone', path: 'Home', hw: 'Hardware-backed · StrongBox', by: 'Set up first', seen: 'Now', gate: 'Certificate gate', me: true},
  {id: 'd2', n: 'Living-room PC', ic: 'key', type: 'Windows · desktop app', path: 'Home', hw: 'Hardware-backed · TPM', by: 'Approved on Pixel 8', seen: '2 min ago', gate: 'Certificate gate'},
  {id: 'd3', n: 'Firefox on the work laptop', ic: 'globe', type: 'Web app · passkey', path: 'Cloudflare', hw: 'Passkey-sealed key', by: 'Approved on Pixel 8', seen: 'Yesterday', gate: 'Access · passkey'},
  {id: 'd4', n: 'Old Kobo tablet', ic: 'book', type: 'Android tablet · linked the old way', path: 'Home', hw: 'Re-link for hardware security', by: 'Linked Dec 9', seen: '3 days ago', gate: 'Token gate', old: true},
  {id: 'srv', n: 'library.example.net', ic: 'shield', type: 'FluidLibrary server', path: 'Home', hw: 'Identity key ML-DSA-87 + Ed25519', by: '', seen: 'Connected', gate: '', server: true}];
const devRow = d => `<div class="devrow" data-dev="${d.id}"><span class="ic">${ico(d.ic)}</span><span style="flex:1;min-width:0"><b>${esc(d.n)}</b>${d.me ? ' <span class="pill acc">This device</span>' : ''}<br><span class="muted sm">${esc(d.type)} · ${esc(d.seen)}${d.server ? '' : ` · via ${esc(d.path)}`}</span><br><span class="xs ${d.old ? 'warnc' : 'okc'}">${d.old ? '' : ico('lock', 11) + ' '}${esc(d.hw)}</span>${d.gate ? `<span class="xs muted"> · ${esc(d.gate)}</span>` : ''}${d.by ? `<span class="xs muted"> · ${esc(d.by)}</span>` : ''}</span>
  ${d.server ? `<button class="btn sm ghost" data-act5="testconn">Test</button>` : d.old ? `<button class="btn sm" data-act5="relink" data-id="${d.id}">Re-link</button>` : ''}${d.server ? '' : `<button class="ib" data-devmenu="${d.id}" aria-label="More for ${esc(d.n)}">${ico('more')}</button>`}</div>`;
SETS.devices = () => group('Away from home', raCard()) +
  group('Your devices', S.devs.map(devRow).join('') + (S.devs.length > 2 ? `<div class="row" style="border:0"><button class="btn sm ghost" data-act5="removeall" style="color:var(--danger)">Remove all other devices</button></div>` : '')) +
  group('Link a device', `<div class="cards" style="padding:10px 0"><button class="card" data-act5="linkqr" style="text-align:left">${ico('grid', 24)}<h3 style="margin-top:8px">Show a QR code</h3><span class="muted sm">Scan it with the other device</span></button><button class="card" data-act="linknear" style="text-align:left">${ico('globe', 24)}<h3 style="margin-top:8px">Find nearby</h3><span class="muted sm">On the same Wi-Fi, with a match code</span></button><button class="card" data-act="linktype" style="text-align:left">${ico('key', 24)}<h3 style="margin-top:8px">Type it in</h3><span class="muted sm">Address and pairing code</span></button></div>`);
function lostDevice(id) {
  const others = S.devs.filter(d => !d.me && !d.server), d = id ? S.devs.find(x => x.id === id) : null;
  if (!d) { const ov = sheet('Which device is lost?', others.map(x => `<button class="devrow" data-lost="${x.id}" style="width:100%;text-align:left"><span class="ic">${ico(x.ic)}</span><span style="flex:1"><b>${esc(x.n)}</b><br><span class="muted sm">${esc(x.type)} · ${esc(x.seen)}</span></span></button>`).join(''), {center: true}); ov.addEventListener('click', e => { const t = e.target.closest('[data-lost]'); if (t) { closeOv(ov); lostDevice(t.dataset.lost); } }); return; }
  presence(`Mark ${d.n} as lost`, () => { S.devs = S.devs.filter(x => x !== d); render(true); toast(`${d.n} is cut off: its keys, sessions and gate access are revoked, and the keys it could reach were changed. Your other devices were told.`); });
}
function devMenu(anchor, id) {
  const d = S.devs.find(x => x.id === id);
  menu(anchor, mItems([['rename', 'Rename', 'edit'], ['lost', 'Lost device', 'lock'], ['remove', 'Remove', 'trash']]), v => {
    if (v === 'rename') { const n = prompt('Name', d.n); if (n) { d.n = n; render(true); } }
    if (v === 'lost') lostDevice(id);
    if (v === 'remove') presence(`Remove ${d.n}`, () => { S.devs = S.devs.filter(x => x !== d); render(true); toast(`${d.n} removed. Its keys stop working now.`); });
  });
}

/* ---------- linking a device ---------- */
function linkFlow() {
  const remote = raOn().filter(k => k !== 'home');
  const ov = sheet('Link a device', '<div id="lkb"></div>', {center: true});
  let secs = 600, tm = null;
  const box = () => $('#lkb', ov);
  const qr = () => { box().innerHTML = `${remote.length ? '' : `<div class="lockcard" style="margin-bottom:10px">${ico('info', 20)}<span class="grow"><b>This device will only connect at home</b><small>The server has no away-from-home address yet.</small></span><button class="btn sm" data-lk="setup">Set up remote access</button></div>`}
      <div class="lkgrid"><button class="qrhide" data-lk="reveal" aria-label="Show the QR code">${qrSvg(77)}<span>${ico('eye', 22)}<b>Tap to show the code</b><small>Hidden so nobody nearby can scan it</small></span></button>
      <div><p class="sm" style="margin-top:0">On the other device: FluidLibrary › Settings › Linked devices › <b>Scan QR code</b>.</p><p class="xs muted">Works once and expires in <b id="lkt">10:00</b>.</p>
        <p class="xs muted" style="margin-bottom:4px">The code carries:</p><ul class="xs muted lkul"><li>Every address: home${remote.map(k => ', ' + esc(RA[k].n)).join('')}</li><li>This server's certificate fingerprint and identity key fingerprint</li><li>A one-time pairing code</li>${remote.includes('cloudflare') ? '<li>What the device needs for the Cloudflare gate</li>' : ''}</ul></div></div>
      <div class="row" style="border:0"><button class="btn sm ghost" data-lk="scan">Mockup: the other device scans it</button></div>`;
    tm = setInterval(() => { secs--; const t = $('#lkt', ov); if (!t) return clearInterval(tm); t.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; }, 1000); };
  ov._onClose = () => clearInterval(tm);
  ov.addEventListener('click', e => { const t = e.target.closest('[data-lk]'); if (!t) return; const a = t.dataset.lk;
    if (a === 'reveal') t.classList.add('shown');
    if (a === 'setup') { closeOv(ov); raGuide(null); }
    if (a === 'scan') { clearInterval(tm); box().innerHTML = `<div class="radone"><span class="spin" style="width:34px;height:34px"></span><h3>Creating this device's security keys…</h3><p class="sm muted">On the new device, inside its security chip. The private keys never leave it.</p></div>`;
      setTimeout(() => { box().innerHTML = `<div class="radone"><p class="sm muted" style="margin:0">Both screens show the same code</p><div class="mcode">418 207</div><p class="sm">Does <b>Pixel Tablet</b> show <b>418 207</b>?</p><div style="display:flex;gap:8px;justify-content:center"><button class="btn pri" data-lk="match">Yes, approve it</button><button class="btn ghost" data-lk="nomatch">No</button></div></div>`; }, 1300); }
    if (a === 'nomatch') { closeOv(ov); toast('Stopped. Nothing was linked.'); }
    if (a === 'match') presence('Approve Pixel Tablet', () => { S.devs.splice(S.devs.length - 1, 0, {id: 'd' + uid(), n: 'Pixel Tablet', ic: 'phone', type: 'Android tablet', path: 'Home', hw: 'Hardware-backed · StrongBox', by: 'Approved on Pixel 8', seen: 'Now', gate: remote.includes('cloudflare') ? 'Certificate gate' : ''}); box().innerHTML = `<div class="radone"><span style="color:var(--ok)">${ico('check', 44)}</span><h3>Pixel Tablet is linked</h3><p class="sm muted">Signed by your personal key · hardware-backed${remote.length ? ' · works at home and away' : ' · works at home'}</p><button class="btn pri" data-lk="close">Done</button></div>`; });
    if (a === 'close') { closeOv(ov); render(true); }
  });
  qr();
}

/* ---------- first run ---------- */
function firstRun() {
  const ov = sheet('Welcome to FluidLibrary', `<div class="radone"><span class="spin" style="width:34px;height:34px"></span><h3>Setting up FluidLibrary…</h3><p class="sm">${ico('check', 14)} Made your library folder at <b>${esc(LF_DEF[S.plat])}</b><br><span class="spin" style="width:12px;height:12px;display:inline-block;vertical-align:-1px"></span> Creating your personal key</p><p class="sm muted">The key is your identity in FluidLibrary. It signs every device you link, and it's sealed by this device's security chip.</p></div>`, {center: true});
  setTimeout(() => { closeOv(ov); wordsSheet(true, () => {
    const o2 = sheet('Want to use FluidLibrary away from home?', `<div class="radone">${ico('globe', 40)}<p class="sm">Read on your phone at a café, or open the web app at work, without a VPN. It takes about 15 minutes, and you can do it any time in Settings › Linked devices.</p><div style="display:flex;gap:8px;justify-content:center"><button class="btn pri" data-fr="now">Set up now</button><button class="btn ghost" data-fr="later">Later</button></div></div>`, {center: true});
    o2.addEventListener('click', e => { const t = e.target.closest('[data-fr]'); if (!t) return; closeOv(o2); if (t.dataset.fr === 'now') raGuide(null, 0, false); else toast('You can set it up any time in Settings › Linked devices'); }); }); }, 1400);
}

/* ---------- wiring ---------- */
XSUBP.synclist = ['synclist', 'Sync targets', 'cloud', 'sync', 'Sync', 'All targets', syFilter];
XSUBP.remote = ['remote', 'Reach from anywhere', 'globe', 'devices', 'Linked devices', 'Reach from anywhere', null];
document.addEventListener('click', e => {
  // the older link and test actions now open the new flows
  const old = e.target.closest('[data-act="linkqr"],[data-act="testconn"]');
  if (old) { e.stopImmediatePropagation(); e.preventDefault(); return old.dataset.act === 'linkqr' ? linkFlow() : testConn(); }
  const t = e.target.closest('[data-act5],[data-syf],[data-ra-open],[data-ra-pick],[data-devmenu],[data-dev]'); if (!t) return;
  const d = t.dataset;
  if (d.syf) { S.syF = d.syf; $$('[data-syf]').forEach(c => c.classList.toggle('on', c === t)); return syFilter(); }
  if (d.raOpen) { const st = S.prefs.ra.m[d.raOpen]; return raGuide(d.raOpen, st && !st.done ? st.step || 0 : 0); }
  if (d.raPick) return raGuide(null, 0, d.raPick === 'ro');
  if (d.devmenu) return devMenu(t, d.devmenu);
  if (d.dev && !e.target.closest('button')) return;
  const a = d.act5; if (!a) return;
  e.preventDefault();
  if (a === 'syncinfo') return syncInfo(d.id);
  if (a === 'addsync') return addSyncSheet();
  if (a === 'syncall') return toast(`Syncing ${SYNC.filter(s => s.st === 'ok').length} targets…`);
  if (a === 'testconn') return testConn();
  if (a === 'trouble') return troubleSheet();
  if (a === 'linkqr') { closeOv(); return linkFlow(); }
  if (a === 'words') return presence('Show your recovery words', () => wordsSheet(false));
  if (a === 'testrestore') return presence('Test a restore', () => { toast('Restoring the latest backup into a sandbox…'); setTimeout(() => { S.prefs.ra.restoreDays = 0; save('prefs'); render(true); toast('Restore works: 18 books, 214 notes, all readable. Nothing was replaced.'); }, 1400); });
  if (a === 'lost') return lostDevice();
  if (a === 'removeall') return presence('Remove all other devices', () => { S.devs = S.devs.filter(x => x.me || x.server); render(true); toast('Every other device is cut off, and the keys they could reach were changed.'); });
  if (a === 'relink') return linkFlow();
  if (a === 'openserver') return toast(`Opens https://${RA_LAN}/settings/remote when you're home`);
  if (a === 'dash') return toast(`Opens ${d.n.replace('Open ', '')} in your browser`);
  if (a === 'frp') return sheet('frp and rathole', `<p class="sm">Run the server half on your VPS and paste the client half into FluidLibrary's .env.</p><pre class="rapre">[[proxies]]\nname = "fluidlibrary"\ntype = "tcp"\nlocalIP = "fluidlibrary"\nlocalPort = 7801\nremotePort = 7801</pre><pre class="rapre">[client.services.fluidlibrary]\nlocal_addr = "fluidlibrary:7801"</pre>`, {center: true});
}, true);
document.addEventListener('click', e => { const t = e.target.closest('[data-seg="raapprove"] button'); if (t) { S.prefs.ra.approve = t.dataset.v; save('prefs'); toast(t.dataset.v === 'this' ? 'Only this phone can approve new devices' : 'Any linked device can approve new devices'); } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.sw === 'ra.strict') { e.stopImmediatePropagation(); S.prefs.ra.strict = t.checked; save('prefs'); render(true); toast(t.checked ? 'Strict mode is on' : 'Strict mode is off'); } if (t.id === 'sykind') syFilter(); if (t.id === 'sysort') { S.sySort = t.value; render(true); } }, true);
document.addEventListener('input', e => { if (e.target.id === 'syq') syFilter(); });
$('#mkFirst') && ($('#mkFirst').onclick = () => firstRun());
