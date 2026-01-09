export interface Chat {
  friendId: string;
  friendUsername: string;
  lastMessage?: {
    content: string;
    timestamp: string;
    sender: string;
    seen: boolean;
  } | null;
  unreadCount?: number;
}