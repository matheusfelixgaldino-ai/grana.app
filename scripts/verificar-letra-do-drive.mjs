// Regressão da issue #2: `npm test` precisa passar com a pasta aberta como `c:\...` e como `C:\...`.
// Com o drive em minúscula (padrão do terminal do VS Code), o Node carregava duas cópias do Vitest.
// Só existe no Windows; em outros sistemas, não há o que verificar.
import { spawnSync } from 'node:child_process';

if (process.platform !== 'win32') {
  console.log('Sem letra de drive neste sistema: nada a verificar.');
  process.exit(0);
}

// Um teste simples e um de componente, que usa os matchers do jest-dom (a segunda porta de entrada do problema).
const ALVOS = 'tests/lib/datas.test.ts tests/components/SeloEstado.test.tsx';
const pasta = process.cwd();
let falhou = false;
for (const letra of [pasta[0].toLowerCase(), pasta[0].toUpperCase()]) {
  const cwd = letra + pasta.slice(1);
  const r = spawnSync(`npm test -- ${ALVOS}`, { cwd, shell: true, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  console.log(`${cwd}: ${r.status === 0 ? 'passou' : 'FALHOU'}`);
  if (r.status !== 0) {
    falhou = true;
    console.log(`${r.stdout}${r.stderr}`.split('\n').slice(0, 25).join('\n'));
  }
}
process.exit(falhou ? 1 : 0);
