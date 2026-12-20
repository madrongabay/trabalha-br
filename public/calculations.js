export const TAX_YEAR = 2026;
export const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
export const round = value => Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON * Math.max(1, Math.abs(value))) * 100) / 100;

function number(value, label, min = 0, max = 1e9, integer = false) {
  const n = typeof value === 'number' ? value : Number(value);
  if (value === '' || value == null || !Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    throw new Error(`${label}: informe ${integer ? 'um número inteiro' : 'um número'} entre ${min} e ${max}.`);
  }
  return n;
}

export function inss2026(gross) {
  gross = number(gross, 'Salário');
  const bands = [[1621, .075], [2902.84, .09], [4354.27, .12], [8475.55, .14]];
  let previous = 0, total = 0;
  for (const [ceiling, rate] of bands) {
    total += Math.max(0, Math.min(gross, ceiling) - previous) * rate;
    previous = ceiling;
  }
  return round(total);
}

export function salary({ gross, dependents = 0, other = 0 }) {
  gross = number(gross, 'Salário bruto', .01);
  dependents = number(dependents, 'Dependentes', 0, 20, true);
  other = number(other, 'Outros descontos', 0, gross);
  const inss = inss2026(gross);
  const legal = inss + dependents * 189.59;
  const deduction = Math.max(607.20, legal);
  const base = Math.max(0, gross - deduction);
  const band = base <= 2428.8 ? [0, 0] : base <= 2826.65 ? [.075, 182.16] : base <= 3751.05 ? [.15, 394.16] : base <= 4664.68 ? [.225, 675.49] : [.275, 908.73];
  const beforeReduction = round(Math.max(0, base * band[0] - band[1]));
  const reduction = gross <= 5000 ? Math.min(312.89, beforeReduction) : gross <= 7350 ? Math.min(beforeReduction, Math.max(0, 978.62 - .133145 * gross)) : 0;
  const irrf = round(Math.max(0, beforeReduction - reduction));
  const net = round(gross - inss - irrf - other);
  if (net < 0) throw new Error('Os descontos superam o salário após os tributos. Revise os valores.');
  return { gross, inss, irrf, other, base: round(base), deduction: round(deduction), method: legal > 607.2 ? 'Deduções legais' : 'Desconto simplificado', reduction: round(reduction), fgts: round(gross * .08), net };
}

export function pj({ revenue, taxRate, costs, reserveRate }) {
  revenue = number(revenue, 'Faturamento', .01);
  taxRate = number(taxRate, 'Alíquota efetiva', 0, 100);
  costs = number(costs, 'Custos', 0, revenue);
  reserveRate = number(reserveRate, 'Reserva', 0, 100);
  const taxes = round(revenue * taxRate / 100);
  const reserve = round(revenue * reserveRate / 100);
  const net = round(revenue - taxes - costs - reserve);
  if (net < 0) throw new Error('Impostos, custos e reserva superam o faturamento. Ajuste os valores.');
  return { revenue, taxes, costs, reserve, net };
}

export function termination({ gross, days, thirteenthMonths, vacationMonths, accruedVacations, years, type, notice, fgtsBase }) {
  gross = number(gross, 'Salário', .01);
  days = number(days, 'Dias de saldo de salário', 0, 30, true);
  thirteenthMonths = number(thirteenthMonths, 'Avos de 13º', 0, 12, true);
  vacationMonths = number(vacationMonths, 'Avos de férias', 0, 12, true);
  accruedVacations = number(accruedVacations, 'Períodos de férias adquiridas', 0, 10, true);
  years = number(years, 'Anos completos', 0, 60, true);
  fgtsBase = number(fgtsBase, 'Base de depósitos para multa');
  if (!['dismissal', 'resignation', 'agreement', 'cause'].includes(type)) throw new Error('Selecione um tipo de desligamento válido.');
  if (!['paid', 'worked', 'waived', 'discount'].includes(notice)) throw new Error('Selecione um aviso válido.');
  if (type === 'resignation' && notice === 'paid') throw new Error('Pedido de demissão não gera aviso indenizado a receber.');
  if (type !== 'resignation' && notice === 'discount') throw new Error('Desconto de aviso está disponível apenas para pedido de demissão.');
  const balance = round(gross / 30 * days);
  const thirteenth = type === 'cause' ? 0 : round(gross / 12 * thirteenthMonths);
  const proportionalVacation = type === 'cause' ? 0 : round(gross / 12 * vacationMonths * 4 / 3);
  const accruedVacation = round(gross * accruedVacations * 4 / 3);
  const noticeDays = Math.min(90, 30 + years * 3);
  const noticePay = type !== 'cause' && notice === 'paid' ? round(gross / 30 * noticeDays * (type === 'agreement' ? .5 : 1)) : 0;
  const noticeDiscount = type === 'resignation' && notice === 'discount' ? gross : 0;
  const fine = round(fgtsBase * (type === 'dismissal' ? .4 : type === 'agreement' ? .2 : 0));
  const total = round(balance + thirteenth + proportionalVacation + accruedVacation + noticePay - noticeDiscount);
  return { balance, thirteenth, proportionalVacation, accruedVacation, noticePay, noticeDiscount, noticeDays, fine, total };
}

