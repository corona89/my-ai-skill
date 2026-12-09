// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/cdp.mjs 에서 복사(직접 수정 금지)
// 헤드리스 Chrome/Edge/Chromium 제어 — 외부 의존성 0 (puppeteer 없이 CDP 를 직접 사용).
// 자체 최소 WebSocket 클라이언트(RFC 6455, 클라이언트 마스킹·조각 프레임·64비트 길이 지원)로 Node 18+ 에서 동작.
import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';

/** 브라우저 탐색: CHROME_PATH → OS 표준 경로 → PATH 의 이름 */
export function findChrome(env = process.env) {
  const cands = [];
  if (env.CHROME_PATH) cands.push(env.CHROME_PATH);
  if (process.platform === 'darwin') cands.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'));
  if (process.platform === 'win32') {
    for (const base of [env['PROGRAMFILES'], env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean))
      cands.push(path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), path.join(base, 'Chromium', 'Application', 'chrome.exe'));
  }
  for (const c of cands) if (c && fs.existsSync(c)) return c;
  if (process.platform !== 'win32') {
    for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable']) {
      try { const p = execFileSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); if (p) return p; } catch { /* 없음 */ }
    }
  }
  return null;
}

/* ---------- 최소 WebSocket 클라이언트 ---------- */
class WS extends EventEmitter {
  constructor(socket, head) {
    super(); this.socket = socket; this.chunks = head && head.length ? [head] : []; this.len = head ? head.length : 0; this.frag = null; this.closed = false;
    socket.on('data', d => { this.chunks.push(d); this.len += d.length; this.parse(); });
    socket.on('close', () => { this.closed = true; this.emit('close'); });
    socket.on('error', e => this.emit('error', e));
    socket.setNoDelay(true);
    if (this.len) this.parse();
  }
  parse() {
    for (;;) {
      if (this.len < 2) return;
      let buf = this.chunks.length === 1 ? this.chunks[0] : Buffer.concat(this.chunks, this.len);
      this.chunks = [buf];
      const b0 = buf[0], b1 = buf[1]; let off = 2, n = b1 & 0x7f;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); off = 4; }
      else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); off = 10; }
      const masked = b1 & 0x80; const maskOff = off; if (masked) off += 4;
      if (buf.length < off + n) return;                 // 아직 덜 받음
      let payload = buf.subarray(off, off + n);
      if (masked) { const k = buf.subarray(maskOff, maskOff + 4); payload = Buffer.from(payload); for (let i = 0; i < payload.length; i++) payload[i] ^= k[i & 3]; }
      const rest = buf.subarray(off + n); this.chunks = rest.length ? [rest] : []; this.len = rest.length;
      const fin = b0 & 0x80, op = b0 & 0x0f;
      if (op === 0x8) { this.close(); return; }
      if (op === 0x9) { this.sendFrame(0xA, payload); continue; }
      if (op === 0xA) continue;
      if (op === 0x1 || op === 0x2) this.frag = [payload]; else if (op === 0x0 && this.frag) this.frag.push(payload);
      if (fin && this.frag) { const msg = Buffer.concat(this.frag).toString('utf8'); this.frag = null; this.emit('message', msg); }
    }
  }
  sendFrame(op, data) {
    if (this.closed) return;
    const p = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    let hdr; if (p.length < 126) { hdr = Buffer.alloc(2); hdr[1] = 0x80 | p.length; }
    else if (p.length < 65536) { hdr = Buffer.alloc(4); hdr[1] = 0x80 | 126; hdr.writeUInt16BE(p.length, 2); }
    else { hdr = Buffer.alloc(10); hdr[1] = 0x80 | 127; hdr.writeBigUInt64BE(BigInt(p.length), 2); }
    hdr[0] = 0x80 | op;
    const mask = crypto.randomBytes(4); const body = Buffer.from(p); for (let i = 0; i < body.length; i++) body[i] ^= mask[i & 3];
    this.socket.write(Buffer.concat([hdr, mask, body]));
  }
  send(text) { this.sendFrame(0x1, text); }
  close() { if (this.closed) return; try { this.sendFrame(0x8, Buffer.alloc(0)); } catch { /* 무시 */ } this.closed = true; this.socket.end(); }
}
export function connectWS(url, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, timeout: timeoutMs,
      headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': crypto.randomBytes(16).toString('base64') } });
    req.on('upgrade', (res, socket, head) => resolve(new WS(socket, head)));
    req.on('response', r => reject(new Error(`WebSocket 업그레이드 실패: HTTP ${r.statusCode}`)));
    req.on('timeout', () => { req.destroy(new Error('WebSocket 연결 시간 초과')); });
    req.on('error', reject); req.end();
  });
}

/* ---------- CDP 세션 ---------- */
class CDP extends EventEmitter {
  constructor(ws) {
    super(); this.ws = ws; this.id = 0; this.pending = new Map();
    ws.on('message', m => { const msg = JSON.parse(m);
      if (msg.id && this.pending.has(msg.id)) { const { res, rej, method } = this.pending.get(msg.id); this.pending.delete(msg.id); msg.error ? rej(new Error(`${method}: ${msg.error.message}`)) : res(msg.result); }
      else if (msg.method) this.emit('event', msg); });
    const fail = () => { for (const { rej } of this.pending.values()) rej(new Error('CDP 연결 종료')); this.pending.clear(); };
    ws.on('close', fail); ws.on('error', fail);   // 브라우저 종료 시 ECONNRESET 은 정상
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id; const msg = { id, method, params }; if (sessionId) msg.sessionId = sessionId;
    return new Promise((res, rej) => { this.pending.set(id, { res, rej, method }); this.ws.send(JSON.stringify(msg)); });
  }
}

export class Page {
  constructor(cdp, sessionId, targetId) { this.cdp = cdp; this.sessionId = sessionId; this.targetId = targetId; this.handlers = [];
    this._on = msg => { if (msg.sessionId === this.sessionId) for (const h of this.handlers) h(msg.method, msg.params); }; cdp.on('event', this._on); }
  send(method, params) { return this.cdp.send(method, params, this.sessionId); }
  on(fn) { this.handlers.push(fn); }
  waitFor(method, timeoutMs = 30000, pred = () => true) {
    return new Promise((res, rej) => { const t = setTimeout(() => { this.handlers = this.handlers.filter(h => h !== h1); rej(new Error(`${method} 대기 시간 초과`)); }, timeoutMs);
      const h1 = (m, p) => { if (m === method && pred(p)) { clearTimeout(t); this.handlers = this.handlers.filter(h => h !== h1); res(p); } }; this.handlers.push(h1); });
  }
  async goto(url, timeoutMs = 60000) { const load = this.waitFor('Page.loadEventFired', timeoutMs); await this.send('Page.navigate', { url }); await load; }
  async eval(expression, timeoutMs = 30000) {
    let timer;
    const r = await Promise.race([this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }),
      new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('evaluate 시간 초과')), timeoutMs); })]).finally(() => clearTimeout(timer));
    if (r.exceptionDetails) throw new Error('페이지 스크립트 오류: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
  async viewport(width = 1920, height = 1080) { await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); }
  async key(key) {
    const codes = { ArrowRight: 39, ArrowLeft: 37, Home: 36, End: 35, ' ': 32 };
    for (const type of ['keyDown', 'keyUp']) await this.send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: codes[key] || 0 });
  }
  async screenshot(clip) { const r = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip: { scale: 1, ...clip } } : {}) }); return Buffer.from(r.data, 'base64'); }
  async close() { this.cdp.off('event', this._on); try { await this.cdp.send('Target.closeTarget', { targetId: this.targetId }); } catch { /* 무시 */ } }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** 브라우저 실행 → { newPage, close, path, sandbox } */
export async function launch({ chromePath = findChrome(), timeoutMs = 20000 } = {}) {
  if (!chromePath) { const e = new Error('Chrome/Edge/Chromium 을 찾지 못했습니다(CHROME_PATH 로 지정 가능)'); e.code = 2; throw e; }
  const attempt = async noSandbox => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ppt-html-chrome-'));
    const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu',
      '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-extensions', '--disable-background-networking',
      '--disable-component-update', '--disable-sync', '--allow-file-access-from-files', ...(noSandbox ? ['--no-sandbox'] : []), 'about:blank'];
    const proc = spawn(chromePath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = ''; proc.stderr.on('data', d => { stderr += d; if (stderr.length > 20000) stderr = stderr.slice(-10000); });
    let exited = false; proc.on('exit', () => { exited = true; });
    const portFile = path.join(dir, 'DevToolsActivePort'); const t0 = Date.now();
    while (!fs.existsSync(portFile) || fs.readFileSync(portFile, 'utf8').split('\n').length < 2) {
      if (exited || Date.now() - t0 > timeoutMs) { try { proc.kill('SIGKILL'); } catch { /* 무시 */ } fs.rmSync(dir, { recursive: true, force: true }); return { error: stderr.trim().split('\n').slice(-3).join(' | ') || 'Chrome 시작 실패' }; }
      await sleep(100);
    }
    const [port, wsPath] = fs.readFileSync(portFile, 'utf8').trim().split('\n');
    const ws = await connectWS(`ws://127.0.0.1:${port}${wsPath}`);
    return { proc, dir, ws };
  };
  let r = await attempt(false), sandbox = true;
  if (r.error && process.platform === 'linux') { r = await attempt(true); sandbox = false; }   // 컨테이너 등에서 샌드박스 불가 시
  if (r.error) { const e = new Error('Chrome 실행 실패: ' + r.error); e.code = 2; throw e; }
  const cdp = new CDP(r.ws);
  const version = await cdp.send('Browser.getVersion');
  return {
    path: chromePath, sandbox, version: version.product,
    async newPage() {
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      const p = new Page(cdp, sessionId, targetId);
      await Promise.all([p.send('Page.enable'), p.send('Runtime.enable'), p.send('Log.enable'), p.send('Network.enable')]);
      await p.viewport();
      return p;
    },
    async close() {
      try { let t; await Promise.race([cdp.send('Browser.close'), new Promise(r2 => { t = setTimeout(r2, 3000); })]).finally(() => clearTimeout(t)); } catch { /* 무시 */ }
      r.ws.close(); try { r.proc.kill('SIGKILL'); } catch { /* 무시 */ }
      await sleep(200); fs.rmSync(r.dir, { recursive: true, force: true, maxRetries: 3 });
    },
  };
}
