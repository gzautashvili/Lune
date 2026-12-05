import { Component, input } from '@angular/core';

@Component({
  selector: 'app-change-eyebrow',
  host: { class: 'eyebrow block' },
  template: `
    <span class="lg:hidden">Change {{ code() }} · Step {{ step() }} of 2</span>
    <span class="hidden lg:inline">Change booking · {{ code() }}</span>
  `,
})
export class ChangeEyebrow {
  readonly code = input.required<string>();
  readonly step = input.required<number>();
}
