import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { EarthquakeEvent } from '../types/earthquake';
import { EventTable } from './EventTable';

function buildEvents(count: number): EarthquakeEvent[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `ev-${idx + 1}`,
    magnitude: Number((1.5 + (idx % 5) * 0.8).toFixed(1)),
    place: `${idx + 1} km NW of Anchorage, Alaska`,
    region: 'Alaska',
    time: 1_700_000_000_000 - idx * 60_000,
    updated: 1_700_000_010_000 - idx * 60_000,
    url: `https://earthquake.usgs.gov/earthquakes/eventpage/ev-${idx + 1}`,
    felt: idx === 0 ? 12 : null,
    tsunami: false,
    usgsAlert: null,
    status: 'reviewed',
    significance: 100 + idx,
    magType: 'ml',
    longitude: -149.9,
    latitude: 61.2,
    depthKm: 12.5 + idx,
  }));
}

describe('EventTable', () => {
  it('renders paginated slices, navigates pages, and exposes aria-sort state', () => {
    const events = buildEvents(20);
    const onSortChange = vi.fn();

    render(
      <EventTable
        events={events}
        anomalyMap={{}}
        sort={{ field: 'time', direction: 'desc' }}
        focusedEventId={null}
        focusTrigger={0}
        onSelectEvent={vi.fn()}
        onSortChange={onSortChange}
        onResetFilters={vi.fn()}
      />,
    );

    expect(screen.getByText(/Showing 1–15 of 20 events/i)).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();

    const timeHeader = screen.getByRole('columnheader', { name: /Time/i });
    expect(timeHeader).toHaveAttribute('aria-sort', 'descending');

    fireEvent.click(screen.getByRole('button', { name: /Next page/i }));
    expect(screen.getByText(/Showing 16–20 of 20 events/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Mag$/i }));
    expect(onSortChange).toHaveBeenCalledWith('magnitude');
  });

  it('opens inspector for focused event and closes on Escape key', () => {
    const events = buildEvents(3);
    const onSelectEvent = vi.fn();

    render(
      <EventTable
        events={events}
        anomalyMap={{ 'ev-1': ['strong'] }}
        sort={{ field: 'time', direction: 'desc' }}
        focusedEventId="ev-1"
        focusTrigger={0}
        onSelectEvent={onSelectEvent}
        onSortChange={vi.fn()}
        onResetFilters={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('region', { name: /Selected earthquake details/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/12 felt/i)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onSelectEvent).toHaveBeenCalledWith(null);
  });

  it('renders empty state with filter reset action when no events match', () => {
    const onResetFilters = vi.fn();

    render(
      <EventTable
        events={[]}
        anomalyMap={{}}
        sort={{ field: 'time', direction: 'desc' }}
        focusedEventId={null}
        focusTrigger={0}
        onSelectEvent={vi.fn()}
        onSortChange={vi.fn()}
        onResetFilters={onResetFilters}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });
});
