import {Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges} from '@angular/core';
import {debounceTime, distinctUntilChanged} from "rxjs/operators";
import {FormBuilder, FormGroup, ReactiveFormsModule} from "@angular/forms";
import {SearchResult} from "../../models/search-result";
import {CommonModule} from "@angular/common";

@Component({
  selector: 'app-search-results',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './search-results.component.html',
  styleUrl: './search-results.component.css'
})
export class SearchResultsComponent implements OnInit, OnChanges {
  @Input() results: SearchResult[] = [];
  @Input() selectedId: string | null = null; // <-- Input для підсвічування обраного
  @Input() isLoading: boolean = false;
  @Input() placeholder: string = 'Пошук...';

  @Output() search = new EventEmitter<string>();
  @Output() resultSelect = new EventEmitter<SearchResult>();
  @Output() clearSearch = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  searchForm!: FormGroup;

  filteredTopics = signal<SearchResult[]>([]);
  filteredMessages = signal<SearchResult[]>([]);

  ngOnInit() {
    this.searchForm = this.fb.group({
      searchQuery: ['']
    });

    this.searchForm.get('searchQuery')?.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe(query => {
        this.onSearchChange(query);
      });

    this.updateFilteredResults();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['results']) {
      this.updateFilteredResults();
    }
  }

  private updateFilteredResults() {
    const topics = this.results.filter(result => result.type === 'topic');
    const messages = this.results.filter(result => result.type === 'message');

    this.filteredTopics.set(topics);
    this.filteredMessages.set(messages);
  }

  onSearchChange(query: string) {
    this.search.emit(query.trim());
  }

  onClearSearch() {
    this.searchForm.patchValue({ searchQuery: '' });
    this.clearSearch.emit(); // Батьківський компонент обробить скидання фільтру
  }

  onResultClick(result: SearchResult) {
    this.resultSelect.emit(result);
  }

  get searchQuery() {
    return this.searchForm?.get('searchQuery')?.value || '';
  }

  get hasSearchQuery() {
    return !!this.searchQuery;
  }

  get hasTopics() {
    return this.filteredTopics().length > 0;
  }

  get hasMessages() {
    return this.filteredMessages().length > 0;
  }

  get hasResults() {
    return this.hasTopics || this.hasMessages;
  }
}
