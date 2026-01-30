import { ObjectRef } from './object-ref.model';
import { NotificationRecipient } from './notification-recipient.model';
import { User } from './user.model';

export interface Comment extends ObjectRef {
  id: string;
  text: string;

  author: User;
  authorId: string;

  createdAt: string;
  updatedAt: string | null;

  rootCommentId: string | null;
  parentId: string | null;
  parent?: Comment;

  isPinned: boolean;
  isHidden: boolean;
  isRead?: boolean;
  isNotifiedToMeAndUnread?: boolean;

  recipientsIds: string[];
  recipients: NotificationRecipient[];
}
