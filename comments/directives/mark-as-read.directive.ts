import {
  Directive,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  Output,
} from '@angular/core';

@Directive({
  selector: '[appMarkAsRead]',
  standalone: true,
})
export class MarkAsReadDirective {
  @Input() isRead = false;
  @Input() isMine = false;
  @Input() messageId!: string;
  @Input() topicId!: string | null;

  @Output() visible = new EventEmitter<{
    topicId: string;
    messageId: string;
  }>();

  private element = inject(ElementRef);
  private observer: IntersectionObserver | undefined;

  ngOnInit(): void {
    if (this.shouldObserve()) {
      this.startObserving();
    }
  }

  ngOnDestroy(): void {
    this.stopObserving();
  }
  // Якщо статус змінився (наприклад, стало прочитаним через сокет), припиняємо стежити
  ngOnChanges(): void {
    if (!this.shouldObserve()) {
      this.stopObserving();
    } else {
      // Якщо чомусь стало непрочитаним знову - починаємо стежити
      this.startObserving();
    }
  }

  private shouldObserve(): boolean {
    return !this.isRead && !this.isMine;
  }

  private startObserving(): void {
    if (this.observer) return; // Вже стежимо

    // Використовуємо threshold 0.5 (50% повідомлення має бути видно)
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.visible.emit({
              topicId: this.topicId + '',
              messageId: this.messageId,
            });
            this.stopObserving(); // Більше не треба стежити
          }
        });
      },
      {
        threshold: 0.5,
      }
    );

    this.observer.observe(this.element.nativeElement);
  }

  private stopObserving(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = undefined;
    }
  }
}
