import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { AsyncPipe, CommonModule } from '@angular/common';
import { AuthService } from 'src/app/_core/services/auth/auth.service';

import { TopicFormComponent } from '../topic-form/topic-form.component';
import { SearchResultsComponent } from '../search-results/search-results.component';
import { SearchResult } from '../../models/search-result';
import { COMMENTS_PERMISSIONS } from '../../services/comments-permissions';

@Component({
  selector: 'app-topic-list',
  standalone: true,
  imports: [
    CommonModule,
    AsyncPipe,
    TopicFormComponent,
    SearchResultsComponent,
  ],
  templateUrl: './topic-list.component.html',
  styleUrl: './topic-list.component.css',
})
export class TopicListComponent {
  private authService = inject(AuthService);

  public canCreateTopic$ = this.authService.isCustomAccessComponentAvailable(
    COMMENTS_PERMISSIONS.CAN_CREATE
  );
  // @Input() topics: Comment[] = [];
  @Input() searchResults: SearchResult[] = [];
  @Input() selectedTopicId: string | null = null;

  // @Output() selectTopic = new EventEmitter<string>();
  @Output() selectResult = new EventEmitter<SearchResult>();
  @Output() search = new EventEmitter<string>();
  @Output() clearSearch = new EventEmitter<void>();

  // Події форми створення
  @Output() createTopicStart = new EventEmitter<void>();
  @Output() createTopicSubmit = new EventEmitter<{ topic: string }>();
  @Output() createTopicCancel = new EventEmitter<void>();

  get isCreating(): boolean {
    return this.selectedTopicId === 'new';
  }
}
