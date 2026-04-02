export interface ClipboardItem {
  id: number;
  content: string;
  content_type: 'text' | 'code' | 'url' | 'json' | 'image';
  language?: string;
  formatted_content?: string;
  raw_content: string;
  created_at: string;
  last_used_at: string;
  use_count: number;
  score: number;
  is_pinned: boolean;
  session_id?: number;
  tags?: string[];
  domain?: string;
  preview?: string;
}

export interface Session {
  id: number;
  name: string;
  description?: string;
  created_at: string;
  item_count: number;
  color?: string;
  icon?: string;
}

export interface AppSettings {
  max_history: number;
  global_shortcut: string;
  launch_at_startup: boolean;
  show_in_tray: boolean;
  auto_format_code: boolean;
  clean_urls: boolean;
  normalize_whitespace: boolean;
  pro_license?: string;
  sync_enabled: boolean;
}
