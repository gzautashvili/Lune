import { describe, expect, it } from 'vitest';
import { luneImageLoader } from './image-loader';

const tartare =
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Classic_steak_tartare.jpg/960px-Classic_steak_tartare.jpg';

describe('luneImageLoader', () => {
  it('asks Wikimedia for the smallest standard thumbnail that is wide enough', () => {
    expect(luneImageLoader({ src: tartare, width: 300 })).toBe(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Classic_steak_tartare.jpg/330px-Classic_steak_tartare.jpg',
    );
    expect(luneImageLoader({ src: tartare, width: 4000 })).toContain('/1280px-');
    expect(luneImageLoader({ src: tartare })).toContain('/1280px-');
  });

  it('serves resized WebP copies of local images', () => {
    expect(luneImageLoader({ src: 'images/hero-dining-room.webp', width: 640 })).toBe(
      'images/hero-dining-room-960.webp',
    );
    expect(luneImageLoader({ src: 'images/hero-dining-room.webp', width: 2400 })).toBe(
      'images/hero-dining-room-1200.webp',
    );
  });

  it('leaves other images untouched', () => {
    expect(luneImageLoader({ src: 'https://example.com/dish.jpg', width: 500 })).toBe(
      'https://example.com/dish.jpg',
    );
    expect(luneImageLoader({ src: '/floor-plan/plant.svg', width: 32 })).toBe(
      '/floor-plan/plant.svg',
    );
  });
});
