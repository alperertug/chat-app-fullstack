export interface Message {
  _id: string;
  sender: string | { _id: string; username: string;[key: string]: any };
  receiver: string | { _id: string; username: string;[key: string]: any };
  content: string;
  timestamp: string;
  seen: boolean;
  seenAt?: string;
  senderUsername?: string; // Optional, from socket events
}
