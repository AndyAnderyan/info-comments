import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';

import { combineLatest, filter, Observable } from 'rxjs';

import { Store } from '@ngrx/store';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { SvgIconComponent } from 'angular-svg-icon';

import { ChatInputComponent } from '../chat-input/chat-input.component';
import { MessageListComponent } from '../message-list/message-list.component';
import { TopicListComponent } from '../topic-list/topic-list.component';
import {
  selectChatMessages,
  selectCommentsAsSearchResults,
  selectCommentsForCurrentObject,
  selectPinnedMessageForCurrentTopic,
  selectSelectedTopicId,
} from '../../state/comment.selectors';
import { Comment } from '../../models/comment.model';
import { CommentActions } from '../../state/comment.actions';
import { SearchResult } from '../../models/search-result';
import { AuthService } from '../../../../../_core/services/auth/auth.service';
import { LayerLabels } from '../../../../map/layers/layer.type';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    CommonModule,
    TopicListComponent,
    MessageListComponent,
    ChatInputComponent,
    SvgIconComponent,
  ],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css'],
})
export class ChatComponent implements OnInit {
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);

  private readonly store = inject(Store);
  private readonly authService = inject(AuthService);

  objectTypeId: string = this.config.data.objectTypeId;
  objectId: string | number = this.config.data.objectId;
  title: string = this.config.data.title;
  lng: number = this.config.data?.lng;
  lat: number = this.config.data?.lat;

  // @ts-ignore
  objectTypeLabel: string = LayerLabels[this.config.data.objectTypeId];

  selectedTopicId$: Observable<string | null> = this.store.select(
    selectSelectedTopicId
  );
  messages$: Observable<Comment[]> = this.store.select(selectChatMessages);
  pinnedMessage$: Observable<Comment | null> = this.store.select(
    selectPinnedMessageForCurrentTopic
  );

  currentUserId = this.authService.account?.username;
  currentUserFullName = this.authService.account?.name;
  currentUser = this.authService.account;

  replyToMessage = signal<Comment | null>(null);
  editingMessage = signal<Comment | null>(null);

  // Отримуємо всі коментарі у форматі SearchResult
  allSearchResults = toSignal(
    this.store.select(selectCommentsAsSearchResults),
    { initialValue: [] }
  );

  // Поточний запит пошуку
  searchQuery = signal('');

  // ОБЧИСЛЮВАНИЙ СИГНАЛ (Computed): Локальна фільтрація
  filteredResults = computed(() => {
    const all = this.allSearchResults();
    const query = this.searchQuery().toLowerCase().trim();
    const myId = this.currentUserId;
    const myFullName = this.currentUserFullName;

    // Показуємо, якщо: (НЕ приховано) АБО (приховано, АЛЕ я автор)
    const isVisible = (item: SearchResult) =>
      !item.isHidden || item.authorId === myId || item.authorId == myFullName;

    // СЦЕНАРІЙ 1: Пошук порожній
    // Показуємо ТІЛЬКИ теми (кореневі елементи)
    if (!query) {
      return (
        all
          .filter((item) => item.type === 'topic' && isVisible(item))
          // Можна додати сортування за датою (нові зверху)
          .sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          )
      ); // Припускаємо, що date це ISO рядок, або парсимо
    }

    // СЦЕНАРІЙ 2: Є текст пошуку
    // Шукаємо входження тексту у назві (автор) або контенті
    // Повертаємо і теми, і повідомлення
    return all.filter(
      (item) =>
        item.content.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query)
    );
  });

  @ViewChild(MessageListComponent) messageListComponent!: MessageListComponent;

  constructor() {
    combineLatest([
      this.store.select(selectSelectedTopicId),
      this.store.select(selectChatMessages),
      this.store.select(selectCommentsForCurrentObject),
    ])
      .pipe(
        takeUntilDestroyed(), // Автоматична відписка при знищенні компонента
        filter(([topicId]) => !!topicId && topicId !== 'new')
      )
      .subscribe(([topicId, messages, allComments]) => {
        const topic = allComments.find((c) => c.id === topicId);

        // Якщо:
        // 1. Тема знайдена
        // 2. Вона позначена як непрочитана (!isRead)
        // 3. У ній немає повідомлень (messages.length === 0)
        // -> Відзначаємо як прочитану
        if (topic && !topic.isRead && messages.length === 0) {
          this.store.dispatch(
            CommentActions.markAsRead({ commentId: topic.id, replyId: null })
          );
        }
      });
  }

  ngOnInit(): void {
    this.currentUserId = this.authService.account?.username;
    this.currentUserFullName = this.authService.account?.name;
    this.currentUser = this.authService.account;
    console.log(this.currentUser);
    if (this.objectTypeId && this.objectId) {
      this.store.dispatch(
        CommentActions.loadComments({
          objectTypeId: this.objectTypeId,
          objectId: this.objectId,
        })
      );
    }
  }

  // Обробник події прочитання
  onMessageRead(event: { topicId: string; messageId: string }): void {
    // Диспатчимо екшен тільки якщо повідомлення дійсно потребує прочитання
    // (Хоча бекенд і так перевірить, але для оптимізації можна і тут)
    this.store.dispatch(
      CommentActions.markAsRead({
        commentId: event.topicId,
        replyId: event.messageId,
      })
    );
  }

  onSearch(query: string): void {
    this.searchQuery.set(query);
  }

  onClearSearch(): void {
    this.searchQuery.set('');
  }

  onSelectResult(result: SearchResult): void {
    if (result.type === 'topic') {
      // Якщо клікнули на тему - просто відкриваємо її
      this.store.dispatch(CommentActions.selectTopic({ id: result.id }));
    } else if (result.type === 'message' && result.rootId) {
      // Якщо клікнули на повідомлення - відкриваємо його тему
      this.store.dispatch(CommentActions.selectTopic({ id: result.rootId }));
      // І скролимо до повідомлення (з затримкою для рендеру)
      setTimeout(() => this.scrollToMessage(result.id), 100);
    }

    // Опціонально: очистити пошук після переходу
    // this.onClearSearch();
  }

  onCreateTopicStart(): void {
    this.store.dispatch(CommentActions.selectTopic({ id: 'new' }));
    this.cancelInputContext();
    this.onClearSearch();
  }

  onCreateTopicCancel(): void {
    this.store.dispatch(CommentActions.selectTopic({ id: null as any }));
    this.onClearSearch();
  }

  onCreateTopicSubmit(data: { topic: string }): void {
    // Формуємо текст. Якщо є заголовок, додаємо його першим рядком

    this.store.dispatch(
      CommentActions.addComment({
        dto: {
          text: data.topic,

          recipientIds: [],

          objectTypeId: this.objectTypeId,
          objectId: this.objectId,

          parentId: null, // Це нова тема (корінь)
          rootCommentId: null,

          objectName: this.title,
          objectLat: this?.lat,
          objectLon: this?.lng,
        },
      })
    );

    // Після успішного створення ефект може автоматично вибрати нову тему,
    // або ми можемо поки що скинути на 'null', щоб повернутися до списку
    this.onClearSearch();
    this.onCreateTopicCancel(); // Опціонально, якщо не чекаємо успіху
  }

  onSendMessage(
    event: { text: string; recipientIds: string[] },
    currentTopicId: string | null
  ): void {
    // Якщо currentTopicId === 'new', то parentId = null (нова тема)
    // Інакше parentId = currentTopicId (відповідь у тему)
    if (this.editingMessage()) {
      this.store.dispatch(
        CommentActions.updateComment({
          commentId: this.editingMessage()!.rootCommentId,
          replyId: this.editingMessage()!.id,
          dto: {
            text: event.text,
            recipientIds: event.recipientIds,
          },
        })
      );
    } else {
      // Визначаємо ID
      let rootId: string | null = null;
      let parentId: string | null = null;

      if (currentTopicId && currentTopicId !== 'new') {
        // Ми знаходимось всередині теми, тому root = topicId
        rootId = currentTopicId;

        // Перевіряємо, чи це відповідь на конкретне повідомлення
        if (this.replyToMessage()) {
          // Це відповідь на коментар (Правило 3)
          parentId = this.replyToMessage()!.id;
        } else {
          // Це просте повідомлення в тему (Правило 2)
          parentId = null;
        }
      } else {
        // Якщо якимось дивом ми тут без топіка (наприклад 'new'),
        // то це має оброблятися через onCreateTopicSubmit, але для підстраховки:
        console.error('Спроба відправити повідомлення без обраної теми');
        return;
      }

      this.store.dispatch(
        CommentActions.addComment({
          dto: {
            text: event.text,
            recipientIds: event.recipientIds,

            objectTypeId: this.objectTypeId,
            objectId: this.objectId,

            // Нові поля
            rootCommentId: rootId,
            parentId: parentId,

            objectName: this.title,
            objectLat: this?.lat,
            objectLon: this?.lng,
          },
        })
      );
    }

    this.cancelInputContext();
  }

  // Дії з повідомленнями
  onEdit(comment: Comment): void {
    this.editingMessage.set(comment);
    this.replyToMessage.set(null);
  }

  // Відповідь на конкретне повідомлення (цитування)
  // В нашій спрощеній моделі це просто додавання коментаря в ту ж тему
  // Але можна додати логіку "quote" в текст
  onReply(comment: Comment): void {
    // Поки що просто фокус на інпут, або можна реалізувати логіку цитування
    this.replyToMessage.set(comment);
    this.editingMessage.set(null);
  }

  onPin(comment: Comment): void {
    if (comment.isPinned) {
      this.store.dispatch(CommentActions.unpinComment({ comment }));
    } else {
      this.store.dispatch(CommentActions.pinComment({ comment }));
    }
  }

  onUnpin(comment: Comment): void {
    this.store.dispatch(CommentActions.unpinComment({ comment }));
  }

  onHide(comment: Comment): void {
    if (comment.isHidden) {
      // Якщо вже приховано -> ВІДНОВЛЮЄМО
      this.store.dispatch(
        CommentActions.showComment({
          commentId: comment.rootCommentId,
          replyId: comment.id,
        })
      );
    } else {
      // Якщо видиме -> ПРИХОВУЄМО
      this.store.dispatch(CommentActions.hideComment({ comment }));
    }
  }

  onDelete(comment: Comment): void {
    if (confirm('Видалити цей коментар?')) {
      this.store.dispatch(CommentActions.deleteComment({ comment }));
    }
  }

  onPinnedMessageClick(messageId: string): void {
    this.scrollToMessage(messageId);
  }

  getPinnedText(comment: Comment): string {
    const myId = this.currentUserId;
    const myFullName = this.currentUserFullName;
    if (
      comment.isHidden &&
      (comment.authorId !== myId || comment.authorId !== myFullName)
    ) {
      return 'Повідомлення не знайдено';
    }
    return comment.text;
  }

  cancelInputContext(): void {
    this.replyToMessage.set(null);
    this.editingMessage.set(null);
  }

  scrollToMessage(messageId: string): void {
    if (this.messageListComponent) {
      this.messageListComponent.scrollToMessage(messageId);
    }
  }

  closeChat(): void {
    this.ref.close();
  }
}
