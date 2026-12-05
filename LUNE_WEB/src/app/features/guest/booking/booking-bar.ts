import { Component, input } from '@angular/core';

@Component({
  selector: 'app-booking-bar',
  host: {
    class:
      'sticky bottom-0 z-20 -mx-4 flex flex-col gap-3 border-t bg-card px-4 pt-3 pb-4 md:-mx-8 md:px-8 lg:hidden',
  },
  template: `
    <p class="text-xs leading-4 text-muted-foreground">{{ text() }}</p>
    <ng-content />
  `,
})
export class BookingBar {
  readonly text = input('');
}
