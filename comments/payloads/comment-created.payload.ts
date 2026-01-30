import {Comment} from "../models/comment.model";

export interface CommentCreatedPayload {
  comment: Comment
  recipientIds?: string[];
}
