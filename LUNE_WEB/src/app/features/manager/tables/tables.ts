import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal, untracked } from '@angular/core';
import {
  FormField,
  type FieldTree,
  type ValidationError,
  form,
  max,
  min,
  required,
  submit,
} from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCircleAlert, lucideInfo, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { firstValueFrom } from 'rxjs';
import type { TableRequest, TableResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { FloorPlan, type FloorPlanMove, type FloorPlanSpot } from '@shared/floor-plan/floor-plan';
import { tableSize } from '@shared/floor-plan/floor-plan-table';

const NEW_ID = 'new';
const CELL = 36;

interface TableModel {
  number: number;
  seats: number;
  positionX: number;
  positionY: number;
  isActive: boolean;
}

@Component({
  selector: 'app-manager-tables',
  imports: [
    FormField,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmSwitch,
    FloorPlan,
  ],
  providers: [provideIcons({ lucideCheck, lucideCircleAlert, lucideInfo, lucidePlus })],
  templateUrl: './tables.html',
})
export default class Tables {
  private readonly http = inject(HttpClient);
  private readonly restaurant = inject(RestaurantService);

  protected readonly street = computed(
    () => this.restaurant.addressLines()?.street.replace(/^\d+\s+/, '') ?? null,
  );

  protected readonly tables = httpResource<TableResponse[]>(() => '/api/tables');
  private readonly list = computed(() => (this.tables.hasValue() ? this.tables.value() : []));

  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(
    () => this.list().find((t) => t.id === this.selectedId()) ?? null,
  );
  protected readonly isNew = computed(() => this.selectedId() === NEW_ID);
  protected readonly hasPanel = computed(() => this.isNew() || !!this.selected());

  private readonly model = linkedSignal<string | null, TableModel>({
    source: this.selectedId,
    computation: (id) =>
      untracked(() => {
        const table = this.list().find((t) => t.id === id);
        return table
          ? {
              number: table.number,
              seats: table.seats,
              positionX: table.positionX,
              positionY: table.positionY,
              isActive: table.isActive,
            }
          : this.newTable();
      }),
  });

  protected readonly tableForm = form(this.model, (path) => {
    required(path.number, { message: 'Enter a number.' });
    min(path.number, 1, { message: 'Use 1 or more.' });
    required(path.seats, { message: 'Enter the seats.' });
    min(path.seats, 1, { message: 'Use 1 or more.' });
    max(path.seats, 20, { message: 'Use 20 or less.' });
    for (const position of [path.positionX, path.positionY]) {
      required(position, { message: 'Enter a cell.' });
      min(position, 0, { message: 'Use 0 – 20.' });
      max(position, 20, { message: 'Use 0 – 20.' });
    }
  });

  protected readonly problem = signal<string | null>(null);

  protected readonly summary = computed(() => {
    const tables = this.list();
    const seats = tables.reduce((sum, t) => sum + t.seats, 0);
    return `${tables.length} ${tables.length === 1 ? 'table' : 'tables'} · ${seats} seats`;
  });

  protected readonly spots = computed<FloorPlanSpot[]>(() => {
    const id = this.selectedId();
    const m = this.model();
    const draft = (table: TableResponse): FloorPlanSpot => {
      const editing = table.id === id;
      const source = editing ? { ...table, ...validDraft(m, table) } : table;
      return {
        tableId: table.id,
        number: source.number,
        seats: source.seats,
        positionX: source.positionX,
        positionY: source.positionY,
        look: source.isActive ? 'free' : 'unavailable',
        state: source.isActive ? 'open · click to edit' : 'closed · click to edit',
        pickable: true,
        tag: editing
          ? { text: `X ${source.positionX} · Y ${source.positionY} · drag to move`, tone: 'dark' }
          : null,
      };
    };
    const spots = this.list().map(draft);
    if (id === NEW_ID) spots.push(draft({ id: NEW_ID, ...this.newTable() }));
    return spots;
  });

  protected select(id: string | null): void {
    if (id === null || id === NEW_ID) return;
    if (id === this.selectedId()) return;
    this.problem.set(null);
    this.selectedId.set(id);
  }

  protected addTable(): void {
    this.problem.set(null);
    if (this.isNew()) {
      this.tableForm().reset(this.newTable());
      return;
    }
    this.selectedId.set(NEW_ID);
  }

  protected moveTable(move: FloorPlanMove): void {
    if (move.tableId !== this.selectedId()) return;
    for (const key of ['positionX', 'positionY'] as const) {
      const field = this.tableForm[key]();
      if (field.value() !== move[key]) {
        field.value.set(move[key]);
        field.markAsDirty();
      }
    }
  }

  protected setActive(on: boolean): void {
    this.tableForm.isActive().value.set(on);
    this.tableForm.isActive().markAsDirty();
  }

  protected cancel(): void {
    this.problem.set(null);
    if (this.isNew()) {
      this.selectedId.set(null);
      return;
    }
    const table = this.selected();
    if (table) this.tableForm().reset({ ...table });
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.problem.set(null);
    await submit(this.tableForm, async (f) => {
      const m = f().value();
      const table = this.selected();
      const request: TableRequest = {
        number: m.number,
        seats: m.seats,
        positionX: m.positionX,
        positionY: m.positionY,
      };
      try {
        let id = table?.id;
        if (id) {
          await firstValueFrom(this.http.put(`/api/tables/${id}`, request));
        } else {
          id = await firstValueFrom(this.http.post<string>('/api/tables', request));
        }
        const activeChanged = table ? m.isActive !== table.isActive : !m.isActive;
        if (activeChanged) {
          await firstValueFrom(
            this.http.patch(`/api/tables/${id}/active`, { isActive: m.isActive }),
          );
        }
        toast.success(table ? `Table ${m.number} is saved.` : `Table ${m.number} is added.`);
        this.tableForm().reset(m);
        this.selectedId.set(id);
        this.tables.reload();
        return undefined;
      } catch (e) {
        const problem = toProblemDetails(e);
        this.tables.reload();
        const errors = this.fieldErrors(problem.errors ?? {});
        if (!errors.length) this.problem.set(problemMessage(problem));
        return errors;
      }
    });
  }

  private newTable(): TableModel {
    const tables = untracked(() => this.list());
    const number = Math.max(0, ...tables.map((t) => t.number)) + 1;
    const seats = 4;
    const [positionX, positionY] = freeCell(tables, seats);
    return { number, seats, positionX, positionY, isActive: true };
  }

  private fieldErrors(errors: Record<string, string[]>): ValidationError.WithOptionalFieldTree[] {
    const result: ValidationError.WithOptionalFieldTree[] = [];
    for (const [key, messages] of Object.entries(errors)) {
      const name = (key.charAt(0).toLowerCase() + key.slice(1)) as keyof TableModel;
      const fieldTree = this.tableForm[name] as FieldTree<unknown> | undefined;
      if (fieldTree) {
        for (const message of messages) result.push({ kind: 'server', message, fieldTree });
      }
    }
    return result;
  }
}

function validDraft(m: TableModel, fallback: TableModel): TableModel {
  const ok = (value: number, low: number, high: number) =>
    Number.isInteger(value) && value >= low && value <= high;
  return {
    number: ok(m.number, 1, 999) ? m.number : fallback.number,
    seats: ok(m.seats, 1, 20) ? m.seats : fallback.seats,
    positionX: ok(m.positionX, 0, 20) ? m.positionX : fallback.positionX,
    positionY: ok(m.positionY, 0, 20) ? m.positionY : fallback.positionY,
    isActive: m.isActive,
  };
}

function freeCell(tables: TableResponse[], seats: number): [number, number] {
  const size = tableSize(seats);
  const boxes = tables.map((t) => {
    const s = tableSize(t.seats);
    return { x: t.positionX * CELL, y: t.positionY * CELL, w: s.width, h: s.height };
  });
  for (let y = 0; y <= 14; y++) {
    for (let x = 0; x <= 13; x++) {
      const box = { x: x * CELL, y: y * CELL, w: size.width, h: size.height };
      const clear = boxes.every(
        (b) =>
          box.x + box.w <= b.x || b.x + b.w <= box.x || box.y + box.h <= b.y || b.y + b.h <= box.y,
      );
      if (clear) return [x, y];
    }
  }
  return [0, 0];
}
