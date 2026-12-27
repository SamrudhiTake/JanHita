import { useEffect, useState, useCallback } from 'react';
import { apiFetch, getSocket } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

export function useComplaints({ mineOnly = false, orderBy = 'priority' } = {}) {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [votedIds, setVotedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchComplaints = useCallback(async () => {
    try {
      setError(null);
      const params = new URLSearchParams();
      if (mineOnly) params.set('mine', 'true');
      if (orderBy) params.set('orderBy', orderBy);

      const data = await apiFetch(`/api/complaints?${params.toString()}`);
      setComplaints(data.complaints || []);
      setVotedIds(new Set(data.votedIds || []));
    } catch (err) {
      setError(err.message || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [mineOnly, orderBy, user?.id]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  useEffect(() => {
    const socket = getSocket();
    const handler = () => fetchComplaints();
    socket.on('complaints:changed', handler);
    return () => {
      socket.off('complaints:changed', handler);
    };
  }, [fetchComplaints]);

  const toggleUpvote = async (complaintId) => {
    if (!user?.id) {
      throw new Error('Please sign in to upvote complaints.');
    }
    const res = await apiFetch(`/api/complaints/${complaintId}/vote`, {
      method: 'POST',
    });
    await fetchComplaints();
    return res.voted;
  };

  return {
    complaints,
    votedIds,
    loading,
    error,
    refetch: fetchComplaints,
    toggleUpvote,
  };
}

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch('/api/notifications');
      setNotifications(data.notifications || []);
    } catch {
      // Ignore if unauthenticated
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!user?.id) return;
    const socket = getSocket();
    const handler = (payload) => {
      if (payload?.userId === user.id) {
        fetchNotifications();
      }
    };
    socket.on('notification:new', handler);
    return () => {
      socket.off('notification:new', handler);
    };
  }, [fetchNotifications, user?.id]);

  const markAsRead = async (id) => {
    if (!user?.id) return;
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    fetchNotifications();
  };

  const markAllAsRead = async () => {
    if (!user?.id) return;
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    fetchNotifications();
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead, refetch: fetchNotifications };
}

export function useDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDepartments = useCallback(async () => {
    try {
      const data = await apiFetch('/api/departments');
      setDepartments(data.departments || []);
    } catch {
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  return { departments, loading, refetch: fetchDepartments };
}
