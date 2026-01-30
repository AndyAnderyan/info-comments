import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

import { map, Observable, of } from 'rxjs';

import { PaginatedResponse } from '../models/paginated-response.model';
import { CommentCreateDto } from '../dto/comment-create.dto';
import { CommentUpdateDto } from '../dto/comment-update.dto';
import { User } from '../models/user.model';
import { Comment } from '../models/comment.model';
import { LoaderService } from '../../../../shared/loader.service';
import { CommentApiDto } from '../dto/api/comment.api.dto';
import { AuthService } from '../../../../_core/services/auth/auth.service';
import { CommentReplyApiDto } from '../dto/api/comment-reply.api.dto';
import { CommentCreateApiDto } from '../dto/api/comment.create.api.dto';
import { CommentReplyCreateApiDto } from '../dto/api/comment-reply.create.api.dto';
import { CommentUpdateReplyApiDto } from '../dto/api/comment-update-reply.api.dto';
import { environment } from '../../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CommentsApiService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private readonly loaderService = inject(LoaderService);

  public getComments(
    objectTypeId: string,
    objectId: string | number
  ): Observable<PaginatedResponse<Comment>> {
    this.loaderService.show();
    const params = {
      // objectModule: Layers.Parking,
      objectModule: objectTypeId,
      objectId: objectId,
    };

    return this.http
      .get<
        CommentApiDto[]
      >(`${environment.commentsServiceApiUrl}/comments`, { params })
      .pipe(
        map((data) => {
          console.log(data);
          const mapped = data.map((c) => {
            return this.mapCommentApiDtoToComment({
              ...c,
              objectModule: objectTypeId,
              objectId: objectId,
            });
          });

          console.log(mapped);

          return {
            data: mapped,
            total: 99999,
            page: 1,
            limit: 99999,
          };
        })
      );
    // .pipe(finalize(() => this.loaderService.hide()));
  }

  public addComment({
    rootCommentId,
    ...commentCreateDto
  }: CommentCreateDto): Observable<Comment> {
    this.loaderService.show();
    if (!rootCommentId) {
      return this.http
        .post<CommentApiDto>(
          `${environment.commentsServiceApiUrl}/comments`,
          this.mapCommentCreateDtoToCommentCreateApiDto({
            rootCommentId,
            ...commentCreateDto,
          })
        )
        .pipe(
          map((commentApiDto) => {
            return this.mapCommentApiDtoToComment(commentApiDto);
          })
        );
      // .pipe(finalize(() => this.loaderService.hide()));
    } else {
      return this.http
        .post<CommentReplyApiDto>(
          `${environment.commentsServiceApiUrl}/comments/${rootCommentId}/replies`,
          this.mapCommentCreateDtoToCommentReplyCreateApiDto({
            rootCommentId,
            ...commentCreateDto,
          })
        )
        .pipe(
          map((commentReplyApiDto) => {
            return this.mapCommentReplyApiDtoToComment({
              ...commentReplyApiDto,
            });
          })
        );
      // .pipe(finalize(() => this.loaderService.hide()));
    }
  }

  updateComment(
    commentId: string | null,
    replyId: string | null,
    payload: CommentUpdateDto
  ): Observable<Comment> {
    return this.http
      .patch<CommentReplyApiDto>(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/replies/${replyId}`,
        this.mapCommentUpdateDtoToCommentUpdateReplyApiDto(commentId, payload)
      )
      .pipe(
        map((commentReplyApiDto) => {
          return this.mapCommentReplyApiDtoToComment({
            ...commentReplyApiDto,
          });
        })
      );
  }

  hideComment(
    commentId: string | null,
    replyId: string | null
  ): Observable<void> {
    if (!replyId) {
      return this.http.post<void>(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/hide`,
        {}
      );
    } else {
      return this.http.post<void>(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/replies/${replyId}/hide`,
        {}
      );
    }
  }

  showComment(
    commentId: string | null,
    replyId: string | null
  ): Observable<void> {
    if (!replyId) {
      return this.http.post<void>(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/unhide`,
        {}
      );
    } else {
      return this.http.post<void>(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/replies/${replyId}/unhide`,
        {}
      );
    }
  }

  deleteComment(
    commentId: string | null,
    replyId: string | null
  ): Observable<void> {
    const params = new HttpParams().set('hardDelete', 'true');
    // return this.http.delete<void>(`${this.API_URL}/${id}`, { params });
    return this.http.delete<void>(
      `${environment.commentsServiceApiUrl}/comments/${commentId}/replies/${replyId}/delete`,
      { params }
    );
  }

  pinComment(
    commentId: string | null,
    replyId: string | null
  ): Observable<unknown> {
    // return this.http.patch<Comment>(`${this.API_URL}/${id}/pin`, {});
    if (replyId) {
      return this.http.post(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/replies/${replyId}/pin`,
        {}
      );
    }
    return of({});
  }

  unpinComment(
    commentId: string | null,
    replyId: string | null
  ): Observable<unknown> {
    // return this.http.post<void>(`${this.API_URL}/${commentId}/read`, {});
    if (replyId) {
      return this.http.post(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/replies/${replyId}/pin`,
        {}
      );
    }
    return of({});
  }

  markAsRead(commentId: string, replyId: string | null): Observable<unknown> {
    // return this.http.post<void>(`${this.API_URL}/${commentId}/read`, {});
    if (replyId) {
      return this.http.post(
        `${environment.commentsServiceApiUrl}/comments/${commentId}/replies/${replyId}/read`,
        {}
      );
    }
    return of({});
  }

  getRecipients(): Observable<User[]> {
    return this.http.get<User[]>(
      `${environment.commentsServiceApiUrl}/comments/list/filters/authors`
    );
  }

  mapCommentCreateDtoToCommentCreateApiDto(
    c: CommentCreateDto
  ): CommentCreateApiDto {
    return {
      objectModule: c?.objectTypeId ? c?.objectTypeId : null,
      objectId: +c?.objectId ? +c?.objectId : null,
      objectName: c?.objectName ? c?.objectName : null,

      objectLat: c?.objectLat ? c?.objectLat : 50,
      objectLon: c?.objectLon ? c?.objectLon : 30,

      tags: c?.recipientIds ? c?.recipientIds : null,

      text: c?.text ? c?.text : null,
    };
  }

  mapCommentCreateDtoToCommentReplyCreateApiDto(
    c: CommentCreateDto
  ): CommentReplyCreateApiDto {
    return {
      text: c?.text,
      parentReplyId: c?.parentId ? +c?.parentId : null,
      tags: c?.recipientIds,
    };
  }

  mapCommentApiDtoToComment(c: CommentApiDto): Comment {
    const result = {
      id: c?.id,
      text: c?.text,

      objectId: c?.objectId ?? null,
      objectTypeId: c?.objectModule ?? null,

      author: c?.author,
      authorId: c?.author?.name,

      createdAt: c?.createdAt,
      updatedAt: c?.updatedAt,

      rootCommentId: c?.commentId,
      parentId: c?.parentId,
      parent: c?.parent,

      isPinned: c?.isPinned ?? false,
      isHidden: c?.hidden ?? false,
      isRead: c?.isViewedByUser ?? false,
      isNotifiedToMeAndUnread: false,

      recipientsIds: [],
      recipients: [],
    } as unknown as Comment;
    console.log(result);
    return result;
  }

  mapCommentReplyApiDtoToComment(c: CommentReplyApiDto): Comment {
    const id = c.id;
    const result = {
      id,
      text: c?.text,

      objectId: c?.comment?.objectId,
      objectTypeId: c?.comment?.objectModule,

      author: c?.author,
      authorId: c?.author?.name,

      createdAt: c?.createdAt,
      updatedAt: c?.updatedAt,

      rootCommentId: c?.comment?.id ?? null,
      parentId: c?.parent?.id,
      parent: c?.parent,

      isPinned: c?.isPinned ?? false,
      isHidden: c?.hidden ?? false,
      isRead: true,

      recipientsIds: c?.tags ?? [],
      recipients: c?.tags,
    } as unknown as Comment;
    console.log(result);
    return result;
  }

  private mapCommentUpdateDtoToCommentUpdateReplyApiDto(
    commentId: string | null,
    payload: CommentUpdateDto
  ): CommentUpdateReplyApiDto {
    return {
      text: payload?.text ? payload?.text : null,
      parentReplyId: commentId ? commentId : null,
    };
  }
}
