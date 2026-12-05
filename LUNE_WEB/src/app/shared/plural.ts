import { Pipe, type PipeTransform } from '@angular/core';

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

@Pipe({ name: 'plural' })
export class PluralPipe implements PipeTransform {
  transform(count: number, one: string, many?: string): string {
    return plural(count, one, many);
  }
}
