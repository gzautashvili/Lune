import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-home',
  imports: [RouterLink, HlmButton],
  template: `
    <section class="mx-auto max-w-7xl px-4 py-20 lg:px-8">
      <p class="text-xs font-semibold tracking-widest text-wine uppercase">
        French bistro · Old Tbilisi
      </p>
      <h1 class="mt-4 max-w-2xl text-5xl leading-tight">
        A little corner of Paris, under the Tbilisi moon.
      </h1>
      <div class="mt-8 flex gap-3">
        <a hlmBtn size="lg" routerLink="/book">Book a table</a>
        <a hlmBtn size="lg" variant="outline" routerLink="/menu">See the menu</a>
      </div>
    </section>
  `,
})
export default class Home {}
