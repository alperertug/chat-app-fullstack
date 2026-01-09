"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchMessages, sendMessage, getUserOnlineStatus } from "../utils/api";
import socket from "../utils/socket";
import { Message } from "../types/message";
import { JwtHelper } from "../utils/jwtHelper";
import { getAuthToken } from "../utils/auth";
import { updateMessageSeen } from "../utils/api";
import { useOnlineStatus } from "../contexts/OnlineStatusContext";
import { FiSend, FiX, FiCheck, FiCheckCircle } from "react-icons/fi";
import Button3D from "./Button3D";

interface ChatWindowProps {
  friendId: string;
  friendUsername: string;
  onClose: () => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({
  friendId,
  friendUsername,
  onClose,
}) => {
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [friendIsTyping, setFriendIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { onlineStatus, updateStatus } = useOnlineStatus();

  // Get current user ID from token
  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      try {
        const decoded = JwtHelper.parseJwt<Record<string, unknown>>(token);
        if (decoded && typeof decoded.id === "string") {
          setCurrentUserId(decoded.id);
        }
      } catch (error) {
        console.error("Error parsing token:", error);
      }
    }
  }, []);

  useEffect(() => {
    const fetchInitialStatus = async () => {
      try {
        const response = await getUserOnlineStatus(friendId);
        const data = response.data;
        updateStatus(friendId, data);
      } catch (error) {
        console.error("Status fetch error:", error);
      }
    };

    if (friendId && !onlineStatus?.[friendId]) {
      fetchInitialStatus();
    }
  }, [friendId, onlineStatus, updateStatus]);

  const status = onlineStatus[friendId] || { online: false, lastSeen: null };

  const formatLastSeen = (lastSeen: Date | null) => {
    if (!lastSeen) return "Çevrimiçi";
    const diff = Date.now() - new Date(lastSeen).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Az önce görüldü";
    if (minutes < 60) return `${minutes} dakika önce görüldü`;
    return `Son görülme: ${new Date(lastSeen).toLocaleDateString("tr-TR")} ${new Date(lastSeen).toLocaleTimeString("tr-TR")}`;
  };

  const [messages, setMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [lastSeenMessageId, setLastSeenMessageId] = useState<string | null>(null);

  // Typing indicator handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);

    if (!isTyping) {
      setIsTyping(true);
      socket.emit("typingStart", { receiverId: friendId });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit("typingStop", { receiverId: friendId });
    }, 1000);
  };

  useEffect(() => {
    if (!currentUserId) return;

    const loadMessages = async () => {
      try {
        const fetchedMessages = await fetchMessages(friendId);
        setMessages(fetchedMessages);

        const unseenMessages = fetchedMessages.filter((msg) => {
          const senderId = typeof msg.sender === 'object' ? msg.sender._id?.toString() || msg.sender.toString() : msg.sender.toString();
          return !msg.seen && senderId === friendId;
        });

        if (unseenMessages.length > 0) {
          await Promise.all(
            unseenMessages.map(async (msg) => {
              await updateMessageSeen(msg._id);
              socket.emit("messageSeen", msg._id);
            })
          );
        }

        const lastSeenMsg = fetchedMessages
          .filter((msg) => {
            const senderId = typeof msg.sender === 'object' ? msg.sender._id?.toString() || msg.sender.toString() : msg.sender.toString();
            return msg.seen && senderId === currentUserId;
          })
          .slice(-1)[0];
        if (lastSeenMsg) {
          setLastSeenMessageId(lastSeenMsg._id);
        }
      } catch (error) {
        console.error("Error loading messages:", error);
      }
    };

    loadMessages();

    socket.on("receiveMessage", (newMessage: Message) => {
      const senderId = typeof newMessage.sender === 'object' ? newMessage.sender._id?.toString() || newMessage.sender.toString() : newMessage.sender.toString();
      const receiverId = typeof newMessage.receiver === 'object' ? newMessage.receiver._id?.toString() || newMessage.receiver.toString() : newMessage.receiver.toString();

      if (senderId === friendId || receiverId === friendId) {
        setMessages((prev) => {
          // Prevent duplicates (e.g. from multi-tab sync or race conditions)
          if (prev.some((msg) => msg._id === newMessage._id)) {
            return prev;
          }
          return [...prev, newMessage];
        });

        if (senderId === friendId) {
          updateMessageSeen(newMessage._id).then(() => {
            socket.emit("messageSeen", newMessage._id);
          });
        }
      }
    });

    socket.on("messageSeenUpdate", (updatedMessage: Message) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === updatedMessage._id
            ? { ...msg, seen: updatedMessage.seen, seenAt: updatedMessage.seenAt }
            : msg
        )
      );
      const updatedSenderId = typeof updatedMessage.sender === 'object' ? updatedMessage.sender._id?.toString() || updatedMessage.sender.toString() : updatedMessage.sender.toString();
      if (updatedSenderId === currentUserId) {
        setLastSeenMessageId(updatedMessage._id);
      }
    });

    socket.on("userTyping", (data: { userId: string; isTyping: boolean }) => {
      if (data.userId === friendId) {
        setFriendIsTyping(data.isTyping);
      }
    });

    return () => {
      socket.off("receiveMessage");
      socket.off("messageSeenUpdate");
      socket.off("userTyping");
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (isTyping) {
        socket.emit("typingStop", { receiverId: friendId });
      }
    };
  }, [friendId, currentUserId]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, friendIsTyping]);

  const handleSend = async () => {
    if (!currentUserId || !input.trim()) return;

    if (isTyping) {
      setIsTyping(false);
      socket.emit("typingStop", { receiverId: friendId });
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }

    try {
      const newMessage = await sendMessage(friendId, input.trim());
      setMessages((prev) => [...prev, newMessage]);
      setInput("");
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="h-full flex flex-col bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border-2 border-orange-500/20 rounded-xl overflow-hidden shadow-2xl w-full"
    >
      {/* Header */}
      <header className="bg-gradient-to-r from-gray-800 to-gray-900 px-4 py-3 flex justify-between items-center border-b-2 border-orange-500/30">
        <div className="flex items-center gap-3">
          <div className="relative">
            <motion.div
              whileHover={{ scale: 1.1 }}
              className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-bold shadow-lg shadow-orange-500/50"
            >
              {friendUsername[0].toUpperCase()}
            </motion.div>
            <motion.span
              animate={{
                scale: status.online ? [1, 1.2, 1] : 1,
              }}
              transition={{ repeat: status.online ? Infinity : 0, duration: 2 }}
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-gray-900 ${status.online ? "bg-green-400 shadow-lg shadow-green-400/50" : "bg-gray-500"
                }`}
            />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">{friendUsername}</h3>
            <p className="text-xs flex items-center gap-1">
              {status.online ? (
                <span className="text-green-400 flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  Çevrimiçi
                </span>
              ) : (
                <span className="text-gray-400">{formatLastSeen(status.lastSeen)}</span>
              )}
            </p>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-300 hover:text-white"
        >
          <FiX className="w-5 h-5" />
        </motion.button>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-gray-900/50 to-gray-800/50">
        <AnimatePresence>
          {messages.map((msg, idx) => {
            // Normalize sender ID to string for comparison
            const senderId = typeof msg.sender === 'object' ? msg.sender._id?.toString() || msg.sender.toString() : msg.sender.toString();
            const isCurrentUser = senderId === currentUserId;
            const isToday = new Date(msg.timestamp).toDateString() === new Date().toDateString();
            const formattedDate = isToday
              ? new Date(msg.timestamp).toLocaleTimeString("tr-TR", {
                hour: "2-digit",
                minute: "2-digit",
              })
              : new Date(msg.timestamp).toLocaleString("tr-TR", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              });

            return (
              <motion.div
                key={msg._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] flex flex-col gap-1 ${isCurrentUser ? "items-end" : "items-start"
                    }`}
                >
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className={`p-3 rounded-2xl text-sm shadow-lg ${isCurrentUser
                        ? "bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-br-none"
                        : "bg-gray-700 text-gray-100 rounded-bl-none"
                      }`}
                  >
                    <p className="break-words">{msg.content}</p>
                  </motion.div>
                  <div className="flex items-center gap-2 text-xs px-1">
                    <span className="text-gray-500">{formattedDate}</span>
                    {isCurrentUser && (
                      <span className="text-orange-400">
                        {lastSeenMessageId === msg._id && msg.seenAt ? (
                          <FiCheckCircle className="w-4 h-4" />
                        ) : (
                          <FiCheck className="w-4 h-4" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Typing Indicator */}
        {friendIsTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex justify-start"
          >
            <div className="bg-gray-700 p-3 rounded-2xl rounded-bl-none">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                    animate={{ y: [0, -8, 0] }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.6,
                      delay: i * 0.1,
                    }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* Input */}
      <footer className="sticky bottom-0 p-4 bg-gradient-to-r from-gray-800 to-gray-900 border-t-2 border-orange-500/30">
        <div className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
            placeholder="Mesaj yaz..."
            className="flex-1 px-4 py-3 bg-gray-700/50 text-white rounded-xl border-2 border-orange-500/30 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 outline-none transition-all placeholder:text-gray-500"
          />
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button3D
              onClick={handleSend}
              variant="primary"
              className="px-6 py-3"
              disabled={!input.trim()}
            >
              <FiSend className="w-5 h-5" />
            </Button3D>
          </motion.div>
        </div>
      </footer>
    </motion.div>
  );
};

export default ChatWindow;
