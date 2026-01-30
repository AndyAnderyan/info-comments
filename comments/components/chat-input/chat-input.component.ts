import {
  Component,
  computed,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnInit,
  Output,
  signal,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsyncPipe, CommonModule } from '@angular/common';
import { AuthService } from 'src/app/_core/services/auth/auth.service';

import { Comment } from '../../models/comment.model';
import { User } from '../../models/user.model';
import { CommentsMockApiService } from '../../services/comments-mock-api.service';
import { CommentsApiService } from '../../services/comments-api.service';
import { COMMENTS_PERMISSIONS } from '../../services/comments-permissions';

@Component({
  selector: 'app-chat-input',
  standalone: true,
  imports: [CommonModule, AsyncPipe, FormsModule],
  templateUrl: './chat-input.component.html',
  styleUrl: './chat-input.component.css',
})
export class ChatInputComponent implements OnInit, OnChanges {
  @Input() replyTo: Comment | null = null;
  @Input() editingMessage: Comment | null = null;

  @Output() send = new EventEmitter<{ text: string; recipientIds: string[] }>();
  @Output() cancelContext = new EventEmitter<void>();

  private apiService = inject(CommentsApiService);
  private authService = inject(AuthService);
  // private apiService = inject(CommentsMockApiService);

  public canCreateComment$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_PERMISSIONS.CAN_CREATE
  );

  text = '';
  showRecipientsMenu = false;

  searchTerm = signal('');
  users = signal<Pick<User, 'id' | 'name'>[]>([]);
  selectedRecipientsIds: string[] = [];

  // Відфільтровані користувачі (логіка з user-list.component.ts)
  filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const allUsers = this.users();

    if (!term) return allUsers;
    return allUsers.filter((u) => u.name.toLowerCase().includes(term));
  });

  @ViewChild('messageInput') messageInput!: ElementRef<HTMLInputElement>;
  // Зберігаємо позицію, де почався ввід @ (щоб знати, куди вставляти ім'я)
  private mentionStartIndex: number | null = null;

  ngOnInit(): void {
    this.apiService.getRecipients().subscribe((users) => {
      this.users.set(users);
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    // 1. Логіка для редагування
    if (changes['editingMessage'] && this.editingMessage) {
      this.text = this.editingMessage.text;
    }

    // 2. === НОВА ЛОГІКА: Авто-вибір автора при відповіді ===
    if (changes['replyTo']) {
      // Якщо replyTo з'явився (не null)
      if (this.replyTo) {
        // Додаємо ID автора коментаря, на який відповідаємо
        this.addRecipient(this.replyTo.author.id); // або authorId залежно від вашої моделі
      } else {
        // Якщо режим відповіді скасовано (replyTo стало null) - можна очистити список
        // або залишити як є. Зазвичай логічно очистити, якщо це було авто-додавання.
        this.selectedRecipientsIds = [];
      }
    }

    // Якщо скасували редагування (прийшов null) - чистимо
    if (
      changes['editingMessage'] &&
      !this.editingMessage &&
      !changes['editingMessage'].firstChange
    ) {
      this.text = '';
    }
  }

  private addRecipient(userId: string) {
    // Перевіряємо, чи ID вже є в списку, щоб не дублювати
    if (!this.selectedRecipientsIds.includes(userId)) {
      // Використовуємо spread operator для оновлення посилання на масив (Change Detection)
      this.selectedRecipientsIds = [...this.selectedRecipientsIds, userId];
    }
  }

  onInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cursorPosition = input.selectionStart || 0;
    const text = input.value;

    const textUpToCursor = text.slice(0, cursorPosition);
    const lastAtPos = textUpToCursor.lastIndexOf('@');

    if (lastAtPos !== -1) {
      // Перевіряємо, чи цей @ є початком згадування.
      // Логіка: між @ і курсором не має бути пробілів (поки ми пишемо ім'я)
      // Також перед @ має бути пробіл або це початок рядка (щоб не тригеритись на email)
      const query = textUpToCursor.slice(lastAtPos + 1);
      const prevChar = textUpToCursor[lastAtPos - 1];

      const isStartOfLineOrSpaceBefore = lastAtPos === 0 || prevChar === ' ';
      const hasSpaceInQuery = query.includes(' ');

      if (isStartOfLineOrSpaceBefore && !hasSpaceInQuery) {
        // АКТИВУЄМО РЕЖИМ МЕНШЕНУ
        this.mentionStartIndex = lastAtPos;
        this.searchTerm.set(query); // Фільтруємо список
        this.showRecipientsMenu = true;
        return;
      }
    }

    // Якщо умови не виконуються, закриваємо меню (якщо воно було відкрите автоматично)
    if (this.mentionStartIndex !== null) {
      this.closeMenu();
    }
  }

  toggleRecipientsMenu(event: Event): void {
    event.stopPropagation();
    this.showRecipientsMenu = !this.showRecipientsMenu;
    // Очищаємо пошук при відкритті/закритті
    if (!this.showRecipientsMenu) {
      this.searchTerm.set('');
    }
  }

  closeMenu(): void {
    this.showRecipientsMenu = false;
    this.searchTerm.set('');
    this.mentionStartIndex = null; // Скидаємо індекс
  }

  toggleRecipient(userId: string): void {
    if (this.selectedRecipientsIds.includes(userId)) {
      // Видаляємо (створюємо новий масив)
      this.selectedRecipientsIds = this.selectedRecipientsIds.filter(
        (id) => id !== userId
      );
    } else {
      // Додаємо (створюємо новий масив через spread operator)
      this.selectedRecipientsIds = [...this.selectedRecipientsIds, userId];
    }
  }

  selectUserFromList(user: Pick<User, 'id' | 'name'>): void {
    // 1. Завжди перемикаємо чекбокс/ID
    if (this.mentionStartIndex !== null) {
      if (!this.selectedRecipientsIds.includes(user.id)) {
        this.toggleRecipient(user.id);
      }
    } else {
      this.toggleRecipient(user.id);
    }

    // 2. Логіка вставки тексту
    const input = this.messageInput.nativeElement;
    const text = this.text;

    // ВАРІАНТ А: Користувач ввів @ -> замінюємо @... на @Name
    if (this.mentionStartIndex !== null) {
      const prefix = text.slice(0, this.mentionStartIndex);
      const suffix = text.slice(input.selectionStart || text.length);
      const insertion = `@${user.name} `;

      this.text = prefix + insertion + suffix;
      this.finalizeSelection(prefix.length + insertion.length);
    }

    // ВАРІАНТ Б: Меню відкрито стрілочкою -> Просто вставляємо @Name у позицію курсора
    else {
      // Вставляємо тільки якщо користувача вибрали (поставили галочку)
      if (this.selectedRecipientsIds.includes(user.id)) {
        const cursor = input.selectionStart || text.length;
        const prefix = text.slice(0, cursor);
        const suffix = text.slice(cursor);
        const insertion = `@${user.name} `;

        this.text = prefix + insertion + suffix;
        // Оновлюємо позицію курсора
        setTimeout(() => {
          input.focus();
          const newPos = prefix.length + insertion.length;
          input.setSelectionRange(newPos, newPos);
        });
      }
    }
  }

  private finalizeSelection(cursorPos: number) {
    this.closeMenu();
    setTimeout(() => {
      this.messageInput.nativeElement.focus();
      this.messageInput.nativeElement.setSelectionRange(cursorPos, cursorPos);
    });
  }

  isSelected(userId: string): boolean {
    return this.selectedRecipientsIds.includes(userId);
  }

  onSearchTermChange(term: string): void {
    this.searchTerm.set(term);
  }

  onCancelContext(): void {
    this.text = '';
    this.editingMessage = null;
    this.selectedRecipientsIds = [];
    this.cancelContext.emit();
  }

  onSend(): void {
    if (this.text.trim()) {
      this.send.emit({
        text: this.text,
        recipientIds: this.selectedRecipientsIds,
      });
      this.text = '';
      this.selectedRecipientsIds = []; // Очистити вибір після відправки
      this.showRecipientsMenu = false;
    }
  }
}
