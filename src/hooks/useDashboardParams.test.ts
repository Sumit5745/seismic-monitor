import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDashboardParams } from './useDashboardParams';

describe('useDashboardParams', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('hydrates filters and sort state from URL search params', () => {
    window.history.replaceState(
      null,
      '',
      '/?minMag=4&q=Alaska&anomaly=shallow&sort=magnitude&dir=asc',
    );

    const { result } = renderHook(() => useDashboardParams());

    expect(result.current.filters).toEqual({
      minMagnitude: 4,
      regionQuery: 'Alaska',
      anomalyFilter: 'shallow',
    });
    expect(result.current.sort).toEqual({
      field: 'magnitude',
      direction: 'asc',
    });
  });

  it('updates and resets URL query string when state changes', () => {
    const { result } = renderHook(() => useDashboardParams());

    act(() => {
      result.current.setFilters({
        minMagnitude: 2.5,
        regionQuery: 'Japan',
        anomalyFilter: 'strong',
      });
    });

    expect(window.location.search).toContain('minMag=2.5');
    expect(window.location.search).toContain('q=Japan');
    expect(window.location.search).toContain('anomaly=strong');

    act(() => {
      result.current.resetParams();
    });

    expect(window.location.search).toBe('');
  });
});