export function overtime({ gross, divisor, hours, premium }) {
  gross = number(gross, 'Salário', .01);
  divisor = number(divisor, 'Divisor mensal', 1, 744);
  hours = number(hours, 'Horas extras', 0, 744);
  premium = number(premium, 'Adicional', 50, 300);
  const hourly = gross / divisor;
  const extraHourly = hourly * (1 + premium / 100);
  return { hourly: round(hourly), extraHourly: round(extraHourly), hours, total: round(extraHourly * hours) };
}

function time(value, label) {
  if (!/^\d{2}:\d{2}$/.test(value)) throw new Error(`${label}: informe um horário válido.`);
  const [h, m] = value.split(':').map(Number);
  if (h > 23 || m > 59) throw new Error(`${label}: horário inválido.`);
  return h * 60 + m;
}

export function workday({ start, end, breakMinutes, expectedHours, nextDay }) {
  const first = time(start, 'Entrada'), last = time(end, 'Saída');
  breakMinutes = number(breakMinutes, 'Intervalo', 0, 1440, true);
  expectedHours = number(expectedHours, 'Jornada contratada', .01, 24);
  const duration = last - first + (nextDay ? 1440 : 0);
  if (duration <= 0 || duration > 1440) throw new Error('A saída deve ser posterior à entrada, em até 24 horas. Confira a opção de dia seguinte.');
  if (breakMinutes >= duration) throw new Error('O intervalo deve ser menor que o período entre entrada e saída.');
  const minutes = duration - breakMinutes;
  const extra = Math.max(0, minutes - expectedHours * 60);
  const missing = Math.max(0, expectedHours * 60 - minutes);
  const warnings = [];
  if (minutes > 360 && breakMinutes < 60) warnings.push('Para mais de 6h, o intervalo geral é de 1h; norma coletiva pode reduzir para 30min. Confira sua categoria.');
  if (minutes > 240 && minutes <= 360 && breakMinutes < 15) warnings.push('Jornadas acima de 4h e até 6h exigem intervalo de 15min.');
  if (extra > 120) warnings.push('A diferença excede o limite geral de 2h extras por dia. Há regimes especiais.');
  return { minutes, extra: Math.round(extra), missing: Math.round(missing), warnings };
}

export function formatMinutes(minutes) {
  return `${Math.floor(minutes / 60)}h${String(Math.round(minutes % 60)).padStart(2, '0')}`;
}

export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Informe uma data válida.');
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error('Informe uma data válida.');
  return date;
}

export function weeklyLimit(date) {
  parseDate(date);
  return date < '2026-12-16' ? 44 : date < '2027-12-16' ? 42 : 40;
}

export function schedule({ month, anchor, pattern, dailyHours, breakMinutes }) {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error('Selecione um mês válido.');
  const first = parseDate(`${month}-01`);
  const origin = parseDate(anchor);
  if (!['5x2', '6x1', '12x36'].includes(pattern)) throw new Error('Selecione uma escala válida.');
  dailyHours = number(dailyHours, 'Duração do turno', .01, 24);
  breakMinutes = number(breakMinutes, 'Intervalo', 0, dailyHours * 60 - 1, true);
  if (pattern === '12x36' && dailyHours !== 12) throw new Error('Na escala 12x36, o turno deve ter 12h de duração, incluindo intervalo.');
  const netMinutes = Math.round(dailyHours * 60) - breakMinutes;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cycle = pattern === '12x36' ? 2 : 7, working = pattern === '5x2' ? 5 : pattern === '6x1' ? 6 : 1;
  const days = [];
  for (let d = 1; d <= count; d++) {
    const date = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), d));
    const offset = Math.round((date - origin) / 86400000);
    const position = ((offset % cycle) + cycle) % cycle;
    days.push({ day: d, date: date.toISOString().slice(0, 10), work: position < working });
  }
  const shifts = days.filter(day => day.work).length;
  const weeklyMinutes = netMinutes * working * 7 / cycle;
  const warnings = [];
  const limit = Math.min(...days.map(day => weeklyLimit(day.date)));
  if (weeklyMinutes > limit * 60) warnings.push(`A média do ciclo ultrapassa o limite geral de ${limit}h aplicável em parte ou em todo este mês. Confira as datas da transição, compensações e a regra de sua categoria.`);
  if (pattern === '6x1' && days.some(day => day.date >= '2026-12-16')) warnings.push('6x1 é mostrado apenas para referência histórica ou planejamento contratual PJ. Desde 16/12/2026, não atende à regra geral CLT de dois descansos semanais. Não use como escala CLT aprovada.');
  if (month === '2026-12' || month === '2027-12') warnings.push(`Mês de transição: o limite geral muda em 16/12 para ${limit}h. O MVP não apura compensações ou horas extras da transição.`);
  if (pattern === '12x36') warnings.push('12x36 exige acordo individual escrito, convenção ou acordo coletivo. O calendário mostra a data de início de cada plantão, não aprova legalmente a escala.');
  if (netMinutes > 360 && breakMinutes < 60) warnings.push('Confira o intervalo: a regra geral acima de 6h é 1h, com hipóteses legais de redução.');
  return { days, shifts, restDays: count - shifts, totalMinutes: netMinutes * shifts, weeklyMinutes: Math.round(weeklyMinutes), limit, offset: first.getUTCDay(), warnings };
}
