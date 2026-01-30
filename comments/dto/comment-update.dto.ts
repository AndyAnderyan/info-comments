export interface CommentUpdateDto {
  text: string;
  recipientIds?: string[] | number[];
}
