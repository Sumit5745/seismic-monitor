import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_FILTERS, DEFAULT_SORT } from '../config/seismic';
import { ANOMALY_FILTER, SORT_DIRECTION, SORT_FIELD } from '../constants';
import { isAnomalyFilter } from '../lib/queries';
import type {
  EventFilters,
  EventSort,
  SortDirection,
  SortField,
} from '../types/earthquake';

const VALID_SORT_FIELDS: ReadonlySet<string> = new Set(Object.values(SORT_FIELD));
const VALID_SORT_DIRECTIONS: ReadonlySet<string> = new Set(
  Object.values(SORT_DIRECTION),
);

function isSortField(value: string): value is SortField {
  return VALID_SORT_FIELDS.has(value);
}

function isSortDirection(value: string): value is SortDirection {
  return VALID_SORT_DIRECTIONS.has(value);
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
  const anomalyFilter = isAnomalyFilter(rawAnomaly)
    ? rawAnomaly
    : ANOMALY_FILTER.ALL;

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
  if (filters.anomalyFilter !== ANOMALY_FILTER.ALL) {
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
          ? prev.sort.direction === SORT_DIRECTION.DESC
            ? SORT_DIRECTION.ASC
            : SORT_DIRECTION.DESC
          : field === SORT_FIELD.PLACE
            ? SORT_DIRECTION.ASC
            : SORT_DIRECTION.DESC;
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
