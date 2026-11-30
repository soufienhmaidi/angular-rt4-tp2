import { Injectable, signal } from '@angular/core';
export interface Toast {
  id: number;
  message: string;
  kind: 'error' | 'success';
}
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly messages = signal<Toast[]>([]);
  private sequence = 0;
  show(message: string, kind: Toast['kind'] = 'error'): void {
    this.messages.update((items) => [...items.slice(-2), { id: ++this.sequence, message, kind }]);
  }
  dismiss(id: number): void {
    this.messages.update((items) => items.filter((item) => item.id !== id));
  }
}
