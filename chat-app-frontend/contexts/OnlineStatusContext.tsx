"use client";

import { createContext, useContext, useState, useEffect } from "react";
import socket from "../utils/socket";

type OnlineStatus = {
  online: boolean;
  lastSeen: Date | null;
};

type OnlineStatusContextType = {
  onlineStatus: Record<string, OnlineStatus>;
  updateStatus: (userId: string, status: OnlineStatus) => void;
};

const OnlineStatusContext = createContext<OnlineStatusContextType>({
  onlineStatus: {},
  updateStatus: () => { },
});

export const OnlineStatusProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [onlineStatus, setOnlineStatus] = useState<
    Record<string, OnlineStatus>
  >({});

  const updateStatus = (userId: string, status: OnlineStatus) => {
    setOnlineStatus((prev) => ({
      ...prev,
      [userId]: status,
    }));
  };

  useEffect(() => {
    const handleStatusUpdate = (data: {
      userId: string;
      online: boolean;
      lastSeen: Date | null;
    }) => {
      updateStatus(data.userId, {
        online: data.online,
        lastSeen: data.lastSeen,
      });
    };

    const handleInitialList = (list: Array<{ userId: string; online: boolean; lastSeen: Date | null }>) => {
      setOnlineStatus((prev) => {
        const next = { ...prev };
        list.forEach((u) => {
          next[u.userId] = { online: u.online, lastSeen: u.lastSeen };
        });
        return next;
      });
    };

    socket.on("friendStatusUpdate", handleStatusUpdate);
    socket.on("friendsOnlineList", handleInitialList);

    return () => {
      socket.off("friendStatusUpdate", handleStatusUpdate);
      socket.off("friendsOnlineList", handleInitialList);
    };
  }, []);

  return (
    <OnlineStatusContext.Provider value={{ onlineStatus, updateStatus }}>
      {children}
    </OnlineStatusContext.Provider>
  );
};

export const useOnlineStatus = () => useContext(OnlineStatusContext);
