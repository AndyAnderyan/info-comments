import { createActionGroup, props } from '@ngrx/store';

import { CommentCreateDto } from '../dto/comment-create.dto';
import { CommentUpdateDto } from '../dto/comment-update.dto';
import { PaginatedResponse } from '../models/paginated-response.model';
import { Comment } from '../models/comment.model';

export const CommentActions = createActionGroup({
  source: 'Comments API',
  events: {
    // Додаємо в групу подій
    'Select Topic': props<{ id: string }>(),

    // ініціалізація контексту (який об'єкт ми дивимось)
    'Set Object Context': props<{
      objectTypeId: string;
      objectId: string | number;
    }>(),

    // HTTP
    'Load Comments': props<{
      objectTypeId: string;
      objectId: string | number;
    }>(),
    'Load Comments Success': props<{
      response: PaginatedResponse<Comment>;
      objectTypeId: string;
      objectId: string | number;
    }>(),
    'Load Comments Failure': props<{ error: string }>(),

    'Add Comment': props<{ dto: CommentCreateDto }>(),
    'Add Comment Success': props<{ comment: Comment }>(),
    'Add Comment Failure': props<{ error: string }>(),

    'Update Comment': props<{
      commentId: string | null;
      replyId: string | null;
      dto: CommentUpdateDto;
    }>(),
    'Update Comment Success': props<{ comment: Comment }>(),
    'Update Comment Failure': props<{ error: string }>(),

    'Hide Comment': props<{ comment: Comment }>(),
    'Hide Comment Success': props<{
      commentId: string | null;
      replyId: string | null;
    }>(),
    'Hide Comment Failure': props<{ error: string }>(),

    'Show Comment': props<{
      commentId: string | null;
      replyId: string | null;
    }>(),
    'Show Comment Success': props<{
      commentId: string | null;
      replyId: string | null;
    }>(),
    'Show Comment Failure': props<{ error: string }>(),

    'Delete Comment': props<{ comment: Comment }>(),
    'Delete Comment Success': props<{ id: string }>(),
    'Delete Comment Failure': props<{ error: string }>(),

    'Pin Comment': props<{ comment: Comment }>(),
    'Pin Comment Success': props<{ comment: Comment }>(),
    'Pin Comment Failure': props<{ error: string }>(),

    'Unpin Comment': props<{ comment: Comment }>(),
    'Unpin Comment Success': props<{ comment: Comment }>(),
    'Unpin Comment Failure': props<{ error: string }>(),

    'Mark As Read': props<{ commentId: string; replyId: string | null }>(),
    'Mark As Read Success': props<{
      commentId: string;
      replyId: string | null;
    }>(),
    'Mark As Read Failure': props<{ error: string }>(),

    // WebSocket
    'Socket Comment Received': props<{ comment: Comment }>(),
    'Socket Comment Updated': props<{ comment: Comment }>(),
    'Socket Comment Hidden': props<{
      objectTypeId: string;
      objectId: string;
      id: string;
      isHidden: boolean;
    }>(),
    'Socket Comment Shown': props<{
      objectTypeId: string;
      objectId: string;
      id: string;
      isHidden: boolean;
      text?: string;
    }>(),
    'Socket Comment Deleted': props<{
      objectTypeId: string;
      objectId: string;
      id: string;
    }>(),
    'Socket Comment Pinned': props<{
      objectTypeId: string;
      objectId: string;
      rootCommentId: string;
      pinnedCommentId: string;
    }>(),
    'Socket Comment Unpinned': props<{
      objectTypeId: string;
      objectId: string;
      rootCommentId: string;
      commentId: string;
    }>(),

    // WebSocket + HTTP
    'Set Unread Count': props<{ count: number }>(),
  },
});
