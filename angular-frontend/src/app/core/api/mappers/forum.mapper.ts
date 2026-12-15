import type {
  ForumConversation,
  ForumSeverity,
  ForumStatus,
} from '../../../forum/forum-conversation-card/conversation-model';
import type {
  ForumMessage,
  ForumUserRole,
} from '../../../forum/forum-message-card/message-model';
import type {
  ConversationResponseDto,
  MessageResponseDto,
} from '../dtos/forum.dto';

function toStatus(state: string): ForumStatus {
  const value = (state ?? '').trim().toUpperCase();
  if (['CLOSED', 'FINISHED', 'CERRADO', 'RESUELTO'].includes(value)) return 'finished';
  if (['CONFIRMATION', 'CONFIRMACION'].includes(value)) return 'confirmation';
  return 'active';
}

/**
 * El backend expone votos a favor/en contra, no una severidad. Se usa una
 * heurística documentada hasta que el DTO incluya el campo explícito.
 */
function toSeverity(approval: number, disapproval: number): ForumSeverity {
  if (disapproval > 0 && disapproval > approval * 2) return 'high';
  if (disapproval > approval) return 'medium';
  return 'low';
}

export function toForumConversation(
  dto: ConversationResponseDto,
  commentCount = 0,
): ForumConversation {
  const createdAt = new Date(dto.started);
  return {
    id: dto.id,
    title: dto.name,
    severity: toSeverity(dto.approval ?? 0, dto.disapproval ?? 0),
    status: toStatus(dto.state),
    commentCount,
    createdAt: Number.isNaN(createdAt.getTime()) ? new Date(0) : createdAt,
  };
}

/** Campos que el backend aún no devuelve en `MessageResponseDTO`. */
export interface ForumMessageContext {
  author?: string;
  role?: ForumUserRole;
  postedAt?: Date;
  agreeCount?: number;
}

export function toForumMessage(
  dto: MessageResponseDto,
  context: ForumMessageContext = {},
): ForumMessage {
  return {
    id: dto.id,
    author: context.author ?? 'Usuario',
    role: context.role ?? 'citizen',
    postedAt: context.postedAt ?? new Date(0),
    body: dto.content,
    agreeCount: context.agreeCount ?? 0,
  };
}
