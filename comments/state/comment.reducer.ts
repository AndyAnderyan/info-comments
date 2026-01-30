import { createEntityAdapter, EntityAdapter, EntityState } from '@ngrx/entity';
import { createFeature, createReducer, on } from '@ngrx/store';

import { Comment } from '../models/comment.model';
import { CommentActions } from './comment.actions';

export interface CommentsState extends EntityState<Comment> {
  // Поточний об'єкт
  currentObjectTypeId: string | null;
  currentObjectId: string | number | null;

  pinnedCommentId: string | null;
  selectedTopicId: string | null;

  totalCount: number;
  loading: boolean;
  error: string | null;

  unreadNotificationCount: number;
}

// Створюємо EntityAdapter. Він дає нам методи для CRUD-операцій зі станом
export const adapter: EntityAdapter<Comment> = createEntityAdapter<Comment>({
  sortComparer: (a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
});

export const initialState: CommentsState = adapter.getInitialState({
  currentObjectTypeId: null,
  currentObjectId: null,
  pinnedCommentId: null,
  selectedTopicId: null,
  totalCount: 0,
  loading: false,
  error: null,
  unreadNotificationCount: 0,
});

export const commentsFeature = createFeature({
  name: 'comments',
  reducer: createReducer(
    initialState,

    on(CommentActions.selectTopic, (state, { id }) => ({
      ...state,
      selectedTopicId: id,
    })),

    on(
      CommentActions.setObjectContext,
      (state, { objectTypeId, objectId }) => ({
        ...state,
        currentObjectTypeId: objectTypeId,
        currentObjectId: objectId,
      })
    ),

    on(CommentActions.loadComments, (state, { objectTypeId, objectId }) => ({
      ...adapter.removeAll(state),
      loading: true,
      error: null,
      pinnedCommentId: null,
      selectedTopicId: null,
      totalCount: 0,
      currentObjectTypeId: objectTypeId,
      currentObjectId: objectId,
    })),

    on(CommentActions.loadCommentsSuccess, (state, { response }) => {
      // Визначаємо чи є закріплений коментар
      const pinned = response.data.find((c) => c.isPinned);

      return adapter.setAll(response.data, {
        ...state,
        loading: false,
        totalCount: response.total,
        pinnedCommentId: pinned ? pinned.id : null,
      });
    }),

    on(CommentActions.loadCommentsFailure, (state, { error }) => ({
      ...state,
      loading: false,
      error,
    })),

    on(CommentActions.addCommentSuccess, (state, { comment }) => {
      return adapter.addOne(comment, state);
    }),

    on(CommentActions.updateCommentSuccess, (state, { comment }) => {
      return adapter.updateOne({ id: comment.id, changes: comment }, state);
    }),

    // Просто видаляємо замість приховування TODO: треба змінити
    on(CommentActions.hideCommentSuccess, (state, { commentId, replyId }) => {
      let id,
        rootCommentId = null;
      if (!replyId) {
        id = commentId + '';
        rootCommentId = null;
      } else {
        id = replyId + '';
        rootCommentId = commentId;
      }
      return adapter.updateOne(
        {
          id,
          changes: { isHidden: true },
        },
        state
      );
    }),

    on(CommentActions.showCommentSuccess, (state, { commentId, replyId }) => {
      let id,
        rootCommentId = null;
      if (!replyId) {
        id = commentId + '';
        rootCommentId = null;
      } else {
        id = replyId + '';
        rootCommentId = commentId;
      }
      return adapter.updateOne(
        {
          id,
          // rootCommentId,
          changes: { isHidden: false },
        },
        state
      );
    }),

    on(CommentActions.deleteCommentSuccess, (state, { id }) => {
      return adapter.removeOne(id, state);
    }),

    on(CommentActions.pinCommentSuccess, (state, { comment }) => {
      // 1. Визначаємо ID теми
      const topicId = comment.rootCommentId || comment.id;

      // 2. Отримуємо всі ID
      const allIds = state.ids as string[];

      // 3. Формуємо список оновлень (зняти пін з інших -> поставити цьому)
      const updates: any[] = [];

      allIds.forEach((id) => {
        const entity = state.entities[id];
        if (!entity) return;

        // Перевіряємо, чи належить коментар до цієї теми
        const isRelatedToTopic =
          entity.id === topicId || entity.rootCommentId === topicId;

        if (isRelatedToTopic) {
          // Це той коментар, який ми піннимо?
          const shouldBePinned = entity.id === comment.id;

          // Якщо поточний стан відрізняється від бажаного - оновлюємо
          if (entity.isPinned !== shouldBePinned) {
            updates.push({
              id: entity.id,
              changes: { isPinned: shouldBePinned },
            });
          }
        }
      });

      return adapter.updateMany(updates, state);
    }),

    on(CommentActions.unpinCommentSuccess, (state, { comment }) => {
      return adapter.updateOne(
        {
          id: comment.id,
          changes: { isPinned: false },
        },
        state
      );
    }),

    on(CommentActions.markAsReadSuccess, (state, { commentId, replyId }) => {
      let id;
      if (replyId) {
        id = replyId;
      } else {
        id = commentId;
      }
      return adapter.updateOne(
        {
          id,
          changes: { isRead: true, isNotifiedToMeAndUnread: false },
        },
        state
      );
    }),

    // WebSocket

    on(CommentActions.socketCommentReceived, (state, { comment }) => {
      return adapter.addOne(comment, state);
    }),

    on(CommentActions.socketCommentUpdated, (state, { comment }) => {
      return adapter.updateOne({ id: comment.id, changes: comment }, state);
    }),

    on(CommentActions.socketCommentHidden, (state, { id, isHidden }) => {
      return adapter.updateOne(
        {
          id,
          changes: { isHidden: isHidden },
        },
        state
      );
    }),

    on(CommentActions.socketCommentShown, (state, { id, isHidden, text }) => {
      return adapter.updateOne(
        {
          id,
          changes: { isHidden: isHidden, text: text }, // hidden буде false
        },
        state
      );
    }),

    on(CommentActions.socketCommentDeleted, (state, { id }) => {
      return adapter.removeOne(id, state);
    }),

    on(
      CommentActions.socketCommentPinned,
      (state, { rootCommentId, pinnedCommentId }) => {
        // Отримуємо всі ID
        const allIds = state.ids as string[];

        // Формуємо список оновлень
        const updates: any[] = [];

        allIds.forEach((id) => {
          const comment = state.entities[id];
          if (!comment) return;

          // Перевіряємо, чи належить коментар до цієї теми (або є самою темою)
          const isRelatedToTopic =
            comment.id === rootCommentId ||
            comment.rootCommentId === rootCommentId;

          if (isRelatedToTopic) {
            // Якщо це ЦЕЙ коментар - ставимо true, інакше false (знімаємо старий пін)
            const shouldBePinned = comment.id === pinnedCommentId;

            // Додаємо в апдейт тільки якщо статус змінився
            if (comment.isPinned !== shouldBePinned) {
              updates.push({
                id: comment.id,
                changes: { isPinned: shouldBePinned },
              });
            }
          }
        });
        return adapter.updateMany(updates, state);
      }
    ),

    on(
      CommentActions.socketCommentUnpinned,
      (state, { rootCommentId, commentId }) => {
        return adapter.updateOne(
          {
            id: commentId,
            changes: { isPinned: false },
          },
          state
        );
      }
    ),

    on(CommentActions.setUnreadCount, (state, { count }) => ({
      ...state,
      unreadNotificationCount: count,
    }))
  ),

  // Експортуємо селектори, створені 'createFeature' (включаючі ті, що з 'createEntityAdapter')
  // Ми отримуємо: selectAll, selectEntities, selectIds, selectTotal,
  // selectCommentsState, selectLoading, selectError, і. т.д.

  ...adapter.getSelectors(),
});
