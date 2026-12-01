/** Rutas expuestas por el backend Spring Boot bajo `/api/v1`. */
const API_V1 = '/api/v1';

export const API_ENDPOINTS = {
  auth: {
    login: `${API_V1}/auth/login`,
  },
  users: {
    root: `${API_V1}/users`,
    byId: (id: number): string => `${API_V1}/users/${id}`,
    notifications: (userId: number): string => `${API_V1}/users/${userId}/notifications`,
    markAllRead: (userId: number): string => `${API_V1}/users/${userId}/notifications/read`,
    markRead: (userId: number, notificationId: number): string =>
      `${API_V1}/users/${userId}/notifications/${notificationId}/read`,
  },
  events: {
    root: `${API_V1}/events`,
    byId: (id: number): string => `${API_V1}/events/${id}`,
  },
  eventHistory: {
    root: `${API_V1}/events/history`,
    byEventId: (eventId: number): string => `${API_V1}/events/history/${eventId}`,
  },
  zones: {
    root: `${API_V1}/zones`,
    byId: (id: number): string => `${API_V1}/zones/${id}`,
  },
  sources: {
    root: `${API_V1}/sources`,
    byId: (id: number): string => `${API_V1}/sources/${id}`,
  },
  conversations: {
    root: `${API_V1}/conversations`,
    byId: (id: number): string => `${API_V1}/conversations/${id}`,
  },
  messages: {
    root: `${API_V1}/conversations/messages`,
    byId: (id: number): string => `${API_V1}/conversations/messages/${id}`,
  },
} as const;
