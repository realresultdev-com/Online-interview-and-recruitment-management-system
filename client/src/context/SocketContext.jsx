import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuthContext } from './AuthContext';
import { notificationService } from '../services/notificationService';

const SocketContext = createContext(null);

const SOCKET_BASE = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export function SocketProvider({ children }) {
  const { user } = useAuthContext();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationSocket, setNotificationSocket] = useState(null);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const data = await notificationService.list({ limit: 20 });
      setNotifications(data.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore initial fetch errors
    }
  };

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications();
    const token = localStorage.getItem('oirms_access_token');
    const socket = io(`${SOCKET_BASE}/notifications`, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
      toast(notif.title, { icon: '🔔' });
    });

    setNotificationSocket(socket);
    return () => {
      socket.disconnect();
      setNotificationSocket(null);
    };
  }, [user?.id]);

  const markRead = async (id) => {
    await notificationService.markRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await notificationService.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  return (
    <SocketContext.Provider
      value={{
        notificationSocket,
        notifications,
        unreadCount,
        markRead,
        markAllRead,
        refreshNotifications: fetchNotifications,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
