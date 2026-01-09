"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import SearchBar from "../../components/SearchBar";
import NotificationBell from "../../components/NotificationBell";
import StartChat from "../../components/StartChat";
import ChatWindow from "../../components/ChatWindow";
import NotificationToast from "../../components/NotificationToast";
import { navigateToLogin } from "../../utils/navigation";
import { getAuthToken } from "../../utils/auth";
import { JwtHelper } from "../../utils/jwtHelper";
import socket from "../../utils/socket";
import { fetchChats } from "../../utils/api";
import { useOnlineStatus } from "../../contexts/OnlineStatusContext";
import { Chat } from "../../types/chat";
import { Message } from "../../types/message";
import { FiMenu, FiLogOut, FiMessageCircle } from "react-icons/fi";
import Button3D from "../../components/Button3D";
import ConfirmationModal from "../../components/ConfirmationModal";

import { FiSearch, FiX, FiTrash2 } from "react-icons/fi";
export default function HomePage() {
  const { onlineStatus } = useOnlineStatus();
  const [activeChat, setActiveChat] = useState<{
    friendUsername: string;
    friendId: string;
  } | null>(null);
  const [chatList, setChatList] = useState<Chat[]>([]);
  // Mesaj tarihine göre sıralama fonksiyonu
  const getSortedChatList = () => {
    return [...chatList].sort((a, b) => {
      const ta = a.lastMessage && a.lastMessage.timestamp ? new Date(a.lastMessage.timestamp).getTime() : 0;
      const tb = b.lastMessage && b.lastMessage.timestamp ? new Date(b.lastMessage.timestamp).getTime() : 0;
      // Son mesajı olmayanlar listenin en sonunda kalsın
      return tb - ta;
    });
  };

  // HYDRATION-LAG SAFE clientNow state (hook order error'u düzelt)
  const [clientNow, setClientNow] = useState<number | null>(null);
  useEffect(() => { setClientNow(Date.now()); }, []);

  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [currentUserName, setCurrentUserName] = useState<string>("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLargeScreen, setIsLargeScreen] = useState(false);
  const [notification, setNotification] = useState<{
    id: string;
    senderUsername: string;
    content: string;
    timestamp: Date;
  } | null>(null);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  // Modal States
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);

  const handleDeleteConfirm = async () => {
    if (!chatToDelete) return;
    try {
      const { deleteChat } = await import("../../utils/api");
      await deleteChat(chatToDelete);
      setChatList((prev) => prev.filter((c) => c.friendId !== chatToDelete));
      if (activeChat?.friendId === chatToDelete) {
        setActiveChat(null);
      }
    } catch (err) {
      console.error("Error deleting chat:", err);
    }
  };

  const formatLastActive = (lastSeen: Date | null, clientNow: number | null) => {
    if (!lastSeen || !clientNow) return "Aktif değil";
    const diff = clientNow - new Date(lastSeen).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Az önce";
    if (minutes < 60) return `${minutes} dakika önce`;
    return new Date(lastSeen).toLocaleDateString("tr-TR");
  };

  const formatLastMessage = (lastMessage: Chat["lastMessage"], currentUserId: string) => {
    if (!lastMessage) return "Henüz mesaj yok";
    const isFromMe = lastMessage.sender === currentUserId;
    const prefix = isFromMe ? "Sen: " : "";
    const content = lastMessage.content.length > 30
      ? lastMessage.content.substring(0, 30) + "..."
      : lastMessage.content;
    return prefix + content;
  };

  // Register socket connection and get user info
  useEffect(() => {
    const token = getAuthToken();

    if (!token) {
      navigateToLogin();
      return;
    }

    try {
      const decoded = JwtHelper.parseJwt<Record<string, unknown>>(token);

      if (decoded && typeof decoded.username === "string" && typeof decoded.id === "string") {
        setCurrentUserName(decoded.username);
        setCurrentUserId(decoded.id);

        if (!socket.connected) {
          socket.connect();
        }

        if (socket.connected) {
          socket.emit("register", decoded.id);
        } else {
          socket.once("connect", () => {
            socket.emit("register", decoded.id);
          });
        }
      } else {
        navigateToLogin();
      }
    } catch (error) {
      console.error("Error parsing token:", error);
      navigateToLogin();
    }
  }, []);

  // Check screen size for sidebar
  useEffect(() => {
    const checkScreenSize = () => {
      const large = window.innerWidth >= 1024;
      setIsLargeScreen(large);
      if (large) {
        setIsSidebarOpen(false); // Close sidebar on large screens (it's always visible)
      }
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  useEffect(() => {
    const loadChats = async () => {
      try {
        const chats = await fetchChats();
        setChatList(chats);
      } catch (error) {
        console.error("Failed to load chats:", error);
      }
    };

    loadChats();

    // Listen for new message notifications
    const handleNewMessage = (data: {
      senderId: string;
      senderUsername: string;
      content: string;
      timestamp: string;
      chatId: string;
    }) => {
      // Only show notification if not in active chat with this user
      if (activeChat?.friendId !== data.senderId) {
        setNotification({
          id: data.senderId + '-' + data.timestamp,
          senderUsername: data.senderUsername,
          content: data.content,
          timestamp: new Date(data.timestamp),
        });

        // Refresh chat list
        loadChats();
      }
    };

    socket.on("newMessageNotification", handleNewMessage);

    socket.on("receiveMessage", (message: Message) => {
      // Update chat list when receiving a message
      const senderId = typeof message.sender === 'object' ? message.sender._id?.toString() || message.sender.toString() : message.sender.toString();
      const receiverId = typeof message.receiver === 'object' ? message.receiver._id?.toString() || message.receiver.toString() : message.receiver.toString();

      // If message is related to me
      if (senderId !== currentUserId && receiverId !== currentUserId) return;

      const chatId = senderId === currentUserId ? receiverId : senderId;
      setChatList((prev) => {
        // Find if chat exists
        const existingChatIndex = prev.findIndex((c) => c.friendId === chatId);

        // Prepare new chat object
        const newChatData = {
          friendId: chatId,
          friendUsername: existingChatIndex > -1 ? prev[existingChatIndex].friendUsername : (message.senderUsername || "Kullanıcı"),
          lastMessage: {
            content: message.content,
            timestamp: message.timestamp,
            sender: message.sender,
            seen: message.seen,
          }
        };

        if (existingChatIndex > -1) {
          // Move to top and increment unread count if needed
          const existingChat = prev[existingChatIndex];
          const isActive = activeChat && activeChat.friendId === chatId; // Check if currently chatting

          const newAll = [...prev];
          newAll.splice(existingChatIndex, 1);

          return [{
            ...newChatData,
            unreadCount: isActive ? 0 : (existingChat.unreadCount || 0) + 1
          } as Chat, ...newAll];
        } else {
          // Add to top with unread count 1 (unless active already?)
          return [{
            ...newChatData,
            unreadCount: 1
          } as Chat, ...prev];
        }
      });
    });

    // Listen for read receipts to clear badges
    socket.on("messageSeenUpdate", (updatedMessage: Message) => {
      setChatList((prev) =>
        prev.map((chat) => {
          const rawSender = updatedMessage.sender;
          const msgSenderId = typeof rawSender === 'object' && rawSender !== null
            ? (rawSender as any)._id?.toString() || rawSender.toString()
            : String(rawSender);

          if (chat.friendId === msgSenderId && updatedMessage.seen) {
            // Clear unread count globally if any message is seen (simplified sync)
            // or ideally if last message matches. But unreadCount=0 is safe if we see *a* message usually means we opened chat.
            // Actually, if we send a messageSeen for a specific message, it means we read it.
            // So resetting count is correct.
            return {
              ...chat,
              lastMessage: { ...chat.lastMessage!, seen: true },
              unreadCount: 0
            };
          }
          return chat;
        })
      );
    });

    return () => {
      socket.off("newMessageNotification", handleNewMessage);
      socket.off("receiveMessage");
      socket.off("messageSeenUpdate");
    };
  }, [activeChat, currentUserId]);

  const handleStartChat = (friendUsername: string, friendId: string) => {
    setActiveChat({ friendUsername, friendId });
    setIsSidebarOpen(false);

    // Reset unread count locally immediately
    setChatList(prev => prev.map(c =>
      c.friendId === friendId ? { ...c, unreadCount: 0 } : c
    ));
  };

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-gray-100 flex flex-col">
      <NotificationToast
        notification={notification}
        onClose={() => setNotification(null)}
      />

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setChatToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Sohbeti Sil"
        message="Bu sohbeti silmek istediğinize emin misiniz? Bu işlem geri alınamaz."
        confirmText="Sil"
        variant="danger"
      />

      {/* Navbar */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="bg-gradient-to-r from-gray-800 via-gray-800 to-gray-900 border-b-2 border-orange-500/30 py-4 px-4 sm:px-6 shadow-lg"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="lg:hidden p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              <FiMenu className="h-6 w-6 text-orange-400" />
            </motion.button>

            <motion.h1
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-orange-400 to-orange-600 bg-clip-text text-transparent"
            >
              ChatApp
            </motion.h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Masaüstü için SearchBar */}
            <div className="hidden md:flex items-center gap-4">
              <p className="text-gray-300 text-sm">
                Hoş geldin,{" "}
                <span className="font-semibold text-orange-400">
                  {currentUserName || "Guest"}!
                </span>
              </p>
              <SearchBar />
            </div>
            {/* Mobil için SearchBar ikonu ve modalı */}
            <div className="flex md:hidden items-center">
              <button
                className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors text-orange-400"
                title="Kullanıcı Ara"
                onClick={() => setIsMobileSearchOpen(true)}
              >
                <FiSearch className="w-6 h-6" />
              </button>
              {/* Modal veya Panel Search */}
              <AnimatePresence>
                {isMobileSearchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="fixed inset-0 z-50 flex flex-col items-center justify-start bg-black/60"
                  >
                    <div className="w-full flex justify-end p-4">
                      <button
                        className="p-2 bg-gray-800 rounded-full text-gray-400 hover:text-orange-400 transition-colors"
                        onClick={() => setIsMobileSearchOpen(false)}
                        title="Kapat"
                      >
                        <FiX className="w-6 h-6" />
                      </button>
                    </div>
                    <div className="w-full px-4 max-w-md mx-auto">
                      <SearchBar />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-2">
              <NotificationBell />
              <StartChat onStartChat={handleStartChat} />
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button3D
                  onClick={() => navigateToLogin()}
                  variant="secondary"
                  className="px-4 py-2"
                >
                  <FiLogOut className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline ml-2">Çıkış</span>
                </Button3D>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Container */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/70 z-40 backdrop-blur-sm"
              onClick={() => setIsSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Sidebar */}
        <aside
          className={`lg:block lg:w-80 bg-gradient-to-b from-gray-800 to-gray-900 border-r-2 border-orange-500/20 overflow-y-auto fixed lg:relative inset-y-0 left-0 z-50 w-3/4 lg:w-80 shadow-2xl transform transition-transform duration-300 ${isLargeScreen ? "translate-x-0" : isSidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
        >
          <div className="p-4 space-y-4">
            <h2 className="text-sm font-bold text-orange-400 uppercase tracking-wider flex items-center gap-2">
              <FiMessageCircle className="w-4 h-4" />
              Geçmiş Sohbetler
            </h2>
            <div className="space-y-2">
              <AnimatePresence>
                {chatList.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8 text-gray-500"
                  >
                    <p>Henüz sohbet yok</p>
                  </motion.div>
                ) : (
                  getSortedChatList().map((chat, idx) => {
                    const status = onlineStatus[chat.friendId] || {
                      online: false,
                      lastSeen: null,
                    };
                    const isActive = activeChat?.friendId === chat.friendId;

                    return (
                      <motion.div
                        key={chat.friendId}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        whileHover={{ scale: 1.02, x: 4 }}
                        onClick={() => {
                          setActiveChat({
                            friendUsername: chat.friendUsername,
                            friendId: chat.friendId,
                          });
                          setIsSidebarOpen(false);
                        }}
                        className={`group flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200 ${isActive
                          ? "bg-gradient-to-r from-orange-500/20 to-orange-600/20 border-2 border-orange-500/50 shadow-lg shadow-orange-500/20"
                          : "hover:bg-gray-700/50 border-2 border-transparent"
                          }`}
                      >
                        <div className="relative">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center font-bold text-white shadow-lg">
                            {chat.friendUsername[0].toUpperCase()}
                          </div>
                          <motion.span
                            animate={{
                              scale: status.online ? [1, 1.2, 1] : 1,
                            }}
                            transition={{
                              repeat: status.online ? Infinity : 0,
                              duration: 2,
                            }}
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-gray-900 ${status.online
                              ? "bg-green-400 shadow-lg shadow-green-400/50"
                              : "bg-gray-500"
                              }`}
                          />
                          {/* Okunmamış Mesaj Badge'i */}
                          {chat.unreadCount !== undefined && chat.unreadCount > 0 && (
                            <span
                              className="absolute -top-1 -left-1 bg-orange-500 text-white text-[10px] leading-none rounded-full h-5 min-w-5 px-1 flex items-center justify-center shadow-lg animate-bounce border-2 border-gray-900"
                              title={`${chat.unreadCount} okunmamış mesaj`}
                            >
                              {chat.unreadCount}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {chat.friendUsername}
                          </p>
                          <p className="text-xs text-gray-400 truncate">
                            {formatLastMessage(chat.lastMessage, currentUserId)}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {status.online
                              ? "Çevrimiçi"
                              : `Son aktivite: ${formatLastActive(status.lastSeen, clientNow)}`}
                          </p>
                        </div>

                        {/* Delete Button */}
                        <div className="lg:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setChatToDelete(chat.friendId);
                              setIsDeleteModalOpen(true);
                            }}
                            className="p-2 hover:bg-red-500/20 rounded-full text-gray-400 hover:text-red-500 transition-colors"
                            title="Sohbeti Sil"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="flex-1 flex flex-col min-w-0 relative">
          <AnimatePresence mode="wait">
            {activeChat ? (
              <motion.div
                key={activeChat.friendId}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute inset-0"
              >
                <ChatWindow
                  friendId={activeChat.friendId}
                  friendUsername={activeChat.friendUsername}
                  onClose={() => setActiveChat(null)}
                />
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-900/50 to-gray-800/50 p-4"
              >
                <div className="text-center space-y-4">
                  <motion.div
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="w-20 h-20 mx-auto bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-2xl shadow-orange-500/50"
                  >
                    <FiMessageCircle className="w-10 h-10 text-white" />
                  </motion.div>
                  <h3 className="text-2xl font-bold text-gray-300">
                    Sohbet Seçin
                  </h3>
                  <p className="text-sm text-gray-500 max-w-md">
                    Geçmiş sohbetlerinizden birini seçin veya yeni sohbet başlatın
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gradient-to-r from-gray-800 to-gray-900 border-t-2 border-orange-500/30 py-4 text-center">
        <p className="text-xs sm:text-sm text-gray-400">
          © {year} ChatApp - Tüm hakları saklıdır
        </p>
      </footer>
    </div>
  );
}
