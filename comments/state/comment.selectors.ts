import { createSelector } from '@ngrx/store';

import { adapter, commentsFeature } from './comment.reducer';
import { Comment } from '../models/comment.model';
import { SearchResult } from '../models/search-result';

// Отримуємо селектор усієї фічі (Feature selector)
const { selectCommentsState } = commentsFeature;

// Отримуємо селектори адаптера (selectAll, selectEntities, etc.)
// Ми передаємо selectCommentsState, щоб адаптер знав, де шукати дані
export const { selectEntities, selectAll: selectAllComments } =
  adapter.getSelectors(selectCommentsState);
export const selectSelectedTopicId = commentsFeature.selectSelectedTopicId;

// Селектор контексту (поточнийй об'єкт)
export const selectCurrentObjectRef = createSelector(
  commentsFeature.selectCurrentObjectTypeId,
  commentsFeature.selectCurrentObjectId,
  (typeId, id) => ({ typeId, id })
);

// Фільтрація коментарів для поточного об'єкта
export const selectCommentsForCurrentObject = createSelector(
  selectAllComments,
  selectCurrentObjectRef,
  (comments, { typeId, id }) => {
    if (!typeId || !id) return [];
    return comments.filter((c) => c.objectTypeId == typeId && c.objectId == id);
  }
);

// Селектор для СПИСКУ ТЕМ (тільки рівень 0)
export const selectTopics = createSelector(
  selectCommentsForCurrentObject, // (це той, що фільтрує по objectId/layerId)
  (comments) => {
    return comments
      .filter((c) => !c.rootCommentId && !c.parentId) // Тільки кореневі
      .sort((a, b) => {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });
  }
);

// 2. Селектор для ЧАТУ (повідомлення вибраної теми)
export const selectChatMessages = createSelector(
  selectCommentsForCurrentObject,
  selectSelectedTopicId,
  (allComments, topicId) => {
    if (!topicId || topicId === 'new') return [];

    // 1. Створюємо Map для швидкого пошуку (потрібно для збагачення parent)
    const commentMap = new Map<string, Comment>(
      allComments.map((c) => [c.id, c])
    );

    // 2. Фільтруємо повідомлення, які належать цій темі
    // Правило: rootCommentId має дорівнювати ID теми
    const messages = allComments.filter((c) => c.rootCommentId === topicId);

    // 3. Збагачуємо повідомлення даними про батька (цитування)
    const enrichedMessages = messages.map((msg) => {
      // Якщо є parentId - це відповідь на коментар (Правило 3)
      // Знаходимо цей коментар у мапі
      if (msg.parentId) {
        const parent = commentMap.get(msg.parentId);
        if (parent) {
          return { ...msg, parent }; // Додаємо об'єкт батька для відображення цитати
        }
      }
      // Якщо parentId немає (Правило 2) - це пряме повідомлення в тему, parent не потрібен
      return msg;
    });

    // 4. Сортуємо хронологічно (старі зверху -> нові знизу)
    return enrichedMessages.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }
);

export const selectPinnedMessageForCurrentTopic = createSelector(
  selectChatMessages,
  (messages) => {
    // Знаходимо перше повідомлення з прапорцем isPinned
    return messages.find((m) => m.isPinned) || null;
  }
);

export const selectCommentsAsSearchResults = createSelector(
  selectCommentsForCurrentObject,
  (comments): SearchResult[] => {
    // 1. Створюємо Map для швидкого пошуку будь-якого коментаря (щоб знайти тему по ID)
    const commentMap = new Map(comments.map((c) => [c.id, c]));

    // 2. Групуємо коментарі по темах (потрібно для формування прев'ю самої ТЕМИ)
    const commentsByRoot = new Map<string, Comment[]>();
    comments.forEach((c) => {
      const rootId = c.rootCommentId || c.id;
      if (!commentsByRoot.has(rootId)) commentsByRoot.set(rootId, []);
      commentsByRoot.get(rootId)!.push(c);
    });

    return comments.map((c) => {
      // Визначаємо, чи це тема (якщо немає rootCommentId - це корінь)
      const isTopic = !c.rootCommentId;

      let title = '';
      let content = c.text;
      let displayDateStr = c.createdAt;

      // Статус прочитання (залежить від логіки бекенду, тут спрощено)
      let isRead = c.isRead !== false;
      let isMentioned = !!c.isNotifiedToMeAndUnread;

      if (isTopic) {
        // === ЛОГІКА ДЛЯ ТЕМИ ===
        // Заголовок = Текст теми
        title = c.text;

        // Знаходимо останнє повідомлення в цій темі для прев'ю
        const threadMessages = commentsByRoot.get(c.id) || [];
        const replies = threadMessages.filter((m) => m.id !== c.id);

        const visibleReplies = replies.filter((m) => !m.isHidden);

        if (visibleReplies.length > 0) {
          const lastReply = visibleReplies.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )[0];

          content = `${lastReply.text}`;
          displayDateStr = lastReply.createdAt;
          isRead = lastReply.isRead !== false;

          if (!isMentioned) {
            isMentioned = threadMessages.some(
              (msg) => msg.isNotifiedToMeAndUnread
            );
          }
        } else {
          content = 'Немає коментарів';
          displayDateStr = c.createdAt;
          isRead = c.isRead !== false;
        }
      } else {
        // === ЛОГІКА ДЛЯ ПОВІДОМЛЕННЯ (РЕЗУЛЬТАТ ПОШУКУ) ===

        // 1. Знаходимо батьківську тему
        const rootTopic = c.rootCommentId
          ? commentMap.get(c.rootCommentId)
          : null;

        // 2. Встановлюємо Заголовок = Назва Теми
        if (rootTopic) {
          title = rootTopic.text;
        } else {
          title = 'Тема не знайдена';
        }

        // 3. Контент залишаємо текстом повідомлення, але можна додати автора для ясності
        // Наприклад: "Іван: текст повідомлення"
        content = `${c.text}`;

        // Якщо потрібно просто текст без автора:
        // content = c.text;
      }

      const searchResult: SearchResult = {
        id: c.id,
        authorId: c.authorId,
        title: title,
        content: content,
        date: new Date(displayDateStr)
          .toLocaleString('uk-UA', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
          .replace(', ', ' '),
        timestamp: displayDateStr,
        type: isTopic ? 'topic' : 'message',
        originalCommentId: c.id,
        rootId: isTopic ? c.id : c.rootCommentId!,

        isRead: isRead,
        isMentioned: isMentioned,
        isHidden: c.isHidden,
      };

      return searchResult;
    });
  }
);
// Селектор для отримання батьківського повідомлення (для відображення Reply UI)
// Ми будемо використовувати selectEntities в компоненті, щоб швидко знайти parent по ID.
