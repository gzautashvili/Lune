import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideInfo } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { FloorPlan, type FloorPlanSpot } from '@shared/floor-plan/floor-plan';
import { RoomLegend } from '../room-legend';
import { RoomNow, type TableNow, hhmm } from '../room-now';
import { TableDetails } from './table-details';

@Component({
  selector: 'app-tables',
  imports: [DatePipe, NgIcon, HlmAlertImports, FloorPlan, RoomLegend, TableDetails],
  providers: [RoomNow, provideIcons({ lucideCircleAlert, lucideInfo })],
  templateUrl: './tables.html',
})
export default class Tables {
  protected readonly room = inject(RoomNow);

  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(
    () => this.room.rows().find((row) => row.table.id === this.selectedId()) ?? null,
  );

  protected readonly spots = computed(() => this.room.rows().map((row) => toSpot(row)));

  protected readonly summary = computed(() => {
    const rows = this.room.rows().filter((row) => row.table.isActive);
    const seated = rows.filter((row) => row.seated).length;
    const booked = rows.filter((row) => !row.seated && row.upcoming).length;
    return { seated, booked, free: rows.length - seated - booked };
  });
}

function toSpot({ table, seated, upcoming, next }: TableNow): FloorPlanSpot {
  const base = {
    tableId: table.id,
    number: table.number,
    seats: table.seats,
    positionX: table.positionX,
    positionY: table.positionY,
    pickable: true,
  };
  if (!table.isActive) {
    return {
      ...base,
      look: 'unavailable',
      state: 'closed',
      tag: { text: 'Closed', tone: 'muted' },
    };
  }
  if (seated) {
    return {
      ...base,
      look: 'seated',
      state: 'seated',
      tag: { text: `till ${hhmm(seated.endsAt)}`, tone: 'seated' },
    };
  }
  if (upcoming) {
    return {
      ...base,
      look: 'upcoming',
      state: `booked for ${upcoming.guests}`,
      tag: { text: `${hhmm(upcoming.startsAt)} · ${upcoming.guests}`, tone: 'upcoming' },
    };
  }
  return {
    ...base,
    look: 'free',
    state: next ? `free until ${hhmm(next.startsAt)}` : 'free for the rest of the day',
  };
}
