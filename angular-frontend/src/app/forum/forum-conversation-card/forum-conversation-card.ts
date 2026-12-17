import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { TranslocoPipe } from '@jsverse/transloco';
import { ForumConversation, ForumSeverity, ForumStatus } from './conversation-model';
import { formatRelativeTime } from '../forum-time';

const SEVERITY_BADGE: Record<ForumSeverity, { classes: string; labelKey: string }> = {
  high:   { classes: 'bg-status-danger-100 text-status-danger-500',   labelKey: 'forum.severity.high' },
  medium: { classes: 'bg-accent-warning-100 text-accent-warning-600', labelKey: 'forum.severity.medium' },
  low:    { classes: 'bg-status-success-100 text-status-success-600', labelKey: 'forum.severity.low' },
};

const STATUS_BADGE: Record<ForumStatus, { classes: string; labelKey: string }> = {
  active:       { classes: 'bg-status-danger-100 text-status-danger-500',   labelKey: 'forum.status.active' },
  finished:     { classes: 'bg-status-success-100 text-status-success-600', labelKey: 'forum.status.finished' },
  confirmation: { classes: 'bg-accent-warning-100 text-accent-warning-600', labelKey: 'forum.status.confirmation' },
};

const BADGE_BASE =
  'inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none';

@Component({
  selector: 'app-forum-conversation-card',
  templateUrl: './forum-conversation-card.html',
  imports: [TranslocoPipe],
})
export class ForumConversationCard {
  private readonly transloco = inject(TranslocoService);

  conversation = input.required<ForumConversation>();
  readonly locale = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang() || 'es',
  });
  readonly title = computed(() => {
    this.locale();
    const conversation = this.conversation();
    return conversation.titleTranslationKey
      ? this.transloco.translate(conversation.titleTranslationKey)
      : conversation.title;
  });

  readonly severityConfig = computed(() => SEVERITY_BADGE[this.conversation().severity]);
  readonly statusConfig   = computed(() => STATUS_BADGE[this.conversation().status]);

  readonly severityBadgeClass = computed(() => `${BADGE_BASE} ${this.severityConfig().classes}`);
  readonly statusBadgeClass   = computed(() => `${BADGE_BASE} ${this.statusConfig().classes}`);

  readonly timeAgo = computed(() => {
    return formatRelativeTime(this.conversation().createdAt, this.locale());
  });
}
