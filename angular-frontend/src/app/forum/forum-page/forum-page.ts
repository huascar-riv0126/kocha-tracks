import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { LoadingSkeleton } from '../../shared/loading-skeleton/loading-skeleton';
import { GetStringsPipe } from '../../core/strings/get-strings-pipe';
import { ForumConversationCard } from '../forum-conversation-card/forum-conversation-card';
import { ForumMessageCard } from '../forum-message-card/forum-message-card';
import { ForumConversation } from '../forum-conversation-card/conversation-model';
import { ForumMessage } from '../forum-message-card/message-model';
import { apiErrorKey, asApiError, ApiError } from '../../core/api/api-error.model';
import { ConversationService } from '../conversation-service';
import { MessageService } from '../message-service';
import { currentUser } from '../../user/user-service';

/** Fallback while there is no authenticated session; the backend requires an author id. */
const DEFAULT_USER_ID = 1;

@Component({
  selector: 'app-forum-page',
  templateUrl: './forum-page.html',
  imports: [GetStringsPipe, LoadingSkeleton, ForumConversationCard, ForumMessageCard, DatePipe],
})
export class ForumPage {
  private readonly conversationService = inject(ConversationService);
  private readonly messageService = inject(MessageService);

  readonly conversations = signal<ForumConversation[]>([]);
  readonly messages = signal<ForumMessage[]>([]);
  readonly selectedConversation = signal<ForumConversation | null>(null);

  readonly searchQuery = signal('');
  readonly newComment = signal('');
  readonly loadingConversations = signal(true);
  readonly loadingMessages = signal(false);
  readonly saving = signal(false);
  readonly requestError = signal<ApiError | null>(null);

  readonly errorKey = computed(() => {
    const error = this.requestError();
    return error ? apiErrorKey(error) : null;
  });

  readonly conversationEmptyKey = computed(() =>
    this.conversations().length === 0 ? 'forum.conversations.empty' : 'forum.search.empty',
  );

  readonly filteredConversations = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return this.conversations();
    return this.conversations().filter((conversation) =>
      conversation.title.toLowerCase().includes(query),
    );
  });

  constructor() {
    this.loadConversations();
  }

  selectConversation(conversation: ForumConversation): void {
    this.selectedConversation.set(conversation);
    this.loadMessages(conversation.id);
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  onCommentInput(event: Event): void {
    this.newComment.set((event.target as HTMLTextAreaElement).value);
  }

  sendMessage(): void {
    const content = this.newComment().trim();
    const conversation = this.selectedConversation();
    if (!content || !conversation || this.saving()) return;

    this.saving.set(true);
    this.requestError.set(null);
    this.messageService
      .create({ authorId: this.userId(), conversationId: conversation.id, content })
      .subscribe({
        next: (message) => {
          this.messages.update((items) => [...items, message]);
          this.conversations.update((items) =>
            items.map((item) =>
              item.id === conversation.id
                ? { ...item, commentCount: item.commentCount + 1 }
                : item,
            ),
          );
          this.newComment.set('');
          this.saving.set(false);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.requestError.set(asApiError(error));
        },
      });
  }

  private loadConversations(): void {
    this.requestError.set(null);
    this.conversationService.getAll().subscribe({
      next: (conversations) => {
        this.conversations.set(conversations);
        this.selectedConversation.set(conversations[0] ?? null);
        this.loadingConversations.set(false);
        if (conversations[0]) this.loadMessages(conversations[0].id);
      },
      error: (error: unknown) => {
        this.requestError.set(asApiError(error));
        this.loadingConversations.set(false);
      },
    });
  }

  private loadMessages(conversationId: number): void {
    this.loadingMessages.set(true);
    this.requestError.set(null);
    this.messageService.getByConversationId(conversationId).subscribe({
      next: (messages) => {
        this.messages.set(messages);
        this.loadingMessages.set(false);
      },
      error: (error: unknown) => {
        this.messages.set([]);
        this.loadingMessages.set(false);
        this.requestError.set(asApiError(error));
      },
    });
  }

  private userId(): number {
    return currentUser()?.id ?? DEFAULT_USER_ID;
  }
}
