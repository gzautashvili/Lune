import { Component, inject, input, model } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { FloorPlan, type FloorPlanSpot } from '@shared/floor-plan/floor-plan';
import { RoomNow } from './room-now';

@Component({
  selector: 'app-room-panel',
  imports: [NgIcon, HlmAlertImports, FloorPlan],
  providers: [provideIcons({ lucideCircleAlert })],
  host: { class: 'contents' },
  template: `
    <section
      class="col-span-8 flex flex-col gap-4 rounded-xl border bg-card p-6"
      aria-labelledby="room-heading"
    >
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 id="room-heading" class="font-sans text-sm font-semibold">Room right now</h2>
        <ng-content select="app-room-legend" />
      </div>

      @if (room.failed()) {
        <div hlmAlert variant="destructive">
          <ng-icon name="lucideCircleAlert" aria-hidden="true" />
          <h3 hlmAlertTitle>The room couldn’t be loaded</h3>
          <p hlmAlertDescription>Reload the page to try again.</p>
        </div>
      } @else if (room.loaded()) {
        <app-floor-plan
          [tables]="spots()"
          [street]="room.street()"
          [(selectedId)]="selectedId"
          [selection]="selection()"
          [selectedState]="selectedState()"
          ariaLabel="Tables in the dining room right now"
        />
      } @else {
        <div class="aspect-[756/680] animate-pulse rounded-md bg-muted" aria-hidden="true"></div>
      }

      <ng-content />
    </section>
  `,
})
export class RoomPanel {
  protected readonly room = inject(RoomNow);

  readonly spots = input.required<FloorPlanSpot[]>();
  readonly selectedId = model<string | null>(null);
  readonly selection = input<'fill' | 'ring'>('fill');
  readonly selectedState = input('your table');
}
