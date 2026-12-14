import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { DesfazerProvider } from '@/components/Desfazer';

/** Renderiza com os provedores que o layout do app oferece. */
export function renderNoApp(ui: ReactElement) {
  return render(<DesfazerProvider>{ui}</DesfazerProvider>);
}
