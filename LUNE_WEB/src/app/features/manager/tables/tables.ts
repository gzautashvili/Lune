import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal, untracked } from '@angular/core';
import {
  FormField,
  FormRoot,
  type FieldTree,
  type TreeValidationResult,
  form,
  max,
  min,
  required,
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
import { serverErrors, toProblemDetails } from '@core/http/problem-details';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import {
  CELL,
  FloorPlan,
  type FloorPlanMove,
  type FloorPlanSpot,
} from '@shared/floor-plan/floor-plan';
import { tableSize } from '@shared/floor-plan/floor-plan-table';
import { FieldError } from '@shared/field-error/field-error';
import { plural } from '@shared/plural';

const NEW_ID = 'new';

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
    FormRoot,
    FieldError,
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

  protected readonly street = this.restaurant.street;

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

  protected readonly tableForm = form(
    this.model,
    (path) => {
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
    },
    { submission: { action: (f) => this.save(f), onInvalid: () => this.problem.set(null) } },
  );

  protected readonly positions = [
    { key: 'positionX', label: 'Position X', id: 'table-x' },
    { key: 'positionY', label: 'Position Y', id: 'table-y' },
  ] as const;

  protected readonly problem = signal<string | null>(null);

  protected readonly summary = computed(() => {
    const tables = this.list();
    const seats = tables.reduce((sum, t) => sum + t.seats, 0);
    return `${plural(tables.length, 'table')} · ${seats} seats`;
  });

  protected readonly spots = computed<FloorPlanSpot[]>(() => {
    const id = this.selectedId();
    const m = this.model();
    const draft = (table: TableResponse): FloorPlanSpot => {
      const editing = table.id === id;
      const source = editing ? { ...table, ...this.validDraft(m, table) } : table;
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
    this.tableForm().reset();
  }

  protected addTable(): void {
    this.problem.set(null);
    if (this.isNew()) {
      this.tableForm().reset(this.newTable());
      return;
    }
    this.selectedId.set(NEW_ID);
    this.tableForm().reset();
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

  private async save(f: FieldTree<TableModel>): Promise<TreeValidationResult> {
    this.problem.set(null);
    const m = f().value();
    const table = this.selected();
    const request: TableRequest = {
      number: m.number,
      seats: m.seats,
      positionX: m.positionX,
      positionY: m.positionY,
    };
    try {
      let id: string;
      if (table) {
        id = table.id;
        await firstValueFrom(this.http.put(`/api/tables/${id}`, request));
        if (m.isActive !== table.isActive) {
          await firstValueFrom(
            this.http.patch(`/api/tables/${id}/active`, { isActive: m.isActive }),
          );
        }
      } else {
        id = await firstValueFrom(this.http.post<string>('/api/tables', request));
      }
      toast.success(table ? `Table ${m.number} is saved.` : `Table ${m.number} is added.`);
      this.selectedId.set(id);
      this.tableForm().reset(m);
      this.tables.reload();
      return undefined;
    } catch (e) {
      this.tables.reload();
      const { errors, message } = serverErrors(f, toProblemDetails(e));
      this.problem.set(message);
      return errors;
    }
  }

  private newTable(): TableModel {
    const tables = untracked(() => this.list());
    const number = Math.max(0, ...tables.map((t) => t.number)) + 1;
    const seats = 4;
    const [positionX, positionY] = freeCell(tables, seats);
    return { number, seats, positionX, positionY, isActive: true };
  }

  private validDraft(m: TableModel, fallback: TableModel): TableModel {
    const ok = (key: 'number' | 'seats' | 'positionX' | 'positionY') =>
      Number.isInteger(m[key]) && this.tableForm[key]().valid();
    return {
      number: ok('number') ? m.number : fallback.number,
      seats: ok('seats') ? m.seats : fallback.seats,
      positionX: ok('positionX') ? m.positionX : fallback.positionX,
      positionY: ok('positionY') ? m.positionY : fallback.positionY,
      isActive: m.isActive,
    };
  }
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
