/** `ConversationRequestDTO` del backend. */
export interface ConversationRequestDto {
  creatorId: number;
  name: string;
}

/** `ConversationResponseDTO` del backend. */
export interface ConversationResponseDto {
  id: number;
  userId: number;
  name: string;
  started: string;
  state: string;
  approval: number;
  disapproval: number;
}

/** `MessageRequestDTO` del backend. */
export interface MessageRequestDto {
  authorId: number;
  conversationId: number;
  content: string;
}

/** `MessageResponseDTO` del backend: solo trae `id` y `content`. */
export interface MessageResponseDto {
  id: number;
  content: string;
}

/** `MessageUpdateDTO` del backend. */
export interface MessageUpdateDto {
  content: string;
}
