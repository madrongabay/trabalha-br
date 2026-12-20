import test from 'node:test';
import assert from 'node:assert/strict';
import { inss2026, salary, pj, termination, overtime, workday, schedule, parseDate, weeklyLimit } from '../public/calculations.js';

test('INSS é progressivo nas faixas e respeita o teto de 2026', () => {
  assert.equal(inss2026(1621), 121.58);
  assert.equal(inss2026(2902.84), 236.94);
  assert.equal(inss2026(4354.27), 411.11);
  assert.equal(inss2026(8475.55), 988.09);
  assert.equal(inss2026(20000), 988.09);
  assert.equal(inss2026(0), 0);
});
test('salário até R$ 5.000 tem IR zerado; FGTS não é desconto', () => {
  const result = salary({ gross: 3500 });
  assert.equal(result.inss, 308.6);
  assert.equal(result.irrf, 0);
  assert.equal(result.net, 3191.4);
  assert.equal(result.fgts, 280);
  assert.equal(salary({ gross: 5000 }).irrf, 0);
});
test('IR usa redutor sobre rendimento bruto e deduções sem acumular', () => {
  const result = salary({ gross: 6000 });
  assert.equal(result.inss, 641.51);
  assert.equal(result.base, 5358.49);
  assert.equal(result.method, 'Deduções legais');
  assert.equal(result.reduction, 179.75);
  assert.equal(result.irrf, 385.1);
  assert.equal(result.net, 4973.39);
  const dependents = salary({ gross: 6000, dependents: 2 });
  assert.equal(dependents.base, 4979.31);
  assert.ok(dependents.irrf < result.irrf);
  assert.equal(salary({ gross: 7350.01 }).reduction, 0);
});
test('outros descontos não reduzem a base do IR; dados inválidos são recusados', () => {
  assert.equal(salary({ gross: 8000, other: 100 }).irrf, salary({ gross: 8000 }).irrf);
  for (const gross of ['', -1, Infinity, NaN, 'abc']) assert.throws(() => salary({ gross }));
  assert.throws(() => salary({ gross: 3000, dependents: .5 }));
  assert.throws(() => salary({ gross: 3000, other: 3000 }), /superam/);
});
test('PJ desconta alíquota, custos e reserva informados sem presumir direitos CLT', () => {
  assert.deepEqual(pj({ revenue: 8000, taxRate: 6, costs: 500, reserveRate: 20 }), { revenue: 8000, taxes: 480, costs: 500, reserve: 1600, net: 5420 });
  assert.throws(() => pj({ revenue: 1000, taxRate: 50, costs: 700, reserveRate: 0 }), /superam/);
  assert.throws(() => pj({ revenue: 1000, taxRate: 101, costs: 0, reserveRate: 0 }));
});
const terminationInput = { gross: 3000, days: 15, thirteenthMonths: 6, vacationMonths: 6, accruedVacations: 1, years: 2, type: 'dismissal', notice: 'paid', fgtsBase: 10000 };
test('rescisão usa avos explícitos e separa multa FGTS das verbas brutas', () => {
  const result = termination(terminationInput);
  assert.equal(result.balance, 1500);
  assert.equal(result.thirteenth, 1500);
  assert.equal(result.proportionalVacation, 2000);
  assert.equal(result.accruedVacation, 4000);
  assert.equal(result.noticeDays, 36);
  assert.equal(result.noticePay, 3600);
  assert.equal(result.total, 12600);
  assert.equal(result.fine, 4000);
  assert.equal(termination({ ...terminationInput, years: 50 }).noticeDays, 90);
});
test('acordo, pedido de demissão e justa causa têm direitos distintos', () => {
  const agreement = termination({ ...terminationInput, type: 'agreement' });
  assert.equal(agreement.noticePay, 1800);
  assert.equal(agreement.fine, 2000);
  const resignation = termination({ ...terminationInput, type: 'resignation', notice: 'discount' });
  assert.equal(resignation.noticePay, 0);
  assert.equal(resignation.noticeDiscount, 3000);
  assert.equal(resignation.fine, 0);
  const cause = termination({ ...terminationInput, type: 'cause' });
  assert.equal(cause.thirteenth, 0);
  assert.equal(cause.proportionalVacation, 0);
  assert.equal(cause.noticePay, 0);
  assert.equal(cause.total, 5500);
  assert.throws(() => termination({ ...terminationInput, type: 'resignation' }), /Pedido/);
  assert.throws(() => termination({ ...terminationInput, thirteenthMonths: 13 }));
});
test('horas extras mantêm precisão antes do total e aceitam horas fracionárias', () => {
  const result = overtime({ gross: 3500, divisor: 220, hours: 10.5, premium: 50 });
  assert.equal(result.hourly, 15.91);
  assert.equal(result.extraHourly, 23.86);
  assert.equal(result.total, 250.57);
  assert.throws(() => overtime({ gross: 3500, divisor: 0, hours: 10, premium: 50 }));
  assert.throws(() => overtime({ gross: 3500, divisor: 220, hours: 10, premium: 40 }));
});
test('jornada desconta intervalo e considera explicitamente a virada de dia', () => {
  const standard = workday({ start: '08:00', end: '17:00', breakMinutes: 60, expectedHours: 8, nextDay: false });
  assert.equal(standard.minutes, 480);
  assert.equal(standard.extra, 0);
  const overnight = workday({ start: '22:00', end: '06:00', breakMinutes: 30, expectedHours: 7, nextDay: true });
  assert.equal(overnight.minutes, 450);
  assert.equal(overnight.extra, 30);
  assert.ok(overnight.warnings.length);
  assert.throws(() => workday({ start: '22:00', end: '06:00', breakMinutes: 30, expectedHours: 7, nextDay: false }));
  assert.throws(() => workday({ start: '25:00', end: '06:00', breakMinutes: 0, expectedHours: 8 }));
  assert.throws(() => workday({ start: '08:00', end: '09:00', breakMinutes: 60, expectedHours: 8 }));
});
test('escala 5x2 mantém o ciclo entre meses e não confunde dia da semana', () => {
  const result = schedule({ month: '2026-02', anchor: '2026-01-26', pattern: '5x2', dailyHours: 9, breakMinutes: 60 });
  assert.equal(result.days.length, 28);
  assert.equal(result.days[0].work, false);
  assert.equal(result.days[1].work, true);
  assert.equal(result.shifts, 20);
  assert.equal(result.totalMinutes, 9600);
  assert.equal(result.weeklyMinutes, 2400);
  const reverse = schedule({ month: '2026-02', anchor: '2026-02-02', pattern: '5x2', dailyHours: 9, breakMinutes: 60 });
  assert.deepEqual(reverse.days, result.days);
});
test('12x36 alterna plantões e contabiliza as horas líquidas', () => {
  const result = schedule({ month: '2026-12', anchor: '2026-12-01', pattern: '12x36', dailyHours: 12, breakMinutes: 60 });
  assert.equal(result.shifts, 16);
  assert.equal(result.restDays, 15);
  assert.equal(result.totalMinutes, 10560);
  assert.equal(result.days[1].work, false);
  assert.ok(result.warnings.some(value => value.includes('acordo')));
  assert.throws(() => schedule({ month: '2026-12', anchor: '2026-12-01', pattern: '12x36', dailyHours: 9, breakMinutes: 60 }));
});
test('6x1 histórica alerta sobre 48h e suporta turno de 7h20 líquidas', () => {
  const params = { month: '2026-11', anchor: '2026-11-01', pattern: '6x1', dailyHours: 9, breakMinutes: 60 };
  assert.ok(schedule(params).warnings.some(value => value.includes('44h')));
  assert.equal(schedule({ ...params, dailyHours: 8.333333 }).weeklyMinutes, 2640);
  assert.equal(schedule({ ...params, dailyHours: 8.333333 }).warnings.length, 0);
});
test('transição de jornada respeita limites e datas e alerta sobre 6x1 atual', () => {
  assert.equal(weeklyLimit('2026-12-15'), 44);
  assert.equal(weeklyLimit('2026-12-16'), 42);
  assert.equal(weeklyLimit('2027-12-15'), 42);
  assert.equal(weeklyLimit('2027-12-16'), 40);
  const params = { month: '2027-01', anchor: '2027-01-01', pattern: '6x1', dailyHours: 8, breakMinutes: 60 };
  const result = schedule(params);
  assert.equal(result.weeklyMinutes, 2520);
  assert.equal(result.limit, 42);
  assert.ok(result.warnings.some(value => value.includes('dois descansos')));
  assert.ok(schedule({ ...params, month: '2028-01' }).warnings.some(value => value.includes('40h')));
  assert.ok(schedule({ ...params, month: '2026-12' }).warnings.some(value => value.includes('Mês de transição')));
});
test('datas inválidas não normalizam silenciosamente e ano bissexto funciona', () => {
  assert.throws(() => parseDate('2026-02-30'));
  assert.throws(() => parseDate('2026-13-01'));
  assert.equal(schedule({ month: '2028-02', anchor: '2028-02-01', pattern: '5x2', dailyHours: 9, breakMinutes: 60 }).days.length, 29);
});
