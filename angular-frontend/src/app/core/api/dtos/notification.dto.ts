/** `UserNotificationResponseDTO` del backend. */
export interface UserNotificationResponseDto {
  notificationId: number;
  change: string;
  content: string;
  read: boolean;
  readAt?: string | null;
  createdAt?: string | null;
}
