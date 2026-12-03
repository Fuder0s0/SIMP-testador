const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');

const ROOT = __dirname, DATA = path.join(ROOT, 'dados');
const URLS = { trn: 'https://simp.trn.mppe.mp.br/', hml: 'https://simp.hml.mppe.mp.br/' };
const state = { browser: null, context: null, page: null, session: null };
fs.mkdirSync(DATA, { recursive: true });
const safe = value => String(value || '').replace(/[\r\n]+/g, ' ').slice(0, 1200);
// Query strings and fragments may contain credentials or process identifiers.
function cleanUrl(raw) { try { const u = new URL(raw); return u.origin + u.pathname; } catch { return ''; } }
function file(id) { if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Sessão inválida'); return path.join(DATA, id + '.json'); }
function save() { fs.writeFileSync(file(state.session.id), JSON.stringify(state.session, null, 2)); }
function event(kind, message, url = '') {
  if (!state.session) return;
  state.session.events.push({ time: new Date().toISOString(), kind, message: safe(message), url: cleanUrl(url) });
  if (state.session.events.length > 2000) state.session.events.shift();
  save();
}
async function stop() { if (state.context) await state.context.close().catch(() => {}); if (state.browser) await state.browser.close().catch(() => {}); state.context = state.browser = state.page = null; }
async function start(env, title) {
  if (!URLS[env]) throw Error('Ambiente inválido');
  await stop();
  let chromium; try { ({ chromium } = require('playwright')); } catch { chromium = null; }
  state.session = { id: crypto.randomUUID(), environment: env, title: safe(title) || 'Sessão de testes', started: new Date().toISOString(), events: [], notes: [], screenshots: [] };
  save();
  if (!chromium) {
    if (process.platform !== 'win32') { event('Abertura', 'Playwright não instalado.'); throw Error('Instale o Playwright conforme o README.'); }
    await new Promise((resolve, reject) => execFile('rundll32.exe', ['url.dll,FileProtocolHandler', URLS[env]], err => err ? reject(err) : resolve()));
    event('Modo manual', 'Aberto no navegador padrão. Sem captura automática de erros ou tela. Instale o Playwright para habilitar o monitoramento.');
    return state.session;
  }
  try {
    state.browser = await chromium.launch({ headless: false });
    state.context = await state.browser.newContext({ acceptDownloads: false });
    state.page = await state.context.newPage();
    const page = state.page;
    page.on('pageerror', e => event('Erro JavaScript', e.message));
    // Console and request URLs can carry confidential data: capture only the type/status.
    page.on('console', msg => { if (msg.type() === 'error') event('Erro de console', 'O navegador registrou um erro de console. Consulte o console do navegador para detalhes.'); });
    page.on('requestfailed', req => event('Falha de rede', 'Uma requisição falhou. Verifique a conexão e o console do navegador.'));
    page.on('response', res => { if (res.status() >= 400) event('Resposta HTTP', 'Resposta HTTP ' + res.status()); });
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) event('Navegação', 'Página aberta', frame.url()); });
    page.on('close', () => event('Navegador', 'A janela foi fechada.'));
    event('Sessão', 'Navegador aberto para ' + env.toUpperCase());
    await page.goto(URLS[env], { waitUntil: 'domcontentloaded', timeout: 30000 });
  } catch (e) { event('Abertura', 'Não foi possível abrir o ambiente. ' + safe(e.message)); await stop(); throw Error('Não foi possível abrir o ambiente: ' + safe(e.message)); }
  return state.session;
}
function readBody(req) { return new Promise((resolve, reject) => { let s = ''; req.on('data', c => { s += c; if (s.length > 100000) req.destroy(); }); req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch { reject(Error('JSON inválido')); } }); req.on('error', reject); }); }
function list() { return fs.readdirSync(DATA).filter(n => /^[a-f0-9-]{36}\.json$/.test(n)).map(n => { try { return JSON.parse(fs.readFileSync(path.join(DATA, n), 'utf8')); } catch { return null; } }).filter(Boolean).sort((a,b) => b.started.localeCompare(a.started)); }
function prompt(s) { return `Você é um analista de testes do SIMP. Revise o registro abaixo, distinga evidências de hipóteses, sugira passos de reprodução e cenários adicionais, e informe o que falta confirmar. Não invente resultados.\nAntes de compartilhar, remova dados pessoais, sigilosos, senhas e identificadores.\n\n${JSON.stringify(s, null, 2)}`; }
async function handler(req, res) {
  const reply = (status, body, type = 'application/json; charset=utf-8') => { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(type.startsWith('application/json') ? JSON.stringify(body) : body); };
  try {
    const origin = req.headers.origin; if (origin && origin !== `http://${req.headers.host}`) return reply(403, { error: 'Origem não permitida' });
    const host = (req.headers.host || '').split(':')[0]; if (!['127.0.0.1','localhost'].includes(host)) return reply(403, {error:'Acesso local apenas'});
    const u = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && u.pathname === '/') return reply(200, fs.readFileSync(path.join(ROOT,'public','index.html')), 'text/html; charset=utf-8');
    if (req.method === 'GET' && u.pathname === '/api/health') return reply(200, { application: 'simp-testador' });
    if (req.method === 'GET' && u.pathname === '/api/sessions') return reply(200, list());
    if (req.method === 'GET' && u.pathname === '/api/current') return reply(200, state.session);
    if (req.method === 'GET' && u.pathname === '/api/prompt') { const s = JSON.parse(fs.readFileSync(file(u.searchParams.get('id')), 'utf8')); return reply(200, prompt(s), 'text/plain; charset=utf-8'); }
    if (req.method === 'POST' && u.pathname === '/api/start') { const b = await readBody(req); return reply(200, await start(b.environment, b.title)); }
    if (req.method === 'POST' && u.pathname === '/api/stop') { if (state.session) event('Sessão', 'Sessão encerrada pelo usuário.'); await stop(); return reply(200, {ok:true}); }
    if (req.method === 'POST' && u.pathname === '/api/note') { const b = await readBody(req); if (!state.session) throw Error('Inicie uma sessão primeiro.'); if (!safe(b.text)) throw Error('Escreva a ocorrência.'); state.session.notes.push({time:new Date().toISOString(), type:safe(b.type), text:safe(b.text), expected:safe(b.expected), actual:safe(b.actual), severity:safe(b.severity)}); save(); return reply(200,state.session); }
    if (req.method === 'POST' && u.pathname === '/api/screenshot') { if (!state.page || state.page.isClosed()) throw Error('Abra uma sessão com o navegador.'); const name = state.session.id + '-' + Date.now() + '.png'; await state.page.screenshot({path:path.join(DATA,name), fullPage:false}); state.session.screenshots.push(name); event('Evidência', 'Captura de tela salva: ' + name); return reply(200,state.session); }
    return reply(404,{error:'Não encontrado'});
  } catch (e) { return reply(400,{error:safe(e.message)}); }
}
if (require.main === module) {
  const port = Number(process.env.PORT || 4317), address = `http://127.0.0.1:${port}`;
  const openPanel = () => { if (process.platform === 'win32') execFile('rundll32.exe',['url.dll,FileProtocolHandler',address]); };
  const server = http.createServer(handler);
  server.on('error', err => {
    if (err.code !== 'EADDRINUSE') { console.error('Não foi possível iniciar o painel:', err.message); process.exitCode = 1; return; }
    const req = http.get(address + '/api/health', { timeout: 2000 }, res => {
      let data = ''; res.on('data', chunk => { data += chunk; if (data.length > 4096) req.destroy(); });
      res.on('end', () => { try { if (res.statusCode !== 200 || JSON.parse(data).application !== 'simp-testador') throw Error(); console.log('O SIMP Testador já está aberto.'); openPanel(); } catch { console.error('A porta está ocupada por outro programa. Feche-o ou configure outra porta.'); process.exitCode = 1; } });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => { console.error('A porta está ocupada. Não foi possível identificar o programa.'); process.exitCode = 1; });
  });
  server.listen(port, '127.0.0.1', () => { console.log('SIMP Testador:',address); openPanel(); });
}
module.exports = { handler, cleanUrl, prompt, URLS };
