import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

@Component({
  selector: 'app-topic-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './topic-form.component.html',
  styleUrl: './topic-form.component.css',
})
export class TopicFormComponent {
  @Input() placeholder: string = 'Напишіть тему обговорення';
  @Input() disabled: boolean = false;

  @Output() back = new EventEmitter<void>();
  @Output() create = new EventEmitter<{ topic: string }>();

  private fb = inject(FormBuilder);
  topicForm!: FormGroup;

  get topicControl() {
    return this.topicForm.get('topic');
  }

  ngOnInit(): void {
    this.topicForm = this.fb.group({
      topic: ['', [Validators.required, Validators.maxLength(2000)]],
    });
  }

  onBack(): void {
    this.back.emit();
  }

  onCreate(): void {
    if (this.topicForm.valid) {
      const topic = this.topicControl?.value.trim();
      if (topic) {
        this.create.emit({ topic });
        this.topicForm.reset();
      }
    }
  }

  get isCreateDisabled(): boolean {
    return (
      this.topicForm.invalid ||
      this.disabled ||
      !this.topicControl?.value?.trim()
    );
  }
}
