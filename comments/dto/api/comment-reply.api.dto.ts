export interface CommentReplyApiDto {
  id: string;

  parent: { id: string; name: string };
  replies: any[];
  tags: number[];
  views: [];
  author: {
    id: number;
    name: string;
  };
  comment: {
    id: number;
    objectModule: string;
    objectId: number;
    objectName: string;
    objectLat: number;
    objectLon: number;
    text: string;
    authorId: number;
    isPinned: boolean | null;
    hidden: boolean | null;
    createdAt: string;
    updatedAt: string;
  },
  text: string;
  authorId: number;
  isPinned: boolean | null;
  hidden: boolean | null;
  createdAt: string;
  updatedAt: string;
}
