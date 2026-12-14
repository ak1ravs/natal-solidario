const EVENTO = '2026-12-20';
const $ = (s, el = document) => el.querySelector(s);
const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------- Navegação ---------- */
function rota() {
  let t = location.hash.slice(1) || 'home';
  if (!document.getElementById(t)) t = 'home';
  if (t === 'painel' && !ler('sessao', null)) t = 'login';
  document.querySelectorAll('.tela').forEach(s => s.classList.toggle('ativa', s.id === t));
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('ativo', a.dataset.t === t));
  if (t === 'painel') montarPainel();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', rota);

/* ---------- API: previsão do tempo (Open-Meteo, sem chave) ---------- */
const CODIGOS = {0:'Céu limpo',1:'Quase limpo',2:'Parcialmente nublado',3:'Nublado',45:'Neblina',48:'Neblina',51:'Garoa fraca',53:'Garoa',55:'Garoa forte',61:'Chuva fraca',63:'Chuva',65:'Chuva forte',80:'Pancadas de chuva',81:'Pancadas de chuva',82:'Pancadas fortes',95:'Trovoadas',96:'Trovoadas com granizo',99:'Trovoadas com granizo'};
async function carregarClima() {
  const box = $('#clima-conteudo');
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=-22.52&longitude=-44.10'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
    + '&timezone=America%2FSao_Paulo&forecast_days=16';
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = (await r.json()).daily;
    const i = d.time.indexOf(EVENTO);
    if (i < 0) { box.innerHTML = '<p>A previsão para 20/12 ainda não está disponível. Volte mais perto do evento.</p>'; return; }
    box.innerHTML = `<div class="temp">${Math.round(d.temperature_2m_max[i])}°C</div>
      <p><strong>${CODIGOS[d.weather_code[i]] || 'Tempo variável'}</strong></p>
      <small>Mínima ${Math.round(d.temperature_2m_min[i])}°C · Chance de chuva ${d.precipitation_probability_max[i]}%<br>Volta Redonda, 20/12/2026</small>`;
  } catch (e) {
    box.innerHTML = '<p>Não foi possível carregar a previsão agora. Tente novamente mais tarde.</p>';
  }
}

/* ---------- Arrecadações ---------- */
const METAS = [
  {n:'Alimentos (kg)', a:820, m:1000},
  {n:'Brinquedos', a:340, m:500},
  {n:'Agasalhos', a:215, m:400},
  {n:'Doações em dinheiro (R$)', a:4300, m:6000}
];
$('#metas').innerHTML = METAS.map(x => {
  const p = Math.round(x.a / x.m * 100);
  return `<div class="cartao"><h3>${x.n}</h3><div class="meta" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></div><small>${x.a} de ${x.m} (${p}%)</small></div>`;
}).join('');

/* ---------- Validação ---------- */
function erro(campo, texto) {
  const el = campo.closest('.campo');
  $('.msg', el).textContent = texto || '';
  campo.classList.toggle('erro', !!texto);
  campo.setAttribute('aria-invalid', texto ? 'true' : 'false');
  return !texto;
}
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const telOk = v => /^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$/.test(v);

$('#tel').addEventListener('input', e => {
  let n = e.target.value.replace(/\D/g, '').slice(0, 11);
  e.target.value = n.length > 6 ? `(${n.slice(0,2)}) ${n.slice(2, n.length - 4)}-${n.slice(-4)}`
                 : n.length > 2 ? `(${n.slice(0,2)}) ${n.slice(2)}` : n;
});

$('#f-cad').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = id => $('#' + id, f);
  const nome = v('nome').value.trim(), email = v('email').value.trim().toLowerCase(), tel = v('tel').value.trim();
  const idade = parseInt(v('idade').value, 10);
  const r = [
    erro(v('nome'), nome.split(/\s+/).length < 2 || nome.length < 5 ? 'Informe nome e sobrenome.' : ''),
    erro(v('email'), emailOk(email) ? '' : 'Digite um e-mail válido, como nome@exemplo.com.'),
    erro(v('tel'), telOk(tel) ? '' : 'Digite o telefone com DDD, como (24) 99999-9999.'),
    erro(v('idade'), idade >= 16 && idade <= 90 ? '' : 'Voluntários precisam ter entre 16 e 90 anos.'),
    erro(v('area'), v('area').value ? '' : 'Escolha uma área.'),
    erro(v('termos'), v('termos').checked ? '' : 'Marque para continuar.')
  ];
  const av = $('#av-cad');
  if (r.includes(false)) { av.className = 'aviso ruim'; av.textContent = 'Corrija os campos destacados.'; return; }
  const lista = ler('voluntarios', []);
  if (lista.some(x => x.email === email)) { av.className = 'aviso ruim'; av.textContent = 'Este e-mail já está cadastrado.'; return; }
  lista.push({nome, email, tel, idade, area: v('area').value});
  gravar('voluntarios', lista);
  f.reset(); av.className = 'aviso ok'; av.textContent = 'Cadastro enviado! Obrigado por ajudar, ' + nome.split(' ')[0] + '.';
});

/* ---------- Login (sem banco de dados) ---------- */
const ORGANIZADORES = [{email:'organizador@natal.com', senha:'natal123', nome:'Equipe Natal Solidário'}];

$('#f-login').addEventListener('submit', e => {
  e.preventDefault();
  const email = $('#l-email').value.trim().toLowerCase(), senha = $('#l-senha').value;
  const r = [
    erro($('#l-email'), emailOk(email) ? '' : 'Digite um e-mail válido.'),
    erro($('#l-senha'), senha.length >= 6 ? '' : 'A senha tem pelo menos 6 caracteres.')
  ];
  const av = $('#av-login');
  if (r.includes(false)) { av.className = 'aviso'; return; }
  const u = ORGANIZADORES.find(o => o.email === email && o.senha === senha);
  if (!u) { av.className = 'aviso ruim'; av.textContent = 'E-mail ou senha incorretos.'; return; }
  gravar('sessao', {nome: u.nome});
  location.hash = '#painel';
});

function montarPainel() {
  const s = ler('sessao', {}), v = ler('voluntarios', []);
  $('#p-nome').textContent = s.nome || '';
  $('#p-total').textContent = v.length;
  $('#p-lista').innerHTML = v.length
    ? v.map(x => `<tr><td>${esc(x.nome)}</td><td>${esc(x.email)}</td><td>${esc(x.tel)}</td><td>${esc(x.area)}</td></tr>`).join('')
    : '<tr><td colspan="4">Nenhum voluntário cadastrado ainda.</td></tr>';
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

$('#sair').addEventListener('click', e => { e.preventDefault(); try { localStorage.removeItem('sessao'); } catch {} location.hash = '#home'; });

rota();
carregarClima();
