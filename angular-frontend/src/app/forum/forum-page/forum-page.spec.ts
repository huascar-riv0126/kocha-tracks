import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ForumPage } from './forum-page';
import { StringsService } from '../../core/strings/strings-service/strings-service';
import { ConversationService } from '../conversation-service';
import { MessageService } from '../message-service';
import { ForumConversation } from '../forum-conversation-card/conversation-model';
import { ForumMessage } from '../forum-message-card/message-model';
import {
  ConversationServiceStub,
  MessageServiceStub,
  StringsServiceStub,
} from '@testutils/stubs';

const API_CONVERSATIONS: ForumConversation[] = [
  {
    id: 1,
    title: 'Bloqueo en Av. Ayacucho y Heroínas — manifestación magisterial',
    severity: 'high',
    status: 'active',
    commentCount: 14,
    createdAt: new Date(Date.now() - 25 * 60_000),
  },
  {
    id: 2,
    title: 'Corte de agua en zona Norte deja sin servicio a 3 barrios',
    severity: 'medium',
    status: 'confirmation',
    commentCount: 7,
    createdAt: new Date(Date.now() - 2 * 3_600_000),
  },
  {
    id: 3,
    title: 'Desvío por obras en circunvalación — tráfico fluye con normalidad',
    severity: 'low',
    status: 'finished',
    commentCount: 3,
    createdAt: new Date(Date.now() - 86_400_000),
  },
];

const API_MESSAGES: ForumMessage[] = [
  {
    id: 1,
    author: 'María López',
    role: 'moderator',
    postedAt: new Date(Date.now() - 20 * 60_000),
    body: 'Confirmado. Hay corte total en Ayacucho desde las 09:00.',
    agreeCount: 12,
  },
  {
    id: 2,
    author: 'Carlos Mendoza',
    role: 'verified',
    postedAt: new Date(Date.now() - 15 * 60_000),
    body: 'Paso por la zona, el bloqueo llega hasta la esquina con Baptista.',
    agreeCount: 5,
  },
  {
    id: 3,
    author: 'Ana Flores',
    role: 'citizen',
    postedAt: new Date(Date.now() - 8 * 60_000),
    body: '¿Alguien sabe si también están afectando la salida al norte?',
    agreeCount: 2,
  },
];

