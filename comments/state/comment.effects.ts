import { inject, Injectable } from '@angular/core';

import {
  catchError,
  exhaustMap,
  filter,
  map,
  mergeMap,
  of,
  withLatestFrom,
} from 'rxjs';

import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';

import { CommentsSocketService } from '../services/comments-socket.service';
import { commentsFeature } from './comment.reducer';
import { CommentActions } from './comment.actions';
// import { CommentsMockApiService } from '../services/comments-mock-api.service';
import { CommentsApiService } from '../services/comments-api.service';
import { NotificationService } from 'src/app/_components/map/services/utils/app-notifications/app-notifications.service';
import { COMMENT_SUCCESS_MESSAGES } from '../../../../modules/settings/pages/comments/constants/comments-messages.constants';

@Injectable()
export class CommentEffects {
  private actions$ = inject(Actions);
  private store = inject(Store);
  private apiService = inject(CommentsApiService);
  // private apiService = inject(CommentsMockApiService);
  private socketService = inject(CommentsSocketService);
  private notificationService = inject(NotificationService);

  private currentObjectRef$ = this.store
    .select(commentsFeature.selectCurrentObjectTypeId)
    .pipe(
      withLatestFrom(this.store.select(commentsFeature.selectCurrentObjectId)),
      // tap(([objectTypeId, objectId]) => {
      //   console.log(objectTypeId, objectId);
      // }),
      map(([objectTypeId, objectId]) => ({ objectTypeId, objectId }))
    );

