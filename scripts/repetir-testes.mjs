// Roda a suíte N vezes seguidas e conta as falhas. Funciona no cmd, no PowerShell, no Git Bash e no Linux.
//
//   npm run test:repetir                      20 execuções de `npm test`
//   npm run test:repetir -- 5                 5 execuções
//   npm run test:repetir -- 5 --npx           usa `npx vitest run` em vez de `npm test`
//   npm run test:repetir -- 5 tests/lib       só parte da suíte
//
// Sai com código 1 se alguma execução falhar. No Windows, a letra do drive da pasta atual importa (issue #2),
// por isso ela aparece no cabeçalho.
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const npx = args.includes('--npx');
const resto = args.filter((a) => a !== '--npx');
const vezes = /^\d+$/.test(resto[0] ?? '') ? Number(resto.shift()) : 20;
if (vezes < 1) {
  console.error('Use 1 ou mais execuções.');
  process.exit(2);
}

const comando = [npx ? 'npx vitest run' : 'npm test --', ...resto.map((a) => JSON.stringify(a))].join(' ');
const contagem = { verde: 0, 'sem suíte (issue #2)': 0, 'outra falha': 0 };
console.log(`Node ${process.version} · ${process.platform} · pasta ${process.cwd()}\n${vezes}× ${comando}`);

for (let i = 1; i <= vezes; i++) {
  const inicio = performance.now();
  const r = spawnSync(comando, { shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, NO_COLOR: '1' } });
  const saida = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const tipo = r.status === 0 ? 'verde' : saida.includes('failed to find the current suite') ? 'sem suíte (issue #2)' : 'outra falha';
  contagem[tipo]++;
  console.log(`${String(i).padStart(3)}/${vezes} ${tipo} ${((performance.now() - inicio) / 1000).toFixed(1)}s`);
  if (r.error) console.log(r.error.message);
  if (tipo === 'outra falha') console.log(saida.split('\n').slice(-40).join('\n'));
}

console.log(Object.entries(contagem).map(([tipo, n]) => `${tipo}: ${n}`).join(' · '));
process.exit(contagem.verde === vezes ? 0 : 1);