describe('ForumPage', () => {
  let fixture: ComponentFixture<ForumPage>;
  let component: ForumPage;
  let conversationService: ConversationServiceStub;
  let messageService: MessageServiceStub;

  beforeEach(async () => {
    conversationService = new ConversationServiceStub();
    conversationService.getAll.mockReturnValue(of(API_CONVERSATIONS.map((item) => ({ ...item }))));

    messageService = new MessageServiceStub();
    messageService.getByConversationId.mockReturnValue(of(API_MESSAGES.map((item) => ({ ...item }))));
    messageService.create.mockImplementation((request: unknown) => {
      const content = (request as { content: string }).content;
      return of({
        id: 99,
        author: 'Usuario',
        role: 'citizen',
        postedAt: new Date(),
        body: content,
        agreeCount: 0,
      });
    });

    await TestBed.configureTestingModule({
      imports: [ForumPage],
      providers: [
        { provide: StringsService, useClass: StringsServiceStub },
        { provide: ConversationService, useValue: conversationService },
        { provide: MessageService, useValue: messageService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ForumPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  // — Estructura general ——————————————————————————————————————————

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load conversations and messages from the API', () => {
    expect(conversationService.getAll).toHaveBeenCalled();
    expect(messageService.getByConversationId).toHaveBeenCalledWith(1);
    expect(component.conversations()).toHaveLength(3);
    expect(component.messages()).toHaveLength(3);
  });

  it('should render the sidebar', () => {
    const sidebar = fixture.nativeElement.querySelector('[data-testid="sidebar"]') as HTMLElement;
    expect(sidebar).toBeTruthy();
  });

  it('should render the detail panel', () => {
    const panel = fixture.nativeElement.querySelector('[data-testid="detail-panel"]') as HTMLElement;
    expect(panel).toBeTruthy();
  });

  it('should render the page title', () => {
    const title = fixture.nativeElement.querySelector('[data-testid="page-title"]') as HTMLElement;
    expect(title).toBeTruthy();
  });

  // — Lista de conversaciones ————————————————————————————————————

  it('should render all API conversations in the sidebar', () => {
    const items = fixture.nativeElement.querySelectorAll('[data-testid="conversation-item"]');
    expect(items.length).toBe(3);
  });

  it('should select a conversation and load its messages when clicking an item', () => {
    const items = fixture.nativeElement.querySelectorAll('[data-testid="conversation-item"]') as NodeListOf<HTMLElement>;
    items[1].click();
    fixture.detectChanges();

    expect(component.selectedConversation()?.id).toBe(2);
    expect(messageService.getByConversationId).toHaveBeenCalledWith(2);
  });

  // — Búsqueda ————————————————————————————————————————————————————

  it('should render the search input', () => {
    const input = fixture.nativeElement.querySelector('[data-testid="search-input"]') as HTMLInputElement;
    expect(input).toBeTruthy();
  });

  it('should filter conversations based on search query', () => {
    component.searchQuery.set('Norte');
    fixture.detectChanges();
    const items = fixture.nativeElement.querySelectorAll('[data-testid="conversation-item"]');
    expect(items.length).toBe(1);
  });

  it('should show the search empty state when no conversations match the search', () => {
    component.searchQuery.set('xyz_no_match_ever');
    fixture.detectChanges();
    const empty = fixture.nativeElement.querySelector('[data-testid="empty-list"]') as HTMLElement;
    expect(empty.textContent?.trim()).toBe('forum.search.empty');
    expect(fixture.nativeElement.textContent).not.toContain('forum.conversations.empty');
  });

  it('should show the conversations empty state when there are no conversations', () => {
    component.conversations.set([]);
    fixture.detectChanges();
    const empty = fixture.nativeElement.querySelector('[data-testid="empty-list"]') as HTMLElement;
    expect(empty.textContent?.trim()).toBe('forum.conversations.empty');
    expect(fixture.nativeElement.textContent).not.toContain('forum.search.empty');
  });

  it('should show skeletons and hide empty states while conversations are loading', () => {
    component.loadingConversations.set(true);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="conversation-list-skeleton"]'),
    ).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="empty-list"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelectorAll('[data-testid="conversation-item"]'),
    ).toHaveLength(0);
  });

  // — Panel de detalle —————————————————————————————————————————

  it('should render the detail header with selected conversation title', () => {
    const title = fixture.nativeElement.querySelector('[data-testid="detail-title"]') as HTMLElement;
    expect(title.textContent?.trim()).toBe(component.selectedConversation()?.title);
  });

  it('should render the messages section', () => {
    const section = fixture.nativeElement.querySelector('[data-testid="messages-section"]') as HTMLElement;
    expect(section).toBeTruthy();
  });

  it('should render all messages returned by the API', () => {
    const items = fixture.nativeElement.querySelectorAll('[data-testid="message-item"]');
    expect(items.length).toBe(3);
  });

  it('should show the messages empty state when a conversation has no messages', () => {
    component.messages.set([]);
    fixture.detectChanges();
    const empty = fixture.nativeElement.querySelector('[data-testid="messages-empty"]') as HTMLElement;
    expect(empty.textContent?.trim()).toBe('forum.messages.empty');
    expect(fixture.nativeElement.querySelector('[data-testid="messages-skeleton"]')).toBeNull();
  });

  it('should show skeletons and hide the messages empty state while messages are loading', () => {
    component.loadingMessages.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="messages-skeleton"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="messages-empty"]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="message-item"]')).toHaveLength(0);
  });

  // — Área de comentario ——————————————————————————————————————————

  it('should render the comment textarea', () => {
    const textarea = fixture.nativeElement.querySelector('[data-testid="comment-textarea"]') as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
  });

  it('should render the submit button disabled until there is text', () => {
    const btn = fixture.nativeElement.querySelector('[data-testid="comment-submit"]') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('should update newComment signal on textarea input', () => {
    const textarea = fixture.nativeElement.querySelector('[data-testid="comment-textarea"]') as HTMLTextAreaElement;
    textarea.value = 'Mi comentario de prueba';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.newComment()).toBe('Mi comentario de prueba');
  });

  it('should post a new comment through the API', () => {
    component.newComment.set('  Comentario enviado  ');
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('[data-testid="comment-submit"]') as HTMLButtonElement;
    expect(btn.disabled).toBe(false);

    btn.click();
    fixture.detectChanges();

    expect(messageService.create).toHaveBeenCalledWith({
      authorId: 1,
      conversationId: 1,
      content: 'Comentario enviado',
    });
    expect(component.newComment()).toBe('');
    expect(component.messages()).toHaveLength(4);
    expect(component.conversations()[0].commentCount).toBe(15);
  });
});
