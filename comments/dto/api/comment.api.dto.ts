export interface CommentApiDto {
  id: string;
  commentId: string | null;
  parentId: string | null;
  parent: any;

  objectModule: string;
  objectId: number | string;

  createdAt: string;
  updatedAt: string;

  objectName: string;
  objectLat: number;
  objectLon: number;

  text: string;

  hidden: boolean;
  isPinned: boolean | null;
  isViewedByUser: boolean | null;

  authorId: number;
  author: {
    id: number;
    name: string;
  };
}
