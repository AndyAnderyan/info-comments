export interface CommentReplyCreateApiDto {
  text: string;
  parentReplyId?: number | null;
  tags?: number[] | string[];
}
