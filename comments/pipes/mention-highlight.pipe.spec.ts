import { TestBed } from '@angular/core/testing';

import { MentionHighlightPipe } from './mention-highlight.pipe';

describe('MentionHighlightPipe', () => {
  let pipe: MentionHighlightPipe;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MentionHighlightPipe],
    });

    pipe = TestBed.inject(MentionHighlightPipe);
  });

  it('should create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('should highlight mentions', () => {
    const result = pipe.transform('Hello @John');
    expect(result.toString()).toContain(
      '<span class="mention-highlight">@John</span>'
    );
  });
});
