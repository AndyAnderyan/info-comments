import { AuthService } from 'src/app/_core/services/auth/auth.service';
import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { AsyncPipe, CommonModule } from '@angular/common';
import {
  ACTION_PERMISSIONS,
  PERMISSIONS,
} from 'src/app/_core/services/auth/permission.config';

import { Comment } from '../../models/comment.model';
import { MentionHighlightPipe } from '../../pipes/mention-highlight.pipe';
import {
  COMMENTS_ADMIN_PERMISSIONS,
  COMMENTS_PERMISSIONS,
} from '../../services/comments-permissions';

@Component({
  selector: 'app-message-item',
  standalone: true,
  imports: [CommonModule, AsyncPipe, MentionHighlightPipe],
  templateUrl: './message-item.component.html',
  styleUrl: './message-item.component.css',
})
export class MessageItemComponent {
  private authService = inject(AuthService);

  @Input({ required: true }) message!: Comment;
  @Input() isMine = false;
  @Input() currentUserId: string | null | undefined = null;
  @Input() currentFullName: string | null | undefined = null;

  @Output() reply = new EventEmitter<Comment>();
  @Output() pin = new EventEmitter<Comment>();
  @Output() hide = new EventEmitter<Comment>();
  @Output() edit = new EventEmitter<Comment>();
  @Output() delete = new EventEmitter<Comment>();
  @Output() quoteClick = new EventEmitter<string>();

  public canEdit$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_PERMISSIONS.CAN_EDIT
  );

  public canHide$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_PERMISSIONS.CAN_HIDE
  );

  public canEditHidden$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_PERMISSIONS.CAN_EDIT_HIDDEN
  );

  public canAdminComments$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_ADMIN_PERMISSIONS.CAN_VIEW
  );

  public canAdminEdit$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_ADMIN_PERMISSIONS.CAN_EDIT
  );

  public canAdminHide$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_ADMIN_PERMISSIONS.CAN_HIDE
  );

  public canAdminEditHidden$ =
    this.authService.isCustomAccessComponentAvailable(
      COMMENTS_ADMIN_PERMISSIONS.CAN_EDIT_HIDDEN
    );

  public canAdminDelete$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_ADMIN_PERMISSIONS.CAN_DELETE
  );

  isMenuOpen = false;

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.isMenuOpen = !this.isMenuOpen;
  }

  closeMenu(): void {
    this.isMenuOpen = false;
  }

  onAction(action: 'reply' | 'pin' | 'hide' | 'edit' | 'delete'): void {
    this.closeMenu();
    switch (action) {
      case 'reply':
        this.reply.emit(this.message);
        break;
      case 'pin':
        this.pin.emit(this.message);
        break;
      case 'hide':
        this.hide.emit(this.message);
        break;
      case 'edit':
        this.edit.emit(this.message);
        break;
      case 'delete':
        this.delete.emit(this.message);
        break;
    }
  }

  onQuoteClick(): void {
    if (this.message.parent) {
      this.quoteClick.emit(this.message.parent.id);
    }
  }
}
