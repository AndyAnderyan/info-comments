import { Component, inject, Input, OnDestroy } from '@angular/core';

import { Subject } from 'rxjs';

import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { SvgIconComponent } from 'angular-svg-icon';

import { TeamsChatTemplateType } from '../../../../communication-panel/communication-panel.types';
import { ChatComponent } from '../chat/chat.component';

@Component({
  selector: 'scm-comments-button',
  standalone: true,
  imports: [SvgIconComponent],
  templateUrl: './comments-button.component.html',
  styleUrl: './comments-button.component.scss',
})
export class CommentsButtonComponent implements OnDestroy {
  @Input() context: {
    title: string;
    objectTypeId: string;
    objectId: number;
  };
  @Input() contextType: TeamsChatTemplateType = 'default';

  private dialogService = inject(DialogService);
  private ref: DynamicDialogRef | undefined;
  private destroy$ = new Subject<void>();

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openComments(): void {
    console.log(this.context.objectId);

    this.ref = this.dialogService.open(ChatComponent, {
      data: {
        title: this.context.title,
        objectTypeId: this.context.objectTypeId,
        objectId: this.context.objectId,
      },

      // Налаштування вигляду модалки
      header: 'Обговорення', // Можна задати тут, або...
      showHeader: false, // ...приховати стандартний хедер PrimeNG, бо у вас є свій красивий хедер в ChatComponent

      width: '960px',
      height: '650px',
      contentStyle: {
        padding: '0', // Прибираємо дефолтні відступи PrimeNG
        overflow: 'hidden', // Щоб скрол був тільки всередині ваших списків
      },
      baseZIndex: 1000,
      maximizable: true, // Додає кнопку розгортання (якщо showHeader: true)
      dismissableMask: true, // Закривати при кліку на фон
      styleClass: 'custom-chat-dialog', // Клас для глобальних стилів якщо треба
    });

    this.ref.onClose.subscribe(() => {
      // Логіка після закриття, наприклад, оновити лічильник
    });
  }
}
