import { IMAGE_LOADER, type ImageLoaderConfig } from '@angular/common';
import type { Provider } from '@angular/core';

const WIKIMEDIA_WIDTHS = [250, 330, 500, 960, 1280];
const WIKIMEDIA_THUMB =
  /^(https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/[^/]+\/thumb\/.+\/)\d+px-([^/]+)$/;

const LOCAL_IMAGES: Record<string, number[]> = {
  'images/hero-dining-room.webp': [500, 960, 1200],
};

export function luneImageLoader({ src, width }: ImageLoaderConfig): string {
  const wikimedia = WIKIMEDIA_THUMB.exec(src);
  if (wikimedia) {
    return `${wikimedia[1]}${pick(WIKIMEDIA_WIDTHS, width)}px-${wikimedia[2]}`;
  }

  const localWidths = LOCAL_IMAGES[src.replace(/^\//, '')];
  if (localWidths) {
    return `${src.replace(/\.\w+$/, '')}-${pick(localWidths, width)}.webp`;
  }

  return src;
}

function pick(widths: number[], wanted: number | undefined): number {
  const last = widths[widths.length - 1];
  if (!wanted) return last;
  return widths.find((width) => width >= wanted) ?? last;
}

export function provideImages(): Provider[] {
  return [{ provide: IMAGE_LOADER, useValue: luneImageLoader }];
}
