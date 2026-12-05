import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideCompass } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, NgIcon, HlmButton],
  providers: [provideIcons({ lucideArrowLeft, lucideCompass })],
  template: `
    <div
      class="page-container flex flex-col items-center gap-6 pt-28 pb-16 text-center md:pt-30 md:pb-40"
    >
      <span
        class="flex size-18 items-center justify-center rounded-full bg-muted text-brass"
        aria-hidden="true"
      >
        <ng-icon name="lucideCompass" size="32" class="text-[32px]" />
      </span>

      <div class="flex flex-col items-center gap-3">
        <p class="eyebrow">404 · Page not found</p>
        <h1
          class="text-[2rem] leading-10 text-balance md:text-[3.5rem] md:leading-15 md:tracking-[-1px]"
        >
          This page isn’t on the menu
        </h1>
        <p class="text-base leading-6 text-pretty text-muted-foreground md:text-lg md:leading-7">
          The link may be old or mistyped. Everything else is where you left it.
        </p>
      </div>

      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <a hlmBtn size="lg" routerLink="/" class="px-8">
          <ng-icon name="lucideArrowLeft" aria-hidden="true" />
          Back to home
        </a>
        <a hlmBtn size="lg" variant="outline" routerLink="/menu" class="px-8">See the menu</a>
      </div>

      <p class="flex items-center gap-1 text-sm leading-5 text-muted-foreground">
        <span class="hidden sm:inline">Looking for your booking?</span>
        <a hlmBtn variant="link" size="sm" routerLink="/my-booking">
          <span class="sm:hidden">Find my booking with the code</span>
          <span class="hidden sm:inline">Find it with your code</span>
        </a>
      </p>
    </div>
  `,
})
export default class NotFound {}
