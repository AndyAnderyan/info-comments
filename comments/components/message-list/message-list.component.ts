import {
  AfterViewChecked,
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  QueryList,
  SimpleChanges,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { MessageItemComponent } from '../message-item/message-item.component';
import { Comment } from '../../models/comment.model';
import { MarkAsReadDirective } from '../../directives/mark-as-read.directive';

@Component({
  selector: 'app-message-list',
  standalone: true,
  imports: [CommonModule, MessageItemComponent, MarkAsReadDirective],
  templateUrl: './message-list.component.html',
  styleUrl: './message-list.component.css',
})
export class MessageListComponent
  implements AfterViewChecked, OnChanges, OnDestroy
{
  @Input() messages: Comment[] = [];
  @Input() currentUserId: string | undefined = undefined;
  @Input() currentUserFullName: string | undefined = undefined;

  @Output() pin = new EventEmitter<Comment>();
  @Output() hide = new EventEmitter<Comment>();
  @Output() delete = new EventEmitter<Comment>();
  @Output() edit = new EventEmitter<Comment>();
  @Output() reply = new EventEmitter<Comment>();
  @Output() quoteClick = new EventEmitter<string>(); // ID батьківського коментаря
  @Output() read = new EventEmitter<{ topicId: string; messageId: string }>();

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;
  @ViewChildren('messageItem', { read: ElementRef })
  messageElements!: QueryList<ElementRef>;

  private shouldScroll = false;

  private observer: IntersectionObserver | null = null;
  private zone = inject(NgZone); // Для оптимізації (щоб не запускати change detection зайвий раз)

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['messages']) {
      const prev = changes['messages'].previousValue || [];
      const curr = changes['messages'].currentValue || [];

      // 1. Перше завантаження - завжди скролимо вниз
      if (changes['messages'].firstChange) {
        this.shouldScroll = true;
      }
      // 2. Список змінився (прийшли нові повідомлення)
      else if (curr.length > prev.length) {
        const lastMessage = curr[curr.length - 1];

        // Перевіряємо, хто автор останнього повідомлення
        const isMyMessage =
          lastMessage.authorId === this.currentUserId ||
          lastMessage.authorId == this.currentUserFullName;

        if (isMyMessage) {
          // Сценарій А: Я відправив повідомлення -> Завжди скролимо вниз
          this.shouldScroll = true;
        } else {
          // Сценарій Б: Чуже повідомлення -> Скролимо ТІЛЬКИ якщо ми вже внизу
          this.shouldScroll = this.isUserNearBottom();
        }
      }
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  /**
   * Перевіряє, чи користувач знаходиться в нижній частині чату.
   * Використовуємо поріг (наприклад, 150px), щоб вважати "низом" навіть якщо трохи проскролено.
   */
  private isUserNearBottom(): boolean {
    if (!this.scrollContainer) return false;

    const element = this.scrollContainer.nativeElement;
    const threshold = 150; // Пікселі від низу
    const position = element.scrollTop + element.clientHeight;
    const height = element.scrollHeight;

    return position > height - threshold;
  }

  scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop =
        this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }

  scrollToMessage(messageId: string): void {
    // Знаходимо індекс повідомлення в масиві
    const index = this.messages.findIndex((m) => m.id === messageId);

    if (index !== -1 && this.messageElements) {
      const element = this.messageElements.toArray()[index].nativeElement;

      // Скролимо до елемента
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });

      // Додаємо кла для підсвічування
      element.classList.add('highlight-message');

      // Прибираємо клас через 1.5 секунди
      setTimeout(() => {
        element.classList.remove('highlight-message');
      }, 1500);

      // Скасовуємо авто-скрол вниз, щоб не збити позицію
      this.shouldScroll = false;
    } else {
      console.log(`Message with id ${messageId} not found in current view`);
    }
  }

  // === НОВИЙ МЕТОД: Перевірка зміни дати ===
  shouldShowDateHeader(index: number): boolean {
    // 1. Перше повідомлення завжди має заголовок
    if (index === 0) return true;

    const currentMsg = this.messages[index];
    const prevMsg = this.messages[index - 1];

    // 2. Порівнюємо дати (ігноруючи час)
    const d1 = new Date(currentMsg.createdAt);
    const d2 = new Date(prevMsg.createdAt);

    return d1.toDateString() !== d2.toDateString();
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}
