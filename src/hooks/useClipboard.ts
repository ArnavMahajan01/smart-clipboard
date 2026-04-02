import { useState, useEffect, useCallback, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import { ClipboardItem, Session, AppSettings } from '../types';

interface UseClipboardReturn {
  items: ClipboardItem[];
  filteredItems: ClipboardItem[];
  sessions: Session[];
  settings: AppSettings | null;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  refreshHistory: () => Promise<void>;
  refreshSessions: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  copyItem: (id: number) => Promise<void>;
  deleteItem: (id: number) => Promise<void>;
  pinItem: (id: number, pinned: boolean) => Promise<void>;
  addToSession: (itemId: number, sessionId: number) => Promise<void>;
  createSession: (name: string, description?: string, color?: string) => Promise<Session | null>;
  deleteSession: (id: number) => Promise<void>;
  updateSettings: (settings: AppSettings) => Promise<void>;
  validateLicense: (key: string) => Promise<boolean>;
  lastCopiedId: number | null;
}

const DEFAULT_SETTINGS: AppSettings = {
  max_history: 500,
  global_shortcut: 'Ctrl+Shift+V',
  launch_at_startup: false,
  show_in_tray: true,
  auto_format_code: true,
  clean_urls: true,
  normalize_whitespace: true,
  sync_enabled: false,
};

export function useClipboard(): UseClipboardReturn {
  const [items, setItems] = useState<ClipboardItem[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastCopiedId, setLastCopiedId] = useState<number | null>(null);
  const unlistenRef = useRef<UnlistenFn | null>(null);

  const refreshHistory = useCallback(async () => {
    try {
      const result = await invoke<ClipboardItem[]>('get_clipboard_history', {
        limit: 200,
        offset: 0,
        search: searchQuery || null,
      });
      setItems(result);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch clipboard history:', err);
      setError(String(err));
    }
  }, [searchQuery]);

  const refreshSessions = useCallback(async () => {
    try {
      const result = await invoke<Session[]>('get_sessions');
      setSessions(result);
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const result = await invoke<AppSettings>('get_settings');
      setSettings(result);
    } catch (err) {
      console.error('Failed to fetch settings:', err);
      setSettings(DEFAULT_SETTINGS);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      await Promise.all([refreshHistory(), refreshSessions(), refreshSettings()]);
      setIsLoading(false);
    };
    init();
  }, []);

  // Re-fetch when search changes
  useEffect(() => {
    refreshHistory();
  }, [searchQuery]);

  // Listen for clipboard change events from backend
  useEffect(() => {
    let mounted = true;

    const setupListener = async () => {
      try {
        const unlisten = await listen<ClipboardItem>('clipboard-changed', (event) => {
          if (!mounted) return;
          setItems(prev => {
            // Check if item already exists
            const exists = prev.some(item => item.id === event.payload.id);
            if (exists) {
              return prev.map(item =>
                item.id === event.payload.id ? event.payload : item
              );
            }
            // Add to front, remove duplicates by content
            const filtered = prev.filter(item =>
              item.raw_content !== event.payload.raw_content
            );
            return [event.payload, ...filtered];
          });
        });
        unlistenRef.current = unlisten;
      } catch (err) {
        console.error('Failed to setup clipboard listener:', err);
      }
    };

    setupListener();

    // Polling fallback: refresh every 2s in case events are missed
    const pollInterval = setInterval(async () => {
      if (!mounted) return;
      try {
        const result = await invoke<ClipboardItem[]>('get_clipboard_history', {
          limit: 200,
          offset: 0,
          search: null,
        });
        setItems(prev => {
          if (result.length === 0 && prev.length === 0) return prev;
          if (result.length === prev.length && result[0]?.id === prev[0]?.id) return prev;
          return result;
        });
      } catch (_) {}
    }, 2000);

    return () => {
      mounted = false;
      clearInterval(pollInterval);
      if (unlistenRef.current) {
        unlistenRef.current();
      }
    };
  }, []);

  const filteredItems = items.filter(item => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.content.toLowerCase().includes(q) ||
      item.raw_content.toLowerCase().includes(q) ||
      item.content_type.toLowerCase().includes(q) ||
      (item.language && item.language.toLowerCase().includes(q)) ||
      (item.domain && item.domain.toLowerCase().includes(q)) ||
      (item.tags && item.tags.some(tag => tag.toLowerCase().includes(q)))
    );
  });

  const copyItem = useCallback(async (id: number) => {
    try {
      await invoke('copy_to_clipboard', { id });
      setLastCopiedId(id);
      // Update use count optimistically
      setItems(prev =>
        prev.map(item =>
          item.id === id
            ? { ...item, use_count: item.use_count + 1, last_used_at: new Date().toISOString() }
            : item
        )
      );
      setTimeout(() => setLastCopiedId(null), 1500);
    } catch (err) {
      console.error('Failed to copy item:', err);
      setError(String(err));
    }
  }, []);

  const deleteItem = useCallback(async (id: number) => {
    try {
      await invoke('delete_clipboard_item', { id });
      setItems(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      console.error('Failed to delete item:', err);
      setError(String(err));
    }
  }, []);

  const pinItem = useCallback(async (id: number, pinned: boolean) => {
    try {
      await invoke('pin_clipboard_item', { id, pinned });
      setItems(prev =>
        prev.map(item =>
          item.id === id ? { ...item, is_pinned: pinned } : item
        )
      );
    } catch (err) {
      console.error('Failed to pin item:', err);
      setError(String(err));
    }
  }, []);

  const addToSession = useCallback(async (itemId: number, sessionId: number) => {
    try {
      await invoke('add_item_to_session', { itemId, sessionId });
      setItems(prev =>
        prev.map(item => item.id === itemId ? { ...item, session_id: sessionId } : item)
      );
      await refreshSessions();
    } catch (err) {
      console.error('Failed to add item to session:', err);
      setError(String(err));
    }
  }, [refreshSessions]);

  const createSession = useCallback(async (
    name: string,
    description?: string,
    color?: string
  ): Promise<Session | null> => {
    try {
      const session = await invoke<Session>('create_session', { name, description, color });
      setSessions(prev => [...prev, session]);
      return session;
    } catch (err) {
      console.error('Failed to create session:', err);
      setError(String(err));
      return null;
    }
  }, []);

  const deleteSession = useCallback(async (id: number) => {
    try {
      await invoke('delete_session', { id });
      setSessions(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error('Failed to delete session:', err);
      setError(String(err));
    }
  }, []);

  const updateSettings = useCallback(async (newSettings: AppSettings) => {
    try {
      await invoke('update_settings', { settings: newSettings });
      setSettings(newSettings);
    } catch (err) {
      console.error('Failed to update settings:', err);
      setError(String(err));
    }
  }, []);

  const validateLicense = useCallback(async (key: string): Promise<boolean> => {
    try {
      return await invoke<boolean>('validate_license', { key });
    } catch (err) {
      console.error('Failed to validate license:', err);
      return false;
    }
  }, []);

  return {
    items,
    filteredItems,
    sessions,
    settings,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    refreshHistory,
    refreshSessions,
    refreshSettings,
    copyItem,
    deleteItem,
    pinItem,
    addToSession,
    createSession,
    deleteSession,
    updateSettings,
    validateLicense,
    lastCopiedId,
  };
}
