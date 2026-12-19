// Regressão da issue #2: no Windows, `npm test` precisa passar com a pasta escrita em qualquer caixa.
// Com `c:\...` (padrão do terminal do VS Code), o Node carregava duas cópias do Vitest; com o nome da pasta em
// outra caixa (`C:\DEV`), duas cópias do React. Em outros sistemas, não há o que verificar.
import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';

if (process.platform !== 'win32') {
  console.log('Só o Windows aceita o mesmo caminho em caixas diferentes: nada a verificar.');
  process.exit(0);
}

// Um teste simples e um de componente, que usa os matchers do jest-dom (a segunda porta de entrada do problema).
const ALVOS = ['tests/lib/datas.test.ts', 'tests/components/SeloEstado.test.tsx'];
const sumiram = ALVOS.filter((alvo) => !existsSync(alvo));
if (sumiram.length > 0) {
  // Sem isto, o Vitest rodaria só os que existem, e a verificação passaria sem cobrir os dois casos.
  console.error(`Arquivo não encontrado: ${sumiram.join(', ')}. Atualize a lista ALVOS.`);
  process.exit(1);
}
const pasta = realpathSync.native(process.cwd());
const resto = pasta.slice(1);
const casos = [pasta, pasta[0].toLowerCase() + resto, pasta[0] + resto.toUpperCase(), pasta[0].toLowerCase() + resto.toUpperCase()];
let falhou = false;
for (const cwd of casos) {
  const r = spawnSync(`npm test -- ${ALVOS.join(' ')}`, { cwd, shell: true, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  console.log(`${cwd}: ${r.status === 0 ? 'passou' : 'FALHOU'}`);
  if (r.status !== 0) {
    falhou = true;
    console.log(`${r.stdout}${r.stderr}`.split('\n').slice(0, 25).join('\n'));
  }
}
process.exit(falhou ? 1 : 0);
