import { useCallback, useEffect, useState } from 'react';
import {
  isAnomalyFilter,
  type EventFilters,
  type EventSort,
  type SortDirection,
  type SortField,
} from '../lib/seismic';

const DEFAULT_FILTERS: EventFilters = {
  minMagnitude: 0,
  regionQuery: '',
  anomalyFilter: 'all',
};

const DEFAULT_SORT: EventSort = {
  field: 'time',
  direction: 'desc',
};

function isSortField(value: string): value is SortField {
  return (
    value === 'time' ||
    value === 'magnitude' ||
    value === 'depth' ||
    value === 'place'
  );
}

function isSortDirection(value: string): value is SortDirection {
  return value === 'asc' || value === 'desc';
}

function readParamsFromUrl(): { filters: EventFilters; sort: EventSort } {
  if (typeof window === 'undefined') {
    return { filters: DEFAULT_FILTERS, sort: DEFAULT_SORT };
  }

  const params = new URLSearchParams(window.location.search);
  const rawMag = Number(params.get('minMag'));
  const minMagnitude =
    Number.isFinite(rawMag) && rawMag >= 0 && rawMag <= 10 ? rawMag : 0;
  const regionQuery = params.get('q') ?? '';
  const rawAnomaly = params.get('anomaly') ?? '';
  const anomalyFilter = isAnomalyFilter(rawAnomaly) ? rawAnomaly : 'all';

  const rawField = params.get('sort') ?? '';
  const rawDir = params.get('dir') ?? '';
  const field = isSortField(rawField) ? rawField : DEFAULT_SORT.field;
  const direction = isSortDirection(rawDir) ? rawDir : DEFAULT_SORT.direction;

  return {
    filters: { minMagnitude, regionQuery, anomalyFilter },
    sort: { field, direction },
  };
}

function writeParamsToUrl(filters: EventFilters, sort: EventSort): void {
  if (typeof window === 'undefined') {
    return;
  }

  const params = new URLSearchParams();
  if (filters.minMagnitude > 0) {
    params.set('minMag', String(filters.minMagnitude));
  }
  if (filters.regionQuery.trim().length > 0) {
    params.set('q', filters.regionQuery);
  }
  if (filters.anomalyFilter !== 'all') {
    params.set('anomaly', filters.anomalyFilter);
  }
  if (sort.field !== DEFAULT_SORT.field) {
    params.set('sort', sort.field);
  }
  if (sort.direction !== DEFAULT_SORT.direction) {
    params.set('dir', sort.direction);
  }

  const serialized = params.toString();
  const nextUrl = serialized
    ? `${window.location.pathname}?${serialized}${window.location.hash}`
    : `${window.location.pathname}${window.location.hash}`;

  window.history.replaceState(null, '', nextUrl);
}

export function useDashboardParams() {
  const [state, setState] = useState(readParamsFromUrl);

  useEffect(() => {
    writeParamsToUrl(state.filters, state.sort);
  }, [state.filters, state.sort]);

  useEffect(() => {
    const onPopState = () => {
      setState(readParamsFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setFilters = useCallback(
    (updater: EventFilters | ((prev: EventFilters) => EventFilters)) => {
      setState((prev) => ({
        ...prev,
        filters:
          typeof updater === 'function' ? updater(prev.filters) : updater,
      }));
    },
    [],
  );

  const toggleSort = useCallback((field: SortField) => {
    setState((prev) => {
      const nextDirection: SortDirection =
        prev.sort.field === field
          ? prev.sort.direction === 'desc'
            ? 'asc'
            : 'desc'
          : field === 'place'
            ? 'asc'
            : 'desc';
      return {
        ...prev,
        sort: { field, direction: nextDirection },
      };
    });
  }, []);

  const resetParams = useCallback(() => {
    setState({ filters: DEFAULT_FILTERS, sort: DEFAULT_SORT });
  }, []);

  return {
    filters: state.filters,
    sort: state.sort,
    setFilters,
    toggleSort,
    resetParams,
  };
}
