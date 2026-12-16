import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../../shared/button/button';
import { ForumMessage } from './message-model';
import { formatRelativeTime } from '../forum-time';

@Component({
  selector: 'app-forum-message-card',
  templateUrl: './forum-message-card.html',
  imports: [TranslocoPipe, Button],
})
export class ForumMessageCard {
  private readonly transloco = inject(TranslocoService);

  message = input.required<ForumMessage>();
  readonly locale = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang() || 'es',
  });

  readonly initial = computed(() => this.message().author.charAt(0).toUpperCase());

  readonly isModerator = computed(() => this.message().role === 'moderator');
  readonly isVerified  = computed(() => this.message().role === 'verified');
  readonly body = computed(() => {
    this.locale();
    const message = this.message();
    return message.bodyTranslationKey
      ? this.transloco.translate(message.bodyTranslationKey)
      : message.body;
  });

  readonly timeAgo = computed(() => {
    return formatRelativeTime(this.message().postedAt, this.locale());
  });
}
