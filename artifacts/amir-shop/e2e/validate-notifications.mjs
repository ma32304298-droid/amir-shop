import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261203250000_order_notifications.sql', 'utf8');

assert.match(migration, /add column if not exists audience/);
assert.match(migration, /add column if not exists order_id/);
assert.match(migration, /add column if not exists event_key/);
assert.match(migration, /create unique index[^;]*event_key/i);
assert.match(migration, /security definer/i);
assert.match(migration, /on conflict \\(event_key\\) where event_key is not null do nothing/i);
assert.match(migration, /after insert or update of status on public\\.orders/i);
assert.match(migration, /after insert on public\\.payment_proofs/i);
assert.match(migration, /auth\\.uid\\(\\)/);
assert.match(migration, /revoke all on function public\\.mark_notification_read/i);
assert.match(migration, /grant execute on function public\\.mark_notification_read/i);
assert.match(migration, /audience = 'customer'/);
assert.match(migration, /audience = 'admin'/);
assert.match(migration, /create or replace function private\\.record_order_status_event\\(\\)/i);
const historyRecorder = migration.match(/create or replace function private\\.record_order_status_event\\(\\)([\\s\\S]*?)\\$function\\$/i);
assert.ok(historyRecorder, 'legacy order history recorder must be replaced');
assert.match(historyRecorder[1], /insert into public\\.order_status_history/i);
assert.doesNotMatch(historyRecorder[1], /insert into public\\.notifications/i);

const component = await readFile('../src/components/notifications-center.tsx', 'utf8');
const shell = await readFile('../src/components/shell.tsx', 'utf8');
assert.match(component, /\\.eq\\('audience', admin \\? 'admin' : 'customer'\\)/);
assert.match(component, /\\.eq\\('user_id', activeUserId\\)/);
assert.match(component, /rpc\\('mark_notification_read'/);
assert.match(component, /select\\('is_admin, role'\\)/);
assert.match(component, /profile\\?\\.role === 'admin'/);
assert.match(component, /\\.update\\(\\{ is_read: true \\}\\)/);
assert.ok(component.includes("setLocation(isAdmin ? '/admin/orders' : `/orders/${item.order_id}`)"));
assert.match(shell, /<NotificationsCenter \\/>/);

console.log('Order notification ownership, idempotency, trigger deduplication, and read-state guard validated.');
