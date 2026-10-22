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
  avatar_url?: string;
  email?: string;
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
  theme: 'dark' | 'light';
  global_shortcut: string;
  auto_start: 'true' | 'false';
  incoming_notes: 'all' | 'friends_only' | 'none';
  user_id: string;
  notifications_enabled: 'true' | 'false';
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
  | 'friends'
  | 'teams'
  | 'archived'
  | 'settings';

// ─── Note colors palette ──────────────────────────────────────────────────────

export const NOTE_COLORS: { label: string; value: NoteColor; textColor: string }[] = [
  { label: 'Yellow', value: '#FFF3A3', textColor: '#4A4000' },
  { label: 'Lavender', value: '#E8D5FF', textColor: '#3A1F6E' },
  { label: 'Blue', value: '#C8E6FF', textColor: '#0D3A6E' },
  { label: 'Mint', value: '#C8F0E8', textColor: '#0D4A3A' },
  { label: 'Peach', value: '#FFD8C0', textColor: '#6E2D00' },
  { label: 'Pink', value: '#FFD0E0', textColor: '#6E0D2A' },
  { label: 'White', value: '#FFFFFF', textColor: '#1A1A1A' },
  { label: 'Gray', value: '#F0F0F0', textColor: '#2A2A2A' },
];

export function getNoteTextColor(noteColor: NoteColor): string {
  const found = NOTE_COLORS.find(c => c.value === noteColor);
  return found?.textColor ?? '#1A1A1A';
}
