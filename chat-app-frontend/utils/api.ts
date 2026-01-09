import axios from "axios";
import { Notification } from "../types/notification";
import { getAuthToken, clearAuthToken } from "../utils/auth";
import { navigateToLogin } from "../utils/navigation";
import { SearchUser } from "../types/searchUser";
import { User } from "../types/user";
import { Friendship } from "../types/friendship";
import { Message } from "../types/message";
import { Chat } from "../types/chat";
import socket from "../utils/socket";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: {
    username: string;
    email: string;
  };
}

const handleUnauthorized = (error: unknown): never => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    clearAuthToken();
    navigateToLogin();
  }
  throw error;
};

export const loginUser = async (username: string, password: string): Promise<AuthResponse> => {
  try {
    const response = await axios.post<AuthResponse>(`${API_URL}/auth/login`, {
      username,
      password,
    });

    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
    }
    return response.data;
  } catch (error: any) {
    if (axios.isAxiosError(error) && error.response) {
      const res = error.response.data;
      return { success: false, message: res.message || res.error || "Giriş başarısız." };
    }
    return { success: false, message: "Kullanıcı girişi sırasında bir hata oluştu." };
  }
};

export const registerUser = async (username: string, email: string, password: string): Promise<AuthResponse> => {
  console.log("Registering user...", { username, email, API_URL });
  try {
    const response = await axios.post<AuthResponse>(`${API_URL}/auth/register`, {
      username,
      email,
      password,
    });
    return response.data;
  } catch (error: any) {
    console.error("Register Error Details:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      config: error.config,
      API_URL
    });

    if (axios.isAxiosError(error) && error.response) {
      const res = error.response.data;
      return { success: false, message: res.message || res.error || "Kayıt başarısız." };
    }
    return { success: false, message: `Kullanıcı kaydı sırasında bir hata oluştu: ${error.message}` };
  }
};

