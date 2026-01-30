export interface CommentUpdateReplyApiDto {
  text: string | null;
  parentReplyId: number | string | null;
}
