// Inicia o Vitest com os caminhos na caixa real do disco (`C:\dev`, e não `c:\dev` nem `C:\DEV`).
//
// No Windows, abrir a pasta como `c:\...` (padrão do terminal do VS Code) faz o Node carregar duas cópias do
// Vitest, porque ele guarda módulos por URL e `file:///c:/` é diferente de `file:///C:/`. Aí toda a suíte falha
// com "failed to find the current suite". O nome da pasta em outra caixa duplica o React do mesmo jeito.
// Ver docs/issues/flaky-vitest-current-suite.md.
//
// Os argumentos passam direto: `npm test -- tests/lib --reporter=dot`.
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, parse } from 'node:path';
import { pathToFileURL } from 'node:url';

const pasta = realpathSync.native(process.cwd());
if (pasta !== process.cwd()) {
  // Trocar só a caixa não tem efeito no Windows: é preciso sair da pasta e voltar.
  process.chdir(parse(pasta).root);
  process.chdir(pasta);
}

const pacote = createRequire(import.meta.url).resolve('vitest/package.json');
const entrada = realpathSync.native(join(dirname(pacote), 'vitest.mjs'));
process.argv[1] = entrada;
await import(pathToFileURL(entrada).href);
