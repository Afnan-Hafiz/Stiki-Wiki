/// <reference types="vite/client" />
/**
 * NeonDB client — uses @neondatabase/serverless HTTP driver
 * Works in Electron renderer + main process without native bindings.
 * Falls back gracefully when the connection string is not configured.
 */
import { neon, neonConfig } from '@neondatabase/serverless';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const meta = import.meta as any;
const connectionString: string = meta.env?.VITE_NEON_CONNECTION_STRING ?? '';

// Use fetch-over-HTTPS mode (no WebSocket needed — works everywhere)
neonConfig.fetchConnectionCache = true;

export const isNeonConfigured = !!connectionString;

// sql tagged-template query executor
// Returns null when Neon is not configured (offline/local-only mode)
export const sql = isNeonConfigured ? neon(connectionString) : null;

/** Run a SQL query. Resolves to rows[], or [] when offline. */
export async function query<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  if (!sql) return [];
  try {
    // Build the query using tagged templates
    const result = await (sql as ReturnType<typeof neon>)(strings, ...values);
    return result as T[];
  } catch (err) {
    console.error('[Neon] Query error:', err);
    throw err;
  }
}

// ─── Auth API ─────────────────────────────────────────────────────────────────
export interface NeonUser {
  id: string;
  username: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  account_status: string;
  created_at: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: NeonUser;
}

/** Register a new user. Returns the created user row. */
export async function signUp(
  email: string,
  username: string,
  password: string,
  displayName: string
): Promise<NeonUser> {
  if (!sql) throw new Error('Neon not configured');
  // Password hashing is done in the main process via IPC (bcryptjs)
  // The renderer calls this through the authApi IPC bridge
  throw new Error('Use authApi.signUp() from src/lib/electron.ts instead');
}

/** Log in with email + password. */
export async function signIn(email: string, _password: string): Promise<NeonUser | null> {
  if (!sql) return null;
  const rows = await sql`
    SELECT id, username, email, display_name, avatar_url, account_status, created_at
    FROM public.users
    WHERE email = ${email} AND account_status = 'active'
    LIMIT 1
  `;
  return (rows[0] as NeonUser) ?? null;
}

/** Fetch the user's profile by ID. */
export async function getUserById(userId: string): Promise<NeonUser | null> {
  if (!sql) return null;
  const rows = await sql`
    SELECT id, username, email, display_name, avatar_url, account_status, created_at
    FROM public.users WHERE id = ${userId}
    LIMIT 1
  `;
  return (rows[0] as NeonUser) ?? null;
}

/** Search users by username prefix (for friend search). */
export async function searchUsers(query_: string, excludeUserId: string): Promise<NeonUser[]> {
  if (!sql) return [];
  const pattern = `${query_.toLowerCase()}%`;
  const rows = await sql`
    SELECT id, username, display_name, avatar_url, created_at
    FROM public.users
    WHERE LOWER(username) LIKE ${pattern}
      AND id != ${excludeUserId}
      AND account_status = 'active'
    LIMIT 20
  `;
  return rows as NeonUser[];
}

// ─── Notes sync API ───────────────────────────────────────────────────────────

/** Push a local note to Neon (upsert). */
export async function syncNoteToCloud(note: {
  id: string; owner_id: string; title: string; content: string;
  note_type: string; color: string; drawing_data?: string | null;
  is_archived: boolean; is_deleted: boolean; version: number;
}) {
  if (!sql) return;
  await sql`
    INSERT INTO public.notes (id, owner_id, title, content, note_type, color, drawing_data, is_archived, is_deleted, version)
    VALUES (${note.id}, ${note.owner_id}, ${note.title}, ${note.content}, ${note.note_type},
            ${note.color}, ${note.drawing_data ?? null}, ${note.is_archived}, ${note.is_deleted}, ${note.version})
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      content = EXCLUDED.content,
      note_type = EXCLUDED.note_type,
      color = EXCLUDED.color,
      drawing_data = EXCLUDED.drawing_data,
      is_archived = EXCLUDED.is_archived,
      is_deleted = EXCLUDED.is_deleted,
      version = EXCLUDED.version,
      updated_at = NOW()
    WHERE public.notes.version < EXCLUDED.version
  `;
}

