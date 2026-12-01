import type { ConversationResponseDto, MessageResponseDto } from '../dtos/forum.dto';
import { toForumConversation, toForumMessage } from './forum.mapper';

describe('forum.mapper', () => {
  const base: ConversationResponseDto = {
    id: 3,
    userId: 1,
    name: 'Derrumbe en Av. América',
    started: '2026-11-01T10:00:00',
    state: 'OPEN',
    approval: 10,
    disapproval: 2,
  };

  it('convierte una conversación abierta con severidad baja', () => {
    const result = toForumConversation(base, 4);

    expect(result).toMatchObject({
      id: 3,
      title: 'Derrumbe en Av. América',
      status: 'active',
      severity: 'low',
      commentCount: 4,
    });
    expect(result.createdAt).toEqual(new Date('2026-11-01T10:00:00'));
  });

  it('mapea estados y calcula severidad con la heurística de votos', () => {
    expect(toForumConversation({ ...base, state: 'CLOSED' }).status).toBe('finished');
    expect(toForumConversation({ ...base, state: 'CONFIRMATION' }).status).toBe('confirmation');
    expect(toForumConversation({ ...base, disapproval: 12 }).severity).toBe('medium');
    expect(toForumConversation({ ...base, disapproval: 30 }).severity).toBe('high');
  });

  it('convierte mensajes con valores por defecto documentados', () => {
    const dto: MessageResponseDto = { id: 11, content: 'Cuidado con el derrumbes' };

    expect(toForumMessage(dto)).toEqual({
      id: 11,
      author: 'Usuario',
      role: 'citizen',
      postedAt: new Date(0),
      body: 'Cuidado con el derrumbes',
      agreeCount: 0,
    });
  });

  it('permite completar los campos que el backend no devuelve', () => {
    const postedAt = new Date('2026-11-02T12:00:00');
    const result = toForumMessage({ id: 12, content: 'Ya está señalizado' }, {
      author: 'María',
      role: 'moderator',
      postedAt,
      agreeCount: 5,
    });

    expect(result.author).toBe('María');
    expect(result.role).toBe('moderator');
    expect(result.postedAt).toBe(postedAt);
    expect(result.agreeCount).toBe(5);
  });
});
