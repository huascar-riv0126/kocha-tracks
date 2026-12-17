/** `UserNotificationResponseDTO` del backend. */
export interface UserNotificationResponseDto {
  notificationId: number;
  eventId?: number;
  location?: string | null;
  point?: { lat: number; long: number } | null;
  zoneNames?: string[];
  change: string;
  content: string;
  read: boolean;
  readAt?: string | null;
  createdAt?: string | null;
}
