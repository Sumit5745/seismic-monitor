import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Filters } from './Filters';

describe('Filters', () => {
  it('updates region search, magnitude preset, anomaly filter, and resets cleanly', () => {
    const onChange = vi.fn();
    const onReset = vi.fn();

    render(
      <Filters
        filters={{ minMagnitude: 2.5, regionQuery: 'Chile', anomalyFilter: 'all' }}
        matchedCount={8}
        totalCount={120}
        onChange={onChange}
        onReset={onReset}
      />,
    );

    expect(screen.getByText('8 / 120')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search region or place/i), {
      target: { value: 'Japan' },
    });
    expect(onChange).toHaveBeenCalledWith({
      minMagnitude: 2.5,
      regionQuery: 'Japan',
      anomalyFilter: 'all',
    });

    fireEvent.click(screen.getByRole('button', { name: 'M 4.0+' }));
    expect(onChange).toHaveBeenCalledWith({
      minMagnitude: 4.0,
      regionQuery: 'Chile',
      anomalyFilter: 'all',
    });

    fireEvent.change(screen.getByLabelText(/Filter by anomaly type/i), {
      target: { value: 'tsunami' },
    });
    expect(onChange).toHaveBeenCalledWith({
      minMagnitude: 2.5,
      regionQuery: 'Chile',
      anomalyFilter: 'tsunami',
    });

    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
