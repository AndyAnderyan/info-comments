import { ObjectRef } from '../models/object-ref.model';

export interface CommentCreateDto extends ObjectRef {
  text: string;
  parentId?: string | null;
  rootCommentId: string | null;
  recipientIds?: string[] | number[];

  objectName: string | null;
  objectLat: number | null;
  objectLon: number | null;
}
