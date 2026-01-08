"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getUserFriends } from "../utils/api";
import { FiMessageCircle } from "react-icons/fi";
import { Friendship } from "../types/friendship";
import socket from "../utils/socket";
import Button3D from "./Button3D";

type Friend = {
  _id: string;
  username: string;
};

interface StartChatDropdownProps {
  onStartChat: (friendUsername: string, friendId: string) => void;
}

const StartChatDropdown: React.FC<StartChatDropdownProps> = ({
  onStartChat,
}) => {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchFriends = async () => {
      try {
        const fetchedFriends = await getUserFriends();
        setFriends(fetchedFriends);
      } catch (error) {
        console.error("Error fetching friends:", error);
      }
    };

    fetchFriends();

    const handleRefresh = (model: Friendship) => {
      if (model.receiver) {
        fetchFriends();
      }
    };

    socket.on("refreshStartChatComponent", handleRefresh);

    return () => {
      socket.off("refreshStartChatComponent", handleRefresh);
    };
  }, []);

  const toggleDropdown = () => {
    setIsDropdownOpen((prev) => !prev);
  };

  const handleOutsideClick = (event: MouseEvent) => {
    if (
      dropdownRef.current &&
      !dropdownRef.current.contains(event.target as Node)
    ) {
      setIsDropdownOpen(false);
    }
  };

  useEffect(() => {
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    } else {
      document.removeEventListener("mousedown", handleOutsideClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isDropdownOpen]);

  const handleStartChat = (friendUsername: string, friendId: string) => {
    onStartChat(friendUsername, friendId);
    setIsDropdownOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        <Button3D
          onClick={toggleDropdown}
          variant="primary"
          className="px-4 py-2"
        >
          <FiMessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">Yeni Sohbet</span>
        </Button3D>
      </motion.div>

      <AnimatePresence>
        {isDropdownOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute right-0 mt-2 w-72 bg-gradient-to-br from-gray-800 to-gray-900 border-2 border-orange-500/30 rounded-xl shadow-2xl overflow-hidden z-50 backdrop-blur-sm"
          >
            {friends.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-gray-400 text-sm">Hiç arkadaşın yok.</p>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                {friends.map((friend, idx) => (
                  <motion.div
                    key={friend._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="flex justify-between items-center p-4 hover:bg-gray-700/50 transition-colors border-b border-gray-700/50 last:border-b-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center font-bold text-white shadow-lg">
                        {friend.username[0].toUpperCase()}
                      </div>
                      <span className="text-white font-medium">
                        {friend.username}
                      </span>
                    </div>
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button3D
                        onClick={() => handleStartChat(friend.username, friend._id)}
                        variant="primary"
                        className="px-4 py-2 text-sm"
                      >
                        Başlat
                      </Button3D>
                    </motion.div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default StartChatDropdown;