  // HTTP Ефекти
  loadComments$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.loadComments),
      // exhaustMap ігнорує нові запити, поки поточний не завершено
      exhaustMap(({ objectTypeId, objectId }) =>
        this.apiService.getComments(objectTypeId, objectId).pipe(
          map((response) => {
            return CommentActions.loadCommentsSuccess({
              response,
              objectTypeId,
              objectId,
            });
          }),
          catchError((error) =>
            of(CommentActions.loadCommentsFailure({ error: error.message }))
          )
        )
      )
    )
  );

  addComment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.addComment),
      // mergeMap дозволяє паралельні запити
      mergeMap(({ dto }) =>
        this.apiService.addComment(dto).pipe(
          map((comment) => CommentActions.addCommentSuccess({ comment })),
          catchError((error) =>
            of(CommentActions.addCommentFailure({ error: error.message }))
          )
        )
      )
    )
  );

  markCreatedCommentAsRead$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.addCommentSuccess),
      map(({ comment }) =>
        CommentActions.markAsRead({
          commentId: comment.rootCommentId + '',
          replyId: comment.id,
        })
      )
    )
  );

  updateComment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.updateComment),
      mergeMap(({ commentId, replyId, dto }) =>
        this.apiService.updateComment(commentId, replyId, dto).pipe(
          map((comment) => CommentActions.updateCommentSuccess({ comment })),
          catchError((error) =>
            of(CommentActions.updateCommentFailure({ error: error.message }))
          )
        )
      )
    )
  );

  hideComment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.hideComment),
      mergeMap(({ comment }) =>
        this.apiService.hideComment(comment.rootCommentId, comment.id).pipe(
          map(() =>
            CommentActions.hideCommentSuccess({
              commentId: comment.rootCommentId,
              replyId: comment.id,
            })
          ),
          catchError((error) =>
            of(CommentActions.hideCommentFailure({ error: error.message }))
          )
        )
      )
    )
  );

  showComment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.showComment),
      mergeMap(({ commentId, replyId }) =>
        this.apiService.showComment(commentId, replyId).pipe(
          map(() => CommentActions.showCommentSuccess({ commentId, replyId })),
          catchError((error) =>
            of(CommentActions.showCommentFailure({ error: error.message }))
          )
        )
      )
    )
  );

  deleteComment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.deleteComment),
      mergeMap(({ comment }) =>
        this.apiService.deleteComment(comment.rootCommentId, comment.id).pipe(
          map(() => CommentActions.deleteCommentSuccess({ id: comment.id })),
          catchError((error) =>
            of(CommentActions.deleteCommentFailure({ error: error.message }))
          )
        )
      )
    )
  );

  showDeleteSuccessToast$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(CommentActions.deleteCommentSuccess),
        map(() => {
          this.notificationService.success({
            message: COMMENT_SUCCESS_MESSAGES.DELETE,
            type: 'success',
            blocking: false,
          });
        })
      ),
    { dispatch: false }
  );

  pinComment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.pinComment),
      mergeMap(({ comment }) =>
        this.apiService.pinComment(comment.rootCommentId, comment.id).pipe(
          map(() => CommentActions.pinCommentSuccess({ comment })),
          catchError((error) =>
            of(CommentActions.pinCommentFailure({ error: error.message }))
          )
        )
      )
    )
  );

  unpinComment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.unpinComment),
      mergeMap(({ comment }) =>
        this.apiService.unpinComment(comment.rootCommentId, comment.id).pipe(
          map(() => CommentActions.unpinCommentSuccess({ comment })),
          catchError((error) =>
            of(CommentActions.unpinCommentFailure({ error: error.message }))
          )
        )
      )
    )
  );

  markAsRead$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CommentActions.markAsRead),
      mergeMap(({ commentId, replyId }) =>
        this.apiService.markAsRead(commentId, replyId).pipe(
          map(() => CommentActions.markAsReadSuccess({ commentId, replyId })),
          catchError((error) =>
            of(CommentActions.markAsReadFailure({ error: error.message }))
          )
        )
      )
    )
  );

  // WebSocket Ефекти

  // Перетворюємо події з сокет-сервісу на NgRx Actions
  // Ми також фільтруємо події, щоб реагувати тільки на ті,
  // що стосуються поточного об'єкта, який переглядає користувач.

  handleSocketCommentCreated$ = createEffect(() =>
    this.socketService.commentCreated$.pipe(
      withLatestFrom(this.currentObjectRef$),
      filter(
        ([comment, objectRef]) =>
          comment.objectTypeId == objectRef.objectTypeId &&
          comment.objectId == objectRef.objectId
      ),
      map(([comment]) => CommentActions.socketCommentReceived({ comment }))
    )
  );

  handleSocketCommentUpdate$ = createEffect(() =>
    this.socketService.commentUpdated$.pipe(
      withLatestFrom(this.currentObjectRef$),
      filter(
        ([comment, objectRef]) =>
          comment.objectTypeId == objectRef.objectTypeId &&
          comment.objectId == objectRef.objectId
      ),
      map(([comment]) => {
        console.log(comment);
        return CommentActions.socketCommentUpdated({ comment });
      })
    )
  );

  handleSocketCommentHidden$ = createEffect(() =>
    this.socketService.commentHidden$.pipe(
      withLatestFrom(this.currentObjectRef$),
      filter(
        ([payload, objectRef]) =>
          payload.objectTypeId == objectRef.objectTypeId &&
          payload.objectId == objectRef.objectId
      ),
      map(([payload]) => {
        console.log(payload);
        return CommentActions.socketCommentHidden(payload);
      })
    )
  );

  handleSocketCommentShown$ = createEffect(() =>
    this.socketService.commentShown$.pipe(
      // Припускаємо, що ви додали цей потік у сервіс
      withLatestFrom(this.currentObjectRef$),
      filter(
        ([payload, objectRef]) =>
          payload.objectTypeId == objectRef.objectTypeId &&
          payload.objectId == objectRef.objectId
      ),
      map(([payload]) => {
        console.log(payload);
        return CommentActions.socketCommentShown(payload);
      })
    )
  );

  handleSocketCommentDeleted$ = createEffect(() =>
    this.socketService.commentDeleted$.pipe(
      withLatestFrom(this.currentObjectRef$),
      filter(
        ([payload, objectRef]) =>
          payload.objectTypeId == objectRef.objectTypeId &&
          payload.objectId == objectRef.objectId
      ),
      map(([payload]) => CommentActions.socketCommentDeleted(payload))
    )
  );

  handleSocketCommentPinned$ = createEffect(() =>
    this.socketService.commentPinned$.pipe(
      withLatestFrom(this.currentObjectRef$),
      filter(
        ([payload, objectRef]) =>
          payload.objectTypeId == objectRef.objectTypeId &&
          payload.objectId == objectRef.objectId
      ),
      map(([payload]) => CommentActions.socketCommentPinned(payload))
    )
  );

  handleSocketCommentUnpinned$ = createEffect(() =>
    this.socketService.commentUnpinned$.pipe(
      withLatestFrom(this.currentObjectRef$),
      filter(
        ([payload, objectRef]) =>
          payload.objectTypeId == objectRef.objectTypeId &&
          payload.objectId == objectRef.objectId
      ),
      map(([payload]) => CommentActions.socketCommentUnpinned(payload))
    )
  );

  handleSocketUnreadCount$ = createEffect(() =>
    this.socketService.unreadCountUpdated$.pipe(
      map((payload) => CommentActions.setUnreadCount({ count: payload.count }))
    )
  );
}
