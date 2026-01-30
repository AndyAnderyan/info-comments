export interface CommentHiddenPayload {
  objectTypeId: string;
  objectId: string;

  id: string;
  isHidden: boolean;

  text?: string;
}
