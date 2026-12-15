import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { GetStringsPipe } from '../../core/strings/get-strings-pipe';
import { Button } from '../../shared/button/button';
import { ForumMessage } from './message-model';
import { formatRelativeTime } from '../forum-time';

@Component({
  selector: 'app-forum-message-card',
  templateUrl: './forum-message-card.html',
  imports: [GetStringsPipe, Button],
})
export class ForumMessageCard {
  private readonly transloco = inject(TranslocoService, { optional: true });

  message = input.required<ForumMessage>();
  readonly locale = this.transloco
    ? toSignal(this.transloco.langChanges$, {
        initialValue: this.transloco.getActiveLang() || 'es',
      })
    : signal('es');

  readonly initial = computed(() => this.message().author.charAt(0).toUpperCase());

  readonly isModerator = computed(() => this.message().role === 'moderator');
  readonly isVerified  = computed(() => this.message().role === 'verified');

  readonly timeAgo = computed(() => {
    return formatRelativeTime(this.message().postedAt, this.locale());
  });
}
