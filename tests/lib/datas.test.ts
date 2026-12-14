import { it, expect } from 'vitest';
import { hojeLocal, diasRestantesNoMes, somarDias, mesDe, ultimoDiaDoMes, formatarDataCurta } from '@/lib/datas';

it('hojeLocal não vira o dia pelo UTC', () => {
  expect(hojeLocal(new Date('2026-12-08T23:30:00-03:00'))).toBe('2026-12-08');
  expect(hojeLocal(new Date('2026-12-09T00:10:00-03:00'))).toBe('2026-12-09');
});

it('diasRestantesNoMes conta hoje', () => {
  expect(diasRestantesNoMes('2026-12-08')).toBe(24);
  expect(diasRestantesNoMes('2026-12-31')).toBe(1);
  expect(diasRestantesNoMes('2028-02-01')).toBe(29);
  expect(diasRestantesNoMes('2026-02-28')).toBe(1);
});

it('somarDias, mesDe, ultimoDiaDoMes e formatarDataCurta', () => {
  expect(somarDias('2026-12-08', -29)).toBe('2026-11-09');
  expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
  expect(mesDe('2026-12-08')).toBe('2026-12');
  expect(ultimoDiaDoMes('2026-11-15')).toBe('2026-11-30');
  expect(formatarDataCurta('2026-12-31')).toBe('31/12');
});
