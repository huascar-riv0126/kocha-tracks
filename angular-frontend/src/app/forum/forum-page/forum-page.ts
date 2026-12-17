import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ForumConversationCard } from '../forum-conversation-card/forum-conversation-card';
import { ForumMessageCard } from '../forum-message-card/forum-message-card';
import { ForumConversation } from '../forum-conversation-card/conversation-model';
import { ForumMessage } from '../forum-message-card/message-model';
import { formatForumDate } from '../forum-time';

const MOCK_CONVERSATIONS: ForumConversation[] = [
  {
    id: 1,
    title: 'Bloqueo en Av. Ayacucho y Heroínas — manifestación magisterial',
    titleTranslationKey: 'forum.mock.conversation.1.title',
    severity: 'high',
    status: 'active',
    commentCount: 14,
    createdAt: new Date(Date.now() - 25 * 60_000),
  },
  {
    id: 2,
    title: 'Corte de agua en zona Norte deja sin servicio a 3 barrios',
    titleTranslationKey: 'forum.mock.conversation.2.title',
    severity: 'medium',
    status: 'confirmation',
    commentCount: 7,
    createdAt: new Date(Date.now() - 2 * 3_600_000),
  },
  {
    id: 3,
    title: 'Desvío por obras en circunvalación — tráfico fluye con normalidad',
    titleTranslationKey: 'forum.mock.conversation.3.title',
    severity: 'low',
    status: 'finished',
    commentCount: 3,
    createdAt: new Date(Date.now() - 86_400_000),
  },
];

const MOCK_MESSAGES: ForumMessage[] = [
  {
    id: 1,
    author: 'María López',
    role: 'moderator',
    postedAt: new Date(Date.now() - 20 * 60_000),
    body: 'Confirmado. Hay corte total en Ayacucho desde las 09:00. Recomendamos rutas alternativas por Blanco Galindo.',
    bodyTranslationKey: 'forum.mock.message.1.body',
    agreeCount: 12,
  },
  {
    id: 2,
    author: 'Carlos Mendoza',
    role: 'verified',
    postedAt: new Date(Date.now() - 15 * 60_000),
    body: 'Paso por la zona, el bloqueo llega hasta la esquina con Baptista. Los colectivos 103 están desviando por Lanza.',
    bodyTranslationKey: 'forum.mock.message.2.body',
    agreeCount: 5,
  },
  {
    id: 3,
    author: 'Ana Flores',
    role: 'citizen',
    postedAt: new Date(Date.now() - 8 * 60_000),
    body: '¿Alguien sabe si también están afectando la salida al norte? Necesito llegar al aeropuerto.',
    bodyTranslationKey: 'forum.mock.message.3.body',
    agreeCount: 2,
  },
];

@Component({
  selector: 'app-forum-page',
  templateUrl: './forum-page.html',
  imports: [TranslocoPipe, ForumConversationCard, ForumMessageCard],
})
export class ForumPage {
  private readonly transloco = inject(TranslocoService);
  readonly locale = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang() || 'es',
  });

  readonly conversations = signal<ForumConversation[]>(MOCK_CONVERSATIONS);
  readonly messages = signal<ForumMessage[]>(MOCK_MESSAGES);

  readonly selectedConversation = signal<ForumConversation>(MOCK_CONVERSATIONS[0]);

  readonly searchQuery = signal('');

  readonly filteredConversations = computed(() => {
    this.locale();
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return this.conversations();
    return this.conversations().filter(c =>
      c.title.toLowerCase().includes(query) ||
      (c.titleTranslationKey !== undefined &&
        this.transloco.translate(c.titleTranslationKey).toLowerCase().includes(query)),
    );
  });
  readonly selectedConversationTitle = computed(() => {
    this.locale();
    const conversation = this.selectedConversation();
    return conversation.titleTranslationKey
      ? this.transloco.translate(conversation.titleTranslationKey)
      : conversation.title;
  });
  readonly selectedConversationDate = computed(() =>
    formatForumDate(this.selectedConversation().createdAt, this.locale()),
  );

  selectConversation(conv: ForumConversation): void {
    this.selectedConversation.set(conv);
  }

  onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  newComment = signal('');

  onCommentInput(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.newComment.set(textarea.value);
  }
}
