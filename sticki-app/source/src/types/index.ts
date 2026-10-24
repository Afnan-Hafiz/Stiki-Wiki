// ─── Core Types ──────────────────────────────────────────────────────────────

export type NoteColor =
  | '#FFF3A3'  // yellow
  | '#E8D5FF'  // lavender
  | '#C8E6FF'  // blue
  | '#C8F0E8'  // mint
  | '#FFD8C0'  // peach
  | '#FFD0E0'  // pink
  | '#FFFFFF'  // white
  | '#F0F0F0'  // gray
  | string;    // custom

export type NoteType = 'text' | 'checklist' | 'drawing' | 'mixed';
export type SyncStatus = 'local' | 'pending' | 'synced' | 'conflict';
export type Permission = 'view' | 'edit' | 'manage';
export type DeliveryStatus = 'draft' | 'sending' | 'delivered' | 'failed';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type TeamRole = 'owner' | 'admin' | 'member';
export type FriendshipStatus = 'pending' | 'accepted' | 'declined' | 'blocked';

export interface Note {
  id: string;
  title: string;
  content: string;
  note_type: NoteType;
  color: NoteColor;
  owner_id: string;
  remote_id?: string;
  is_private: number;
  is_archived: number;
  is_deleted: number;
  deleted_at?: string | null;
  reminder_at?: string | null;
  tags?: string; // JSON array of tag strings
  font_family?: 'sans' | 'handwriting' | 'mono';
  drawing_data?: string | null;
  attachments: string; // JSON
  version: number;
  sync_status: SyncStatus;
  created_at: string;
  updated_at: string;
  // Joined
  placement?: NotePlacement;
  checklist_items?: ChecklistItem[];
}

export interface NotePlacement {
  id: string;
  note_id: string;
  user_id: string;
  display_id?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  is_visible: number;
  is_pinned: number;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  note_id: string;
  text: string;
  is_completed: number;
  sort_order: number;
  due_at?: string | null;
  assigned_user_id?: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface NoteAttachment {
  id: string;
  note_id: string;
  mime_type: string;
  size_bytes: number;
  data_url?: string; // base64 data URL for local images
  storage_key?: string; // remote storage key
  filename?: string;
}

// ─── User / Auth ──────────────────────────────────────────────────────────────

export interface User {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string | null;
  email?: string;
  google_id?: string;
  created_at: string;
}

export interface Friendship {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  // Joined
  other_user?: User;
}

// ─── Teams ────────────────────────────────────────────────────────────────────

export interface Team {
  id: string;
  name: string;
  owner_id: string;
  description?: string;
  created_at: string;
  // Joined
  members?: TeamMember[];
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: TeamRole;
  joined_at: string;
  // Joined
  user?: User;
}

// ─── Shares ───────────────────────────────────────────────────────────────────

export interface NoteShare {
  id: string;
  note_id: string;
  sender_id: string;
  recipient_id?: string;
  recipient_team_id?: string;
  permission: Permission;
  delivery_status: DeliveryStatus;
  approval_status: ApprovalStatus;
  created_at: string;
  updated_at: string;
  // Joined
  note?: Note;
  sender?: User;
  recipient?: User;
}

// ─── Settings ────────────────────────────────────────────────────────────────

export interface AppSettings {
  theme: 'dark' | 'light' | 'system';
  global_shortcut: string;
  auto_start: 'true' | 'false';
  incoming_notes: 'all' | 'friends_only' | 'none';
  user_id: string;
  notifications_enabled: 'true' | 'false';
  default_color?: string;
  default_font?: 'sans' | 'handwriting' | 'mono';
  note_rotation?: 'true' | 'false';
}

// ─── Display ─────────────────────────────────────────────────────────────────

export interface DisplayInfo {
  id: number;
  bounds: { x: number; y: number; width: number; height: number };
  workArea: { x: number; y: number; width: number; height: number };
  scaleFactor: number;
  isPrimary: boolean;
}

// ─── Navigation ──────────────────────────────────────────────────────────────

export type NavSection =
  | 'desktop'
  | 'all-notes'
  | 'shared-with-me'
  | 'sent-notes'
  | 'tasks'
  | 'reminders'
  | 'friends'
  | 'teams'
  | 'archived'
  | 'trash'
  | 'settings';

// ─── Note colors palette ──────────────────────────────────────────────────────

export const NOTE_COLORS: { label: string; value: NoteColor; textColor: string; isDark?: boolean }[] = [
  // Dark mode sticky notes (Charcoal & obsidian tones for dark desktops)
  { label: 'Charcoal', value: '#18181B', textColor: '#F4F4F5', isDark: true },
  { label: 'Deep Amber', value: '#242105', textColor: '#FFE500', isDark: true },
  { label: 'Midnight', value: '#0F172A', textColor: '#93C5FD', isDark: true },
  { label: 'Deep Forest', value: '#062016', textColor: '#86EFAC', isDark: true },
  { label: 'Deep Plum', value: '#200D2B', textColor: '#E9D5FF', isDark: true },
  // Classic daytime sticky notes
  { label: 'Canary Yellow', value: '#FFF3A3', textColor: '#4A4000' },
  { label: 'Lavender', value: '#E8D5FF', textColor: '#3A1F6E' },
  { label: 'Sky Blue', value: '#C8E6FF', textColor: '#0D3A6E' },
  { label: 'Mint Green', value: '#C8F0E8', textColor: '#0D4A3A' },
  { label: 'Warm Peach', value: '#FFD8C0', textColor: '#6E2D00' },
  { label: 'Rose Pink', value: '#FFD0E0', textColor: '#6E0D2A' },
  { label: 'Pure White', value: '#FFFFFF', textColor: '#1A1A1A' },
];

export function getNoteTextColor(noteColor: NoteColor): string {
  if (!noteColor) return '#1A1A1A';
  const found = NOTE_COLORS.find(c => c.value.toLowerCase() === (noteColor || '').toLowerCase());
  if (found) return found.textColor;

  // Compute perceptual luminance for custom colors
  if (typeof noteColor === 'string' && noteColor.startsWith('#') && noteColor.length >= 7) {
    const r = parseInt(noteColor.slice(1, 3), 16) || 0;
    const g = parseInt(noteColor.slice(3, 5), 16) || 0;
    const b = parseInt(noteColor.slice(5, 7), 16) || 0;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.5 ? '#1A1A1A' : '#F4F4F5';
  }
  return '#1A1A1A';
}
