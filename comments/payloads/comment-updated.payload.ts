import { Comment } from '../models/comment.model';

export interface CommentUpdatedPayload {
  comment: Comment;
  recipientIds: string[];
}
