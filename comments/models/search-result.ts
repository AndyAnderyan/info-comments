export interface SearchResult {
  id: string;
  authorId: string;
  title: string;
  content: string;
  date: string; // Відформатований час (HH:MM) для відображення
  timestamp: string; // ISO рядок для сортування
  type: 'topic' | 'message';
  isRead: boolean;
  isMentioned: boolean;
  isHidden: boolean;

  // Додаткові поля для логіки переходу
  originalCommentId: string;
  rootId?: string; // ID теми, до якої належить повідомлення
}