export const searchUsers = async (query: string): Promise<SearchUser[]> => {
  try {
    const token = getAuthToken();
    const response = await axios.get<{ success: boolean; users: SearchUser[] }>(
      `${API_URL}/users/search`,
      {
        params: { username: query },
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data.users;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("Kullanıcıları ararken bir hata oluştu.");
  }
};

export const getUserOnlineStatus = async (userId: string) => {
  try {
    const token = getAuthToken();
    const response = await axios.get<{
      success: boolean;
      message: string;
      data: { online: boolean; lastSeen: Date | null };
    }>(`${API_URL}/users/isOnline/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return response.data;
  } catch (error) {
    handleUnauthorized(error);
    return {
      success: false,
      message: "An error occurred while retrieving user status.",
      data: { online: false, lastSeen: null },
    };
  }
};


export const sendFriendRequest = async (receiverId: string): Promise<{ success: boolean, message: string, model: Friendship }> => {
  try {
    const token = getAuthToken();
    const response = await axios.post<{ success: boolean; message: string; model: Friendship }>(
      `${API_URL}/friends/send-request`,
      { receiverId },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (response.data.success) {
      socket.emit("sendRequestNotification", response.data.model);
    }
    return response.data;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("Arkadaşlık isteği gönderirken bir hata oluştu.");
  }
};

export const cancelFriendRequest = async (receiverId: string): Promise<{ success: boolean, message: string, model: Friendship }> => {
  try {
    const token = getAuthToken();
    const response = await axios.delete<{ success: boolean; message: string; model: Friendship }>(
      `${API_URL}/friends/cancel-request`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: { receiverId },
      }
    );
    if (response.data.success) {
      socket.emit("cancelRequestNotification", response.data.model);
    }
    return response.data;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("Arkadaşlık isteği geri alınırken bir hata oluştu.");
  }
};

export const checkRequestStatus = async (receiverId: string): Promise<string> => {
  try {
    const token = getAuthToken();
    const response = await axios.get<{ status: string }>(
      `${API_URL}/friends/request-status/${receiverId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data.status;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("Arkadaşlık isteği durumu kontrol edilirken bir hata oluştu.");
  }
};

export const getFriendNotifications = async (): Promise<Notification[]> => {
  try {
    const token = getAuthToken();
    const response = await axios.get<{ notifications: Notification[] }>(
      `${API_URL}/friends/notifications`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data.notifications;
  } catch (error) {
    console.error("Error fetching notifications:", error);
    throw new Error("Bildirimler alınırken bir hata oluştu.");
  }
};

export const handleAccept = async (friendshipId: string) => {
  try {
    const token = getAuthToken();
    const response = await axios.post<{ success: boolean; message: string; model: Friendship }>(
      `${API_URL}/friends/accept`,
      { friendshipId },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (response.data.success) {
      socket.emit("sendRequestAcceptedData", response.data.model);
    }
    return response.data;
  } catch (error) {
    console.error("Error accepting friend request:", error);
    handleUnauthorized(error);
  }
};

export const handleReject = async (friendshipId: string) => {
  try {
    const token = getAuthToken();
    const response = await axios.post<{ success: boolean; message: string }>(
      `${API_URL}/friends/reject`,
      { friendshipId },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data;
  } catch (error) {
    console.error("Error rejecting friend request:", error);
    handleUnauthorized(error);
  }
};

export const getUserFriends = async (): Promise<User[]> => {
  try {
    const token = getAuthToken();
    const response = await axios.get<{ success: boolean; message: string; users: User[] }>(
      `${API_URL}/friends/getUserFriends`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.data.success) {
      return response.data.users;
    } else {
      throw new Error(response.data.message);
    }
  } catch (error) {
    console.error("Error fetching friends:", error);
    throw new Error("Arkadaş listesi alınırken hata oluştu.");
  }
};

export const fetchChats = async (): Promise<Chat[]> => {
  try {
    const token = getAuthToken();
    const response = await axios.get<{ success: boolean; message: string; chats: Chat[] }>(
      `${API_URL}/chat/list/getChatList`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (response.data.success) {
      return response.data.chats;
    }
    else {
      throw new Error(response.data.message);
    }
  } catch (error) {
    handleUnauthorized(error);
    console.error("Error fetching chats:", error);
    throw new Error("Sohbet listesi alınırken hata oluştu.");
  }
};

export const fetchMessages = async (friendId: string) => {
  try {
    const token = getAuthToken();
    const response = await axios.get<{ success: boolean; messages: Message[] }>(
      `${API_URL}/chat/${friendId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data.messages;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("Mesajlar alınırken bir hata oluştu.");
  }
};

export const sendMessage = async (receiverId: string, content: string) => {
  try {
    const token = getAuthToken();
    const response = await axios.post<{ success: boolean; createdMessage: any }>(
      `${API_URL}/chat`,
      { receiver: receiverId, content },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (response.data.success) {
      const message = response.data.createdMessage;
      // Add senderUsername if populated
      const messageWithUsername = {
        ...message,
        senderUsername: message.sender?.username || message.senderUsername,
        sender: typeof message.sender === 'object' ? message.sender._id : message.sender,
        receiver: typeof message.receiver === 'object' ? message.receiver._id : message.receiver,
      };
      socket.emit("sendMessage", messageWithUsername);
    }
    return response.data.createdMessage;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("Mesaj gönderilirken bir hata oluştu.");
  }
};

export const updateMessageSeen = async (messageId: string) => {
  try {
    const token = getAuthToken();
    const response = await axios.patch<{ success: boolean; updatedMessage: Message }>(
      `${API_URL}/chat/seen/${messageId}`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (response.data.success) {
      console.log("Message marked as seen:", response.data.updatedMessage);
    }

    return response.data.updatedMessage;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("An error occurred while marking the message as seen.");
  }
};


export const deleteChat = async (friendId: string) => {
  try {
    const token = getAuthToken();
    const response = await axios.delete<{ success: boolean; message: string }>(
      `${API_URL}/chat/delete/${friendId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data;
  } catch (error) {
    handleUnauthorized(error);
    throw new Error("Sohbet silinirken bir hata oluştu.");
  }
};
