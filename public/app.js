import { articles, calculators, sources } from './content.js';
import { salary, pj, termination, overtime, workday, schedule, money, formatMinutes } from './calculations.js';

const $ = selector => document.querySelector(selector);
const main = $('#main');
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const paths = {
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-8h6v8"/>',
  calculator: '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M8 6h8M8 11h1m6 0h1M8 15h1m6 0h1M8 19h1m6 0h1"/>',
  wallet: '<path d="M20 8V5H5a3 3 0 0 0 0 6h16v9H5a3 3 0 0 1-3-3V8"/><path d="M21 12h-6v5h6"/>',
  document: '<path d="M14 2H5v20h14V7zM14 2v6h5M8 12h8M8 16h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  coffee: '<path d="M4 9h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a3 3 0 0 1 0 6h-2M7 2v3m5-3v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18M7 15h2m4 0h2m-8 3h2"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V3h8v4M2 12l10 4 10-4M12 12v5"/>',
  book: '<path d="M12 5v16M12 5C8 2 4 3 2 4v15c4-2 7-1 10 2 3-3 6-4 10-2V4c-2-1-6-2-10 1z"/>',
  bookmark: '<path d="M6 3h12v19l-6-4-6 4z"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  shield: '<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};
function icon(name, className = '') { return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.document}</svg>`; }
let toastTimer;
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 4500);
}
let storageError = false;
function load(key, validator) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const value = JSON.parse(raw);
    if (!Array.isArray(value) || !value.every(validator)) throw new Error('Formato inválido.');
    return value;
  } catch (error) {
    console.error('Não foi possível carregar os dados locais:', error);
    storageError = true;
    return [];
  }
}
let bookmarks = load('trabalhabr-bookmarks', value => typeof value === 'string' && articles.some(article => article.id === value));
let saved = load('trabalhabr-results', value => value && typeof value.id === 'string' && typeof value.title === 'string' && typeof value.text === 'string' && typeof value.date === 'string');
let resultSnapshot = null;
let regime = 'Todos', query = '', category = 'Todos';
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (error) { console.error('Falha ao salvar localmente:', error); toast('Não foi possível salvar. Verifique o armazenamento do navegador.'); return false; }
}
function sourceLinks(ids) {
  return ids.map(id => `<a href="${sources[id].url}" target="_blank" rel="noopener noreferrer">${esc(sources[id].name)} ↗</a>`).join('');
}
function calcCard(calc) {
  return `<a class="calc-card" href="#calculadoras/${calc.id}"><span class="tile-icon">${icon(calc.icon)}</span><span class="tag">${calc.regime}</span><h3>${calc.title}</h3><p>${calc.description}</p><span class="card-link">Simular agora ${icon('arrow')}</span></a>`;
}
function articleCard(article) {
  return `<article class="article-card"><div class="article-top"><span class="eyebrow">${article.regime} <span>·</span> ${article.category}</span><button class="icon-button bookmark ${bookmarks.includes(article.id) ? 'selected' : ''}" data-bookmark="${article.id}" aria-label="${bookmarks.includes(article.id) ? 'Remover dos' : 'Adicionar aos'} salvos: ${esc(article.title)}" aria-pressed="${bookmarks.includes(article.id)}">${icon('bookmark')}</button></div><button class="article-open" data-article="${article.id}"><h3>${article.title}</h3><p>${article.summary}</p><span class="card-link">Entender meu direito ${icon('arrow')}</span></button></article>`;
}
function home() {
  main.innerHTML = `<section class="hero"><div class="hero-copy"><span class="hero-label"><span></span>MAIS CLAREZA PARA QUEM TRABALHA</span><h1>Seu trabalho.<br>Seus direitos.<br><em>Suas próximas escolhas.</em></h1><p>Entenda seus direitos e faça as contas com mais confiança. Um ponto de partida para quem é CLT ou PJ.</p><div class="hero-actions"><a class="button primary" href="#calculadoras">Fazer uma simulação ${icon('arrow')}</a><a class="text-link" href="#direitos">Conhecer meus direitos</a></div><div class="hero-assurances"><span>${icon('shield')}Sem cadastro</span><span>${icon('check')}Fontes oficiais</span><span>${icon('check')}Dados no seu navegador</span></div></div><div class="hero-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="art-note note-top">${icon('shield')}INFORMAÇÃO QUE PROTEGE</div><div class="art-card"><div class="art-card-head"><span class="tile-icon">${icon('wallet')}</span><span>ENTENDA SEUS NÚMEROS</span></div><span class="art-caption">Mais clareza, menos dúvidas.</span><strong>Faça as contas.<br>Planeje o próximo passo.</strong><div class="art-bars"><span></span><span></span><span></span><span></span><span></span><span></span></div><div class="art-card-footer">${icon('check')}Você no controle</div></div><div class="art-note note-bottom">${icon('book')}SEU DIREITO, EM LINGUAGEM SIMPLES</div><div class="art-spark">✳</div></div></section>
  <section class="section"><div class="section-heading"><div><span class="eyebrow">DO DIA A DIA AO PRÓXIMO PASSO</span><h2>Vamos colocar na ponta do lápis?</h2><p>Escolha uma ferramenta e entenda os números por trás do seu trabalho.</p></div><a class="text-link" href="#calculadoras">Todas as calculadoras ${icon('arrow')}</a></div><div class="calc-grid">${calculators.slice(0, 3).map(calcCard).join('')}</div><div class="quick-tools">${calculators.slice(3).map(calc => `<a href="#calculadoras/${calc.id}">${icon(calc.icon)}<span>${calc.title}</span>${icon('arrow')}</a>`).join('')}</div></section>
  <section class="section rights-preview"><div class="section-heading"><div><span class="eyebrow">INFORMAÇÃO SEM JURIDIQUÊS</span><h2>Conhecer é o primeiro direito.</h2><p>Respostas claras, com caminho para a fonte oficial.</p></div><a class="text-link" href="#direitos">Explorar seus direitos ${icon('arrow')}</a></div><div class="article-grid">${[articles[0], articles[3], articles[8]].map(articleCard).join('')}</div></section>
  <section class="trust-strip"><span class="tile-icon">${icon('shield')}</span><div><h3>Privacidade por padrão. Transparência em cada conta.</h3><p>Sem login, rastreadores ou IA. Só salvamos simulações neste navegador quando você pede. Regras tributárias: 2026.</p></div><a class="text-link" href="#sobre">Como funciona ${icon('arrow')}</a></section>`;
}
function calculatorsPage(id) {
  if (!id) {
    main.innerHTML = `<section class="page-header"><span class="eyebrow">FERRAMENTAS PARA DECIDIR MELHOR</span><h1>O seu trabalho, em números.</h1><p>Simulações explicadas, sem cadastro e sem complicação.</p></section><section class="section"><div class="calc-grid all-calcs">${calculators.map(calcCard).join('')}</div><div class="notice">${icon('document')}Os cálculos são estimativas educativas. Convenção coletiva, categoria e contrato podem mudar o resultado. Não use as estimativas como demonstrativo oficial.</div></section>`;
    return;
  }
  const calc = calculators.find(value => value.id === id);
  if (!calc) return notFound();
  main.innerHTML = `<section class="page-header compact"><a class="back-link" href="#calculadoras">← Todas as calculadoras</a><div class="calculator-heading"><span class="tile-icon">${icon(calc.icon)}</span><div><span class="eyebrow">${calc.regime} · SIMULAÇÃO EDUCATIVA</span><h1>${calc.title}</h1><p>${calc.description}</p></div></div></section><div class="calculator-layout"><section class="form-panel"><div class="panel-title"><h2>Conte um pouco dos números</h2><span class="small-label">* Campos obrigatórios</span></div><form id="calculator-form" data-calculator="${id}">${formFields(id)}<div id="form-error" class="form-error" role="alert" hidden></div><div class="form-action"><button class="button primary" type="submit">${icon('calculator')}Calcular ${id === 'escalas' ? 'escala' : 'estimativa'} ${icon('arrow')}</button></div></form></section><aside class="result-panel" id="result" aria-live="polite"><div class="result-placeholder"><span class="result-orbit">${icon(calc.icon)}</span><h2>Sua próxima escolha<br>começa com uma boa conta.</h2><p>Preencha os campos e veja o resultado detalhado, com as premissas usadas.</p><span class="privacy-caption">${icon('shield')}Estes dados não saem do navegador.</span></div></aside></div><section class="method-panel"><h2>Antes de usar o resultado</h2><p>${notes(id)}</p><div class="source-links">${sourceLinks(calc.sources)}</div><small>Referências conferidas em 19/12/2026. Tabelas de INSS e IRRF válidas para 2026; outros anos não são calculados.</small></section>`;
  resultSnapshot = null;
}
function field(name, label, value, { type = 'number', hint = '', min = 0, max = '', step = '.01', full = false } = {}) {
  return `<label class="field ${full ? 'full' : ''}"><span>${label} *</span><input name="${name}" type="${type}" value="${esc(value)}" required ${type === 'number' ? `min="${min}" ${max !== '' ? `max="${max}"` : ''} step="${step}" inputmode="decimal"` : ''} ${hint ? `aria-describedby="hint-${name}"` : ''}>${hint ? `<small id="hint-${name}">${hint}</small>` : ''}</label>`;
}
function select(name, label, options, hint = '') {
  return `<label class="field full"><span>${label} *</span><select name="${name}" required>${options.map(([value, title]) => `<option value="${value}">${title}</option>`).join('')}</select>${hint ? `<small>${hint}</small>` : ''}</label>`;
}
function formFields(id) {
  const today = new Date();
  const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const fields = {
    salario: `<div class="inline-note">${icon('calendar')}Competência 2026 · Um vínculo CLT comum</div><div class="fields">${field('gross', 'Salário bruto mensal (R$)', 3500, { min: .01, full: true })}${field('dependents', 'Dependentes para IR', 0, { step: 1, max: 20, hint: 'Somente dependentes elegíveis para dedução.' })}${field('other', 'Outros descontos (R$)', 0, { hint: 'Ex.: vale-transporte e plano de saúde. Não reduz a base do IR.' })}</div>`,
    pj: `<div class="inline-note">${icon('briefcase')}Planejamento financeiro · Não apura tributos</div><div class="fields">${field('revenue', 'Faturamento mensal (R$)', 8000, { min: .01, full: true })}${field('taxRate', 'Alíquota efetiva (%)', 6, { max: 100, hint: 'Exemplo editável. Confirme a alíquota real com contador.' })}${field('costs', 'Custos mensais (R$)', 500, { hint: 'Inclua contabilidade, pró-labore/encargos e demais custos aplicáveis.' })}${field('reserveRate', 'Reserva financeira (%)', 20, { max: 100, full: true, hint: 'Escolha pessoal para férias, emergências e períodos sem receita.' })}</div>`,
    extras: `<div class="fields">${field('gross', 'Salário-base mensal (R$)', 3500, { min: .01, full: true })}${field('divisor', 'Divisor mensal (horas)', 200, { min: 1, max: 744, hint: 'Exemplo para 40h semanais. Informe o divisor aplicável à sua jornada e à transição de 2026, conferido com a folha/categoria.' })}${field('hours', 'Horas extras no mês', 10, { max: 744, hint: 'Use decimal: 1h30 = 1,5.' })}${field('premium', 'Adicional de hora extra (%)', 50, { min: 50, max: 300, full: true, hint: 'Mínimo geral de 50%; norma coletiva pode prever mais.' })}</div>`,
    jornada: `<div class="fields">${field('start', 'Horário de entrada', '08:00', { type: 'time' })}${field('end', 'Horário de saída', '17:00', { type: 'time' })}<label class="checkbox-field full"><input name="nextDay" type="checkbox">A saída acontece no dia seguinte</label>${field('breakMinutes', 'Intervalo total (minutos)', 60, { step: 1, max: 1440 })}${field('expectedHours', 'Jornada contratada (horas)', 8, { min: .01, max: 24, step: '.0001', hint: 'Use decimal: 7h20 ≈ 7,3333.' })}</div>`,
    rescisao: `<div class="inline-note">${icon('document')}Contrato por prazo indeterminado · Valores brutos</div><div class="fields">${select('type', 'Motivo do desligamento', [['dismissal', 'Dispensa sem justa causa'], ['resignation', 'Pedido de demissão'], ['agreement', 'Acordo entre as partes (art. 484-A)'], ['cause', 'Dispensa por justa causa']])}${field('gross', 'Último salário-base (R$)', 3500, { min: .01, full: true })}${field('days', 'Dias de saldo de salário', 15, { step: 1, max: 30 })}${field('years', 'Anos completos de serviço', 1, { step: 1, max: 60 })}${field('thirteenthMonths', 'Avos de 13º no ano', 6, { step: 1, max: 12, hint: 'Já considerando projeção do aviso, se aplicável.' })}${field('vacationMonths', 'Avos de férias proporcionais', 6, { step: 1, max: 12, hint: 'Do período aquisitivo atual, incluindo projeção aplicável.' })}${field('accruedVacations', 'Períodos de férias adquiridas', 0, { step: 1, max: 10, full: true, hint: 'Períodos completos não gozados, ainda dentro do prazo concessivo. Não calcula dobra.' })}${select('notice', 'Situação do aviso prévio', [['paid', 'Indenizado a receber'], ['worked', 'Trabalhado (sem nova indenização)'], ['waived', 'Dispensado, sem valor adicional'], ['discount', 'Não cumprido: descontar 30 dias (pedido de demissão)']], 'Pedido de demissão: escolha trabalhado, dispensado ou desconto. Justa causa não gera aviso.')}${field('fgtsBase', 'Base atualizada de depósitos para multa (R$)', 5000, { full: true, hint: 'Depósitos do contrato com atualização, inclusive valores já sacados. Não é apenas o saldo atual. Consulte o extrato rescisório.' })}</div>`,
    escalas: `<div class="fields">${select('pattern', 'Modelo de escala', [['5x2', '5x2 · 5 dias de trabalho, 2 de folga'], ['6x1', '6x1 · referência histórica / planejamento PJ'], ['12x36', '12x36 · plantões em dias alternados']])}${field('month', 'Mês do calendário', localDate.slice(0, 7), { type: 'month' })}${field('anchor', 'Primeiro dia de um ciclo', `${localDate.slice(0, 7)}-01`, { type: 'date', hint: 'Data de início de trabalho no ciclo; pode ser anterior ao mês.' })}${field('dailyHours', 'Turno completo (horas)', 9, { min: .01, max: 24, step: '.000001', hint: 'Incluindo intervalo. 12x36 exige 12h de turno.' })}${field('breakMinutes', 'Intervalo por turno (min)', 60, { step: 1, max: 1439 })}</div><p class="form-caption">Os ciclos seguem a data informada, não necessariamente os dias úteis. 6x1 não é recomendação CLT atual. Feriados não são descontados.</p>`,
  };
  return fields[id];
}
function notes(id) {
  return {
    salario: 'Estimativa de um vínculo CLT comum, com salário integralmente tributável. Usa INSS progressivo e o maior entre deduções legais (INSS + dependentes) e desconto simplificado, sem acumulá-los. Aplica a redução mensal de IR de 2026 sobre o rendimento tributável bruto. Não contempla múltiplas fontes, pensão alimentícia, verbas isentas, aprendiz, doméstico ou regras de outras competências. FGTS é depósito do empregador, não desconto.',
    pj: 'A alíquota é informada por você, não inferida do CNPJ. Não calcula automaticamente Simples Nacional, MEI, lucro presumido, pró-labore, INSS, retenções ou obrigações municipais. Inclua esses custos quando aplicáveis. A reserva não representa direito a férias ou 13º. Não equivale a uma comparação completa CLT versus PJ.',
    extras: 'Fórmula: salário-base ÷ divisor × (1 + adicional/100) × horas extras. Não inclui DSR, reflexos em férias e 13º, adicional noturno, feriados ou banco de horas. O divisor e a base remuneratória podem mudar por categoria e convenção coletiva.',
    jornada: 'Horas efetivas = saída − entrada − intervalo. A diferença da jornada contratada é um indicador, não um valor devido: compensação, tolerância legal de marcações, banco de horas e regimes especiais precisam ser conferidos. Não calcula hora noturna reduzida nem adicional noturno. Limite de 24h entre entrada e saída.',
    rescisao: 'Estimativa BRUTA: não deduz INSS, IRRF, adiantamentos ou valores já pagos. Informe avos conferidos, incluindo projeção do aviso quando aplicável; meses com pelo menos 15 dias contam para o 13º. Férias adquiridas são calculadas de forma simples com 1/3, sem dobra, faltas ou médias variáveis. Aviso na dispensa: 30 dias + 3 por ano completo, até 90. No acordo, o aviso indenizado e a multa são reduzidos pela metade. O desconto por pedido de demissão usa 30 dias. A multa do FGTS aparece separada, não somada às verbas, e não prevê saque disponível ou seguro-desemprego. Saldo negativo indica necessidade de revisão, não dívida automaticamente exigível. Não contempla estabilidade, contratos a termo ou regras de categoria.',
    escalas: 'Calendário de planejamento, não controle de ponto ou aprovação jurídica. Pela transição da EC 141/2026 informada pelo Senado, o limite geral é 44h até 15/12/2026, 42h de 16/12/2026 até 15/12/2027 e 40h a partir de 16/12/2027, com dois descansos semanais desde 16/12/2026. 6x1 é apenas referência histórica/PJ, não recomendação CLT atual. Soma horas líquidas dos turnos iniciados no mês, sem feriados, adicional noturno ou apuração de compensações. 12x36 repete inícios a cada 48h e exige instrumento jurídico adequado; a média matemática do ciclo não é a média mensal jurídica. Confira regras da categoria, regulamentação e decisões sobre a transição.',
  }[id];
}
function rows(items) { return `<dl class="result-rows">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${typeof value === 'number' ? money(value) : esc(value)}</dd></div>`).join('')}</dl>`; }
function displayResult(id, values) {
  let result, title, total, items, detail = '', warnings = [];
  if (id === 'salario') {
    result = salary(values); title = 'Salário líquido estimado'; total = money(result.net);
    items = [['Salário bruto', result.gross], ['INSS progressivo', -result.inss], ['IRRF após redução', -result.irrf], ['Outros descontos', -result.other]];
    detail = `<div class="result-info"><span>FGTS do empregador (fora do líquido)</span><strong>${money(result.fgts)}</strong></div><p class="result-explanation">IR: ${result.method.toLowerCase()} de ${money(result.deduction)}. Base: ${money(result.base)}. Redução aplicada: ${money(result.reduction)}.</p>`;
  } else if (id === 'pj') {
    result = pj(values); title = 'Disponível após a reserva'; total = money(result.net);
    items = [['Faturamento', result.revenue], ['Impostos estimados', -result.taxes], ['Custos informados', -result.costs], ['Reserva financeira', -result.reserve]];
    detail = '<p class="result-explanation">Sua reserva continua sendo seu dinheiro, separado para o futuro. O valor disponível não é salário líquido tributariamente apurado.</p>';
  } else if (id === 'rescisao') {
    result = termination(values); title = 'Verbas brutas estimadas'; total = money(result.total);
    items = [['Saldo de salário', result.balance], ['13º proporcional', result.thirteenth], ['Férias proporcionais + 1/3', result.proportionalVacation], ['Férias adquiridas + 1/3', result.accruedVacation], ['Aviso indenizado', result.noticePay], ['Desconto de aviso', -result.noticeDiscount]];
    detail = `<div class="result-info"><span>Multa do FGTS (separada das verbas)</span><strong>${money(result.fine)}</strong></div><p class="result-explanation">Não é valor líquido a receber. A multa não foi somada ao total e não indica saldo liberado para saque.</p>`;
    if (result.total < 0) warnings.push('Saldo bruto negativo: revise os dados e os limites legais de compensação. Não representa automaticamente uma dívida do trabalhador.');
  } else if (id === 'extras') {
    result = overtime(values); title = 'Horas extras estimadas'; total = money(result.total);
    items = [['Hora normal', result.hourly], ['Hora com adicional', result.extraHourly], ['Quantidade de horas', String(result.hours)]];
    detail = '<p class="result-explanation">Valor bruto, sem DSR, reflexos, adicional noturno ou compensação por banco de horas.</p>';
  } else if (id === 'jornada') {
    result = workday(values); title = 'Tempo efetivamente trabalhado'; total = formatMinutes(result.minutes);
    items = [['Além da jornada contratada', formatMinutes(result.extra)], ['Abaixo da jornada contratada', formatMinutes(result.missing)], ['Intervalo informado', `${values.breakMinutes} min`]];
    warnings = result.warnings;
    detail = '<p class="result-explanation">Diferença de tempo não significa automaticamente hora extra devida ou desconto autorizado.</p>';
  } else {
    result = schedule(values); title = 'Horas líquidas dos turnos do mês'; total = formatMinutes(result.totalMinutes);
    items = [['Plantões/dias de trabalho', String(result.shifts)], ['Dias sem início de plantão', String(result.restDays)], ['Média semanal do ciclo', formatMinutes(result.weeklyMinutes)], ['Menor limite geral no mês', `${result.limit}h/semana`]];
    warnings = result.warnings;
    detail = `<div class="calendar-key"><span><i class="work-dot"></i>Trabalho</span><span><i class="rest-dot"></i>Folga</span></div><div class="calendar" aria-label="Calendário de trabalho">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => `<span class="weekday">${day}</span>`).join('')}${Array.from({ length: result.offset }, () => '<span></span>').join('')}${result.days.map(day => `<span class="calendar-day ${day.work ? 'work' : 'rest'}" aria-label="${day.date}: ${day.work ? 'início de trabalho' : 'sem início de plantão'}">${day.day}</span>`).join('')}</div>`;
  }
  const text = `${calculators.find(calc => calc.id === id).title}\n${title}: ${total}\n${items.map(([label, value]) => `${label}: ${typeof value === 'number' ? money(value) : value}`).join('\n')}\n${id === 'rescisao' ? `Multa FGTS separada: ${money(result.fine)}\n` : ''}${id === 'escalas' ? `Mês: ${values.month}; início do ciclo: ${values.anchor}; escala: ${values.pattern}\n${result.days.map(day => `${day.date}: ${day.work ? 'trabalho' : 'folga'}`).join('\n')}\n` : ''}${warnings.join('\n')}\nPremissas: ${notes(id)}\nFontes:\n${calculators.find(calc => calc.id === id).sources.map(key => `${sources[key].name}: ${sources[key].url}`).join('\n')}\nGerado em ${new Date().toLocaleString('pt-BR')}.`;
  resultSnapshot = { title: calculators.find(calc => calc.id === id).title, text };
  $('#result').innerHTML = `<div class="result-head"><span class="eyebrow">RESULTADO DA SUA SIMULAÇÃO</span><details class="result-menu"><summary aria-label="Opções do resultado">⋯</summary><div><button data-action="save-result">Salvar neste navegador</button><button data-action="export-result">Baixar resumo (.txt)</button><button data-action="print">Imprimir</button></div></details></div><h2 class="total-label">${title}</h2><strong class="result-total">${total}</strong><span class="result-badge">${icon('check')}Estimativa educativa</span>${rows(items)}${detail}${warnings.map(message => `<p class="warning">${esc(message)}</p>`).join('')}<p class="result-footnote">${icon('shield')}Só será salvo se você escolher essa opção no menu ⋯.</p>`;
  if (window.matchMedia('(max-width: 760px)').matches) $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function rightsPage() {
  main.innerHTML = `<section class="page-header"><span class="eyebrow">BIBLIOTECA DE DIREITOS</span><h1>Menos dúvidas.<br>Mais conhecimento.</h1><p>Conteúdo essencial para CLT e PJ, em linguagem simples e com fontes oficiais.</p></section><section class="section library"><div class="library-toolbar"><label class="search-field">${icon('search')}<input type="search" id="rights-search" placeholder="Busque por férias, FGTS, jornada..." aria-label="Buscar direitos" value="${esc(query)}"></label><div class="segmented" aria-label="Filtrar por regime">${['Todos', 'CLT', 'PJ'].map(value => `<button data-regime="${value}" aria-pressed="${regime === value}" class="${regime === value ? 'active' : ''}">${value}</button>`).join('')}</div></div><div class="category-chips">${['Todos', 'Jornada', 'Benefícios', 'Rescisão', 'Remuneração', 'Contrato PJ'].map(value => `<button data-category="${value}" aria-pressed="${category === value}" class="${category === value ? 'active' : ''}">${value}</button>`).join('')}</div><p id="rights-count" class="small-label" role="status"></p><div class="article-grid" id="rights-list"></div><div class="notice">${icon('book')}Resumo educativo, não parecer jurídico. Confirme o texto vigente, a sua categoria e os acordos coletivos antes de tomar uma decisão.</div></section>`;
  filterRights();
}
function filterRights() {
  const normalized = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const list = articles.filter(article => (regime === 'Todos' || article.regime === regime) && (category === 'Todos' || article.category === category) && normalized(`${article.title} ${article.summary} ${article.body}`).includes(normalized(query)));
  $('#rights-count').textContent = `${list.length} ${list.length === 1 ? 'conteúdo encontrado' : 'conteúdos encontrados'}`;
  $('#rights-list').innerHTML = list.length ? list.map(articleCard).join('') : '<div class="empty-state"><h2>Nenhum conteúdo encontrado.</h2><p>Tente outro termo ou remova os filtros.</p><button class="button secondary" data-action="reset-search">Limpar busca e filtros</button></div>';
}
function openArticle(id) {
  const article = articles.find(value => value.id === id);
  if (!article) return;
  const dialog = $('#article-dialog');
  dialog.innerHTML = `<div class="dialog-top"><span class="eyebrow">${article.regime} · ${article.category}</span><button class="icon-button" data-action="close-dialog" aria-label="Fechar conteúdo">${icon('close')}</button></div><span class="tile-icon">${icon(article.icon)}</span><h2 id="article-title">${article.title}</h2><p class="dialog-summary">${article.summary}</p><p>${article.body}</p><div class="legal-reference">${article.reference}</div><h3>Consulte a fonte oficial</h3><div class="source-links">${sourceLinks(article.sources)}</div><p class="small-label">Conteúdo educativo. Casos concretos precisam de análise profissional.</p><button class="button secondary" data-bookmark="${article.id}" aria-pressed="${bookmarks.includes(article.id)}">${icon('bookmark')}${bookmarks.includes(article.id) ? 'Remover dos salvos' : 'Salvar este conteúdo'}</button>`;
  if (!dialog.open) dialog.showModal();
}
function savedPage() {
  main.innerHTML = `<section class="page-header"><span class="eyebrow">SEU ESPAÇO LOCAL</span><h1>Guarde o que importa.</h1><p>Conteúdos favoritos e simulações que você escolheu salvar, apenas neste navegador.</p></section><section class="section"><div class="section-heading"><h2>Direitos favoritos</h2><span class="small-label">${bookmarks.length} salvos</span></div><div class="article-grid">${bookmarks.length ? articles.filter(article => bookmarks.includes(article.id)).map(articleCard).join('') : '<div class="empty-state"><span class="tile-icon">' + icon('bookmark') + '</span><h3>Um lugar para suas descobertas.</h3><p>Use o marcador nos conteúdos para encontrá-los aqui.</p><a class="text-link" href="#direitos">Explorar direitos →</a></div>'}</div><div class="section-heading saved-heading"><h2>Simulações salvas</h2><span class="small-label">${saved.length} salvas</span></div><div class="saved-results">${saved.length ? saved.map(item => `<article class="saved-item"><span class="tile-icon">${icon('calculator')}</span><div><h3>${esc(item.title)}</h3><small>${esc(item.date)}</small><details><summary>Ver resumo e premissas</summary><pre>${esc(item.text)}</pre></details></div><button class="icon-button" data-delete="${esc(item.id)}" aria-label="Excluir simulação: ${esc(item.title)}">${icon('close')}</button></article>`).join('') : '<div class="empty-state"><h3>Suas contas ficam com você.</h3><p>Depois de calcular, abra o menu ⋯ do resultado e escolha salvar.</p><a class="text-link" href="#calculadoras">Fazer uma simulação →</a></div>'}</div><div class="notice">${icon('shield')}Dados não são sincronizados entre dispositivos. Limpar os dados do navegador remove seus salvos. Evite salvar valores em aparelhos compartilhados.</div>${saved.length || bookmarks.length ? '<button class="button secondary danger" data-action="clear-local">Apagar todos os dados salvos</button>' : ''}</section>`;
}
function about() {
  main.innerHTML = `<section class="page-header"><span class="eyebrow">SOBRE O MVP</span><h1>Clareza, não falsas certezas.</h1><p>Um ponto de partida local para entender direitos e planejar o trabalho.</p></section><section class="section about-grid"><article class="form-panel"><span class="tile-icon">${icon('shield')}</span><h2>Privacidade</h2><p>Os cálculos acontecem no navegador. Não há login, analytics, APIs de IA, cookies de rastreamento ou envio de salário a um servidor. Favoritos e resumos são gravados em localStorage apenas após sua ação.</p><p>Links oficiais abrem serviços externos: suas políticas de privacidade passam a valer ao visitá-los.</p><a class="text-link" href="#salvos">Gerenciar dados locais →</a></article><article class="form-panel"><span class="tile-icon">${icon('document')}</span><h2>Limites e atualização</h2><p>O MVP não substitui advogado, sindicato, contador, folha de pagamento ou análise de contrato. Não calcula regimes especiais, processos, estabilidade, médias remuneratórias ou convenções coletivas.</p><p>INSS e IRRF usam as tabelas oficiais de 2026, conferidas em 19/12/2026. Não há atualização automática. Propostas legislativas não são apresentadas como leis aprovadas.</p></article><article class="form-panel full"><h2>Referências oficiais</h2><div class="source-links">${sourceLinks(Object.keys(sources))}</div></article></section>`;
}
function notFound() { main.innerHTML = '<section class="page-header"><h1>Esta página não existe.</h1><a class="button primary" href="#inicio">Voltar ao início</a></section>'; }
function route() {
  const [page = 'inicio', id] = (location.hash.slice(1) || 'inicio').split('/');
  if ($('#article-dialog').open) $('#article-dialog').close();
  if (page === 'inicio') home();
  else if (page === 'calculadoras') calculatorsPage(id);
  else if (page === 'direitos') rightsPage();
  else if (page === 'salvos') savedPage();
  else if (page === 'sobre') about();
  else notFound();
  const title = id && calculators.find(calc => calc.id === id)?.title;
  document.title = `${title || ({ inicio: 'Seu trabalho, seus direitos', calculadoras: 'Calculadoras', direitos: 'Seus direitos', salvos: 'Salvos', sobre: 'Sobre' }[page] || 'Página não encontrada')} · Trabalha BR`;
  document.querySelectorAll('[data-nav]').forEach(link => {
    const active = link.dataset.nav === page;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
$('.bottom-nav').innerHTML = [['inicio', 'home', 'Início'], ['calculadoras', 'calculator', 'Calcular'], ['direitos', 'book', 'Direitos'], ['salvos', 'bookmark', 'Salvos']].map(([id, glyph, label]) => `<a href="#${id}" data-nav="${id}">${icon(glyph)}<span>${label}</span></a>`).join('');
window.addEventListener('hashchange', route);
document.addEventListener('input', event => {
  if (event.target.id === 'rights-search') { query = event.target.value; filterRights(); }
});
document.addEventListener('change', event => {
  if (event.target.name === 'pattern') {
    const form = event.target.form;
    form.elements.dailyHours.value = event.target.value === '12x36' ? 12 : event.target.value === '6x1' ? 8.333333 : 9;
    form.elements.breakMinutes.value = 60;
  }
  if (event.target.closest('#calculator-form') && resultSnapshot) {
    resultSnapshot = null;
    $('#result').innerHTML = '<div class="result-placeholder"><span class="result-orbit">' + icon('calculator') + '</span><h2>Os dados mudaram.</h2><p>Calcule novamente para ver uma estimativa atualizada.</p></div>';
  }
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'calculator-form') return;
  event.preventDefault();
  const form = event.target;
  const values = Object.fromEntries(new FormData(form));
  values.nextDay = form.elements.nextDay?.checked || false;
  $('#form-error').hidden = true;
  try { displayResult(form.dataset.calculator, values); }
  catch (error) { $('#form-error').textContent = error.message; $('#form-error').hidden = false; resultSnapshot = null; $('#result').innerHTML = '<div class="result-placeholder"><h2>Confira os dados.</h2><p>Corrija o campo indicado para gerar uma nova estimativa.</p></div>'; }
});
function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener('click', event => {
  const target = event.target.closest('button, [data-action]');
  if (!target) return;
  if (target.dataset.article) openArticle(target.dataset.article);
  if (target.dataset.bookmark) {
    const id = target.dataset.bookmark;
    const next = bookmarks.includes(id) ? bookmarks.filter(value => value !== id) : [...bookmarks, id];
    if (!store('trabalhabr-bookmarks', next)) return;
    bookmarks = next;
    const dialogOpen = $('#article-dialog').open;
    if (dialogOpen) {
      const articleId = id;
      document.querySelectorAll(`[data-bookmark="${articleId}"]`).forEach(button => { button.setAttribute('aria-pressed', String(bookmarks.includes(id))); button.classList.toggle('selected', bookmarks.includes(id)); if (!button.closest('dialog')) button.setAttribute('aria-label', `${bookmarks.includes(id) ? 'Remover dos' : 'Adicionar aos'} salvos: ${articles.find(article => article.id === id).title}`); });
      const button = $('#article-dialog [data-bookmark]');
      button.innerHTML = `${icon('bookmark')}${bookmarks.includes(id) ? 'Remover dos salvos' : 'Salvar este conteúdo'}`;
    } else if (location.hash === '#salvos') savedPage();
    else {
      target.setAttribute('aria-pressed', String(bookmarks.includes(id)));
      target.setAttribute('aria-label', `${bookmarks.includes(id) ? 'Remover dos' : 'Adicionar aos'} salvos: ${articles.find(article => article.id === id).title}`);
      target.classList.toggle('selected', bookmarks.includes(id));
    }
    toast(bookmarks.includes(id) ? 'Conteúdo salvo neste navegador.' : 'Conteúdo removido dos salvos.');
  }
  if (target.dataset.regime) { regime = target.dataset.regime; rightsPage(); }
  if (target.dataset.category) { category = target.dataset.category; rightsPage(); }
  if (target.dataset.delete) {
    const next = saved.filter(value => value.id !== target.dataset.delete);
    if (store('trabalhabr-results', next)) { saved = next; savedPage(); toast('Simulação excluída.'); }
  }
  const action = target.dataset.action;
  if (action === 'close-dialog') { $('#article-dialog').close(); if (location.hash === '#salvos') savedPage(); }
  if (action === 'reset-search') { query = ''; regime = category = 'Todos'; rightsPage(); $('#rights-search').focus(); }
  if (action === 'save-result' && resultSnapshot) {
    const next = [{ ...resultSnapshot, id: crypto.randomUUID(), date: new Date().toLocaleString('pt-BR') }, ...saved].slice(0, 30);
    if (store('trabalhabr-results', next)) { saved = next; toast('Simulação salva neste navegador (máximo 30).'); }
  }
  if (action === 'export-result' && resultSnapshot) download(resultSnapshot.text, 'trabalha-br-simulacao.txt');
  if (action === 'print') window.print();
  if (action === 'clear-local' && window.confirm('Apagar todos os favoritos e simulações deste navegador? Esta ação não pode ser desfeita.')) {
    try {
      localStorage.removeItem('trabalhabr-bookmarks');
      localStorage.removeItem('trabalhabr-results');
      bookmarks = []; saved = []; savedPage(); toast('Dados locais apagados.');
    } catch (error) { console.error('Falha ao apagar dados:', error); toast('Não foi possível apagar os dados. Verifique as configurações do navegador.'); }
  }
});
$('#article-dialog').addEventListener('close', () => { if (location.hash === '#salvos') savedPage(); });
route();
if (storageError) toast('Não foi possível carregar os salvos. O armazenamento pode estar bloqueado ou conter dados inválidos.');
