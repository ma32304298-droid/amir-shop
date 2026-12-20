import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders an accessible Arabic label and handles clicks', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>تأكيد الطلب</Button>);

    const button = screen.getByRole('button', { name: 'تأكيد الطلب' });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not fire clicks while disabled', () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        ادفع الآن
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'ادفع الآن' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
