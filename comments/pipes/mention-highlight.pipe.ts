import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Pipe({
  name: 'mentionHighlight',
  standalone: true
})
export class MentionHighlightPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(text: string): SafeHtml {
    if (!text) return text;

    // Регулярний вираз для пошуку @Ім'я
    // \w+ - букви, цифри. Якщо імена можуть мати пробіли, регулярка буде складніша.
    // Простий варіант для імен без пробілів або з перевіркою
    const mentionRegex = /@([\w\u0400-\u04FF]+)/g;

    // Замінюємо на HTML span
    const highlighted = text.replace(mentionRegex, (match) => {
      return `<span class="mention-highlight">${match}</span>`;
    });

    return this.sanitizer.bypassSecurityTrustHtml(highlighted);
  }

}
