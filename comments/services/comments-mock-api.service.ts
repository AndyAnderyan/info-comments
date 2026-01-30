import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

import { map, Observable } from 'rxjs';

import { PaginatedResponse } from '../models/paginated-response.model';
import { CommentCreateDto } from '../dto/comment-create.dto';
import { CommentUpdateDto } from '../dto/comment-update.dto';
import { User } from '../models/user.model';
import { Comment } from '../models/comment.model';
import { LoaderService } from '../../../../shared/loader.service';
// import { AuthService } from './auth.service';
import { AuthService } from '../../../../_core/services/auth/auth.service';

@Injectable({
  providedIn: 'root',
})
export class CommentsMockApiService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private readonly loaderService = inject(LoaderService);

  private readonly API_URL = 'http://localhost:3000/comments';
  private readonly USERS_API_URL = 'http://localhost:3000/users';

  // TODO: (переробити) Отримуємо коментарі
  getComments(
    objectTypeId: string,
    objectId: string | number,
    page: number = 1,
    limit: number = 99999
  ): Observable<PaginatedResponse<Comment>> {
    const params = new HttpParams()
      .set('objectTypeId', objectTypeId)
      .set('objectId', objectId)
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('sortBy', 'createdAt')
      .set('sortOrder', 'DESC')
      .set('isShowHidden', 'true');

    return this.http.get<PaginatedResponse<Comment>>(this.API_URL, { params });
  }

  addComment(payload: CommentCreateDto): Observable<Comment> {
    return this.http.post<Comment>(this.API_URL, payload);
  }

  updateComment(id: string, payload: CommentUpdateDto): Observable<Comment> {
    return this.http.put<Comment>(`${this.API_URL}/${id}`, payload);
  }

  hideComment(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }

  showComment(id: string): Observable<void> {
    return this.http.patch<void>(`${this.API_URL}/${id}/show`, {});
  }

  deleteComment(id: string): Observable<void> {
    const params = new HttpParams().set('hardDelete', 'true');
    return this.http.delete<void>(`${this.API_URL}/${id}`, { params });
  }

  pinComment(id: string): Observable<Comment> {
    return this.http.patch<Comment>(`${this.API_URL}/${id}/pin`, {});
  }

  unpinComment(id: string): Observable<Comment> {
    return this.http.patch<Comment>(`${this.API_URL}/${id}/unpin`, {});
  }

  markAsRead(id: string): Observable<void> {
    return this.http.post<void>(`${this.API_URL}/${id}/read`, {});
  }

  getRecipients(): Observable<User[]> {
    // const mockRecipients: User[] = [
    //   { id: '1', name: 'Олександр Петренко', email: 'o.petrenko@example.com', role: 'admin' },
    //   { id: '2', name: 'Марія Коваленко', email: 'm.kovalenko@example.com', role: 'user' },
    //   { id: '3', name: 'Іван Сидоренко', email: 'i.sydorenko@example.com', role: 'user' }
    // ] as any

    return this.http
      .get<PaginatedResponse<User>>(`${this.USERS_API_URL}/search`)
      .pipe(map((r) => r.data));
    // return of(mockRecipients);
  }
}