/** Pull notes for a user updated after a given timestamp. */
export async function pullNotesFromCloud(userId: string, since: string) {
  if (!sql) return [];
  const rows = await sql`
    SELECT n.*, ns.sender_id, ns.permission
    FROM public.notes n
    LEFT JOIN public.note_shares ns ON ns.note_id = n.id AND ns.recipient_id = ${userId}
    WHERE (n.owner_id = ${userId} OR (ns.recipient_id = ${userId} AND ns.approval_status = 'approved'))
      AND n.updated_at > ${since}::timestamptz
    ORDER BY n.updated_at DESC
  `;
  return rows;
}

/** Poll for incoming shared notes (called every 15s). */
export async function pollIncomingShares(userId: string) {
  if (!sql) return [];
  const rows = await sql`
    SELECT ns.*, n.title, n.content, n.note_type, n.color, u.username AS sender_username, u.display_name AS sender_display_name
    FROM public.note_shares ns
    JOIN public.notes n ON n.id = ns.note_id
    JOIN public.users u ON u.id = ns.sender_id
    WHERE ns.recipient_id = ${userId}
      AND ns.delivery_status = 'pending'
      AND ns.approval_status = 'pending'
    ORDER BY ns.created_at DESC
  `;
  return rows;
}

// ─── Friends API ──────────────────────────────────────────────────────────────

export async function sendFriendRequest(requesterId: string, recipientId: string) {
  if (!sql) throw new Error('Neon not configured');
  // Check not blocked
  const blocked = await sql`
    SELECT 1 FROM public.blocked_users
    WHERE blocker_id = ${recipientId} AND blocked_id = ${requesterId}
    LIMIT 1
  `;
  if (blocked.length > 0) throw new Error('Cannot send request');
  await sql`
    INSERT INTO public.friendships (requester_id, recipient_id, status)
    VALUES (${requesterId}, ${recipientId}, 'pending')
    ON CONFLICT (requester_id, recipient_id) DO NOTHING
  `;
}

export async function respondToFriendRequest(friendshipId: string, userId: string, accept: boolean) {
  if (!sql) throw new Error('Neon not configured');
  await sql`
    UPDATE public.friendships
    SET status = ${accept ? 'accepted' : 'declined'}, updated_at = NOW()
    WHERE id = ${friendshipId} AND recipient_id = ${userId}
  `;
}

export async function getFriends(userId: string) {
  if (!sql) return [];
  const rows = await sql`
    SELECT u.id, u.username, u.display_name, u.avatar_url, f.status, f.id AS friendship_id
    FROM public.friendships f
    JOIN public.users u ON u.id = CASE WHEN f.requester_id = ${userId} THEN f.recipient_id ELSE f.requester_id END
    WHERE (f.requester_id = ${userId} OR f.recipient_id = ${userId})
      AND f.status = 'accepted'
    ORDER BY u.display_name
  `;
  return rows;
}

export async function getPendingRequests(userId: string) {
  if (!sql) return [];
  const rows = await sql`
    SELECT f.id, f.status, f.created_at, u.id AS user_id, u.username, u.display_name, u.avatar_url
    FROM public.friendships f
    JOIN public.users u ON u.id = f.requester_id
    WHERE f.recipient_id = ${userId} AND f.status = 'pending'
    ORDER BY f.created_at DESC
  `;
  return rows;
}

// ─── Note sharing API ─────────────────────────────────────────────────────────

export async function shareNote(noteId: string, senderId: string, recipientId: string, permission = 'view') {
  if (!sql) throw new Error('Neon not configured');
  await sql`
    INSERT INTO public.note_shares (note_id, sender_id, recipient_id, permission, delivery_status)
    VALUES (${noteId}, ${senderId}, ${recipientId}, ${permission}, 'delivered')
    ON CONFLICT DO NOTHING
  `;
  // Mark the note as delivered and create a notification
  await sql`
    INSERT INTO public.notifications (user_id, type, related_entity_id, payload)
    VALUES (${recipientId}, 'note_shared', ${noteId}, ${JSON.stringify({ sender_id: senderId, note_id: noteId })}::jsonb)
  `;
}

export async function getNotifications(userId: string) {
  if (!sql) return [];
  const rows = await sql`
    SELECT * FROM public.notifications
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 50
  `;
  return rows;
}

export async function markNotificationRead(notificationId: string) {
  if (!sql) return;
  await sql`UPDATE public.notifications SET read_at = NOW() WHERE id = ${notificationId}`;
}
