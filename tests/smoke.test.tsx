import { render, screen } from '@testing-library/react';
import { it, expect } from 'vitest';

it('renderiza no jsdom', () => {
  render(<p>oi</p>);
  expect(screen.getByText('oi')).toBeInTheDocument();
});
