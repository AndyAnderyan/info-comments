import { effect, inject, Injectable, OnDestroy } from '@angular/core';

import { Subject } from 'rxjs';

import { AuthService } from '../../../../_core/services/auth/auth.service';
import { Comment } from '../models/comment.model';
import { CommentUpdatedPayload } from '../payloads/comment-updated.payload';
import { EventType } from '../dicts/event-type.enum';
import { CommentCreatedPayload } from '../payloads/comment-created.payload';
import { EntityName } from '../dicts/entity-name.enum';
import { UnreadCountPayload } from '../payloads/unread-count.payload';
import { CommentUnpinnedPayload } from '../payloads/comment-unpinned.payload';
import { CommentPinnedPayload } from '../payloads/comment-pinned.payload';
import { CommentDeletedPayload } from '../payloads/comment-deleted.payload';
import { CommentHiddenPayload } from '../payloads/comment-hidden.payload';

@Injectable({
  providedIn: 'root',
})
export class CommentsSocketService implements OnDestroy {
  private socketUrl = 'http://localhost:3000/notifications';
  private socket: any;
  private io: any;
  private authService = inject(AuthService);

  private onCommentCreated = new Subject<Comment>();
  private onCommentUpdated = new Subject<Comment>();
  private onCommentHidden = new Subject<CommentHiddenPayload>();
  private onCommentShown = new Subject<CommentHiddenPayload>();
  private onCommentDeleted = new Subject<CommentDeletedPayload>();
  private onCommentPinned = new Subject<CommentPinnedPayload>();
  private onCommentUnpinned = new Subject<CommentUnpinnedPayload>();
  private onUnreadCountUpdated = new Subject<UnreadCountPayload>();

  commentCreated$ = this.onCommentCreated.asObservable();
  commentUpdated$ = this.onCommentUpdated.asObservable();
  commentHidden$ = this.onCommentHidden.asObservable();
  commentShown$ = this.onCommentShown.asObservable();
  commentDeleted$ = this.onCommentDeleted.asObservable();
  commentPinned$ = this.onCommentPinned.asObservable();
  commentUnpinned$ = this.onCommentUnpinned.asObservable();
  unreadCountUpdated$ = this.onUnreadCountUpdated.asObservable();

  constructor() {
    effect(() => {
      const user = this.authService.account;
      if (user) {
        this.connect();
      } else {
        this.disconnect();
      }
    });
  }

  private connect() {
    const token = this.authService.octopusToken;

    // Якщо токена немає або ми вже підключені, нічого не робимо
    if (!token || (this.socket && this.socket.connected)) return;

    console.log('[Socket] Connecting with token...');

    // Підключення до простору імен 'notifications'
    this.socket = this.io('http://localhost:3000/notifications', {
      auth: { token }, // Передаємо справжній токен
      transports: ['websocket'],
      forceNew: true,
    });

    this.setupListeners();

    this.socket.on('connect_error', (err: Error) => {
      console.error('[Socket] Connection Error:', err.message);
    });
  }

  private disconnect() {
    if (this.socket) {
      console.log('[Socket] Disconnecting...');
      this.socket.disconnect();
      this.socket = undefined;
    }
  }

  private setupListeners(): void {
    if (!this.socket) return;

    this.socket.on(
      `${EntityName.comment}.${EventType.created}`,
      (payload: CommentCreatedPayload) => {
        const comment = this.enrichComment(
          payload.comment,
          payload.recipientIds
        );
        this.onCommentCreated.next(comment);
      }
    );

    this.socket.on(
      `${EntityName.comment}.${EventType.updated}`,
      (payload: CommentUpdatedPayload) => {
        const comment = this.enrichComment(
          payload.comment,
          payload.recipientIds
        );
        console.log(comment);
        this.onCommentUpdated.next(comment);
      }
    );

    this.socket.on(
      `${EntityName.comment}.${EventType.hidden}`,
      (payload: CommentHiddenPayload) => {
        console.log(payload);
        this.onCommentHidden.next(payload);
      }
    );

    this.socket.on(
      `${EntityName.comment}.${EventType.shown}`,
      (payload: CommentHiddenPayload) => {
        console.log(payload);
        this.onCommentShown.next(payload);
      }
    );

    this.socket.on(
      `${EntityName.comment}.${EventType.deleted}`,
      (payload: CommentDeletedPayload) => {
        this.onCommentDeleted.next(payload);
      }
    );

    this.socket.on(
      `${EntityName.comment}.${EventType.pinned}`,
      (payload: CommentPinnedPayload) => {
        this.onCommentPinned.next(payload);
      }
    );

    this.socket.on(
      `${EntityName.comment}.${EventType.unpinned}`,
      (payload: CommentUnpinnedPayload) => {
        this.onCommentUnpinned.next(payload);
      }
    );
    // this.socket.on(`${EntityName.unreadCount}.${EventType.updated}`, (payload: UnreadCountPayload) => {
    //   this.onUnreadCountUpdated.next(payload)
    // })
  }

  private enrichComment(comment: Comment, recipientIds?: string[]): Comment {
    const currentUserId = this.authService.account?.username;

    const enriched = { ...comment };

    // Якщо я автор - повідомлення апріорі прочитане мною.
    // Якщо не автор - за замовчуванням непрочитане (прийдеться скролити до нього або відкривати тему)
    enriched.isRead = enriched.authorId === currentUserId;

    // Якщо мій ID є в списку notifiedUserIds І це не моє повідомлення
    if (
      currentUserId &&
      recipientIds?.includes(currentUserId) &&
      !enriched.isRead
    ) {
      enriched.isNotifiedToMeAndUnread = true;
    } else {
      enriched.isNotifiedToMeAndUnread = false;
    }

    return enriched;
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
