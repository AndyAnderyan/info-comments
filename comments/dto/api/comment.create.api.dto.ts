export interface CommentCreateApiDto {
  objectModule: string | null;
  objectId: number | null;
  objectName: string | null;

  objectLat: number | null;
  objectLon: number | null;

  tags?: number[] | string[] | null;
  text: string | null;
  hidden?: boolean | null;
}
