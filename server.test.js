const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { handler, cleanUrl, prompt, URLS } = require('./server');
test('ambientes e remoção de dados da URL', () => {
  assert.equal(URLS.trn, 'https://simp.trn.mppe.mp.br/');
  assert.equal(URLS.hml, 'https://simp.hml.mppe.mp.br/');
  assert.equal(cleanUrl('https://example.com/a?token=secret#frag'), 'https://example.com/a');
  assert.equal(cleanUrl('não é URL'), '');
});
test('orientação de IA exige separar evidências e hipóteses', () => assert.match(prompt({title:'Teste'}), /distinga evidências de hipóteses/));
test('painel acessível localmente e origem externa bloqueada', async () => {
  const server = http.createServer(handler); await new Promise(r => server.listen(0, '127.0.0.1', r));
  try { const url = `http://127.0.0.1:${server.address().port}`; const res = await fetch(url); assert.equal(res.status, 200); assert.match(await res.text(), /SIMP Testador/); const health = await fetch(url+'/api/health'); assert.deepEqual(await health.json(), {application:'simp-testador'}); const bad = await fetch(url+'/api/sessions',{headers:{Origin:'https://example.com'}}); assert.equal(bad.status,403); const invalid = await fetch(url+'/api/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({environment:'production'})}); assert.equal(invalid.status,400); } finally { server.close(); }
});
