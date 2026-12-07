import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type NotificationRow = {
  id: number;
  title: string;
  message: string;
  kind: string;
  order_id: number | null;
  is_read: boolean;
  created_at: string;
};

export function NotificationsCenter() {
  const { i18n } = useTranslation();
  const [, setLocation] = useLocation();
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const language = i18n.language.startsWith('fr') ? 'fr' : i18n.language.startsWith('en') ? 'en' : 'ar';
  const labels = {
    ar: { title: 'الإشعارات', empty: 'لا توجد إشعارات حتى الآن', allRead: 'كل الإشعارات مقروءة', markRead: 'تعليم كمقروء', loading: 'جارٍ التحميل...', error: 'تعذر تحميل الإشعارات', openOrder: 'عرض الطلب' },
    en: { title: 'Notifications', empty: 'No notifications yet', allRead: 'All notifications are read', markRead: 'Mark as read', loading: 'Loading...', error: 'Could not load notifications', openOrder: 'View order' },
    fr: { title: 'Notifications', empty: 'Aucune notification', allRead: 'Toutes les notifications sont lues', markRead: 'Marquer comme lu', loading: 'Chargement...', error: 'Impossible de charger les notifications', openOrder: 'Voir la commande' },
  }[language];

  const load = useCallback(async (activeUserId: string, admin: boolean) => {
    setLoading(true);
    setError('');
    let query = supabase.from('notifications')
      .select('id,title,message,kind,order_id,is_read,created_at')
      .eq('audience', admin ? 'admin' : 'customer')
      .order('created_at', { ascending: false })
      .limit(20);
    if (!admin) query = query.eq('user_id', activeUserId);
    const { data, error: queryError } = await query;
    if (queryError) {
      console.error('Could not load notifications:', queryError);
      setError(labels.error);
    } else {
      setItems((data || []) as NotificationRow[]);
    }
    setLoading(false);
  }, [labels.error]);

  useEffect(() => {
    let alive = true;
    const initialize = async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!alive) return;
      if (authError || !user) {
        setUserId(null);
        setIsAdmin(false);
        setItems([]);
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from('profiles').select('is_admin, role').eq('user_id', user.id).maybeSingle();
      if (!alive) return;
      const admin = !profileError && (profile?.is_admin === true || profile?.role === 'admin');
      setUserId(user.id);
      setIsAdmin(admin);
      await load(user.id, admin);
    };
    void initialize();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      if (alive) void initialize();
    });
    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible' && userId) void load(userId, isAdmin);
    };
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      alive = false;
      authListener.subscription.unsubscribe();
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, [load, userId, isAdmin]);

  const unreadCount = useMemo(() => items.filter(item => !item.is_read).length, [items]);

  const markRead = async (item: NotificationRow) => {
    if (item.is_read || updatingId !== null || !userId) return true;
    setUpdatingId(item.id);
    const result = isAdmin
      ? await supabase.from('notifications').update({ is_read: true }).eq('id', item.id).eq('audience', 'admin')
      : await supabase.rpc('mark_notification_read', { p_notification_id: item.id });
    const failed = 'error' in result && Boolean(result.error);
    if (failed || (!isAdmin && result.data !== true)) {
      console.error('Could not mark notification as read:', 'error' in result ? result.error : null);
      setUpdatingId(null);
      return false;
    }
    setItems(current => current.map(row => row.id === item.id ? { ...row, is_read: true } : row));
    setUpdatingId(null);
    return true;
  };

  const handleOpen = async (item: NotificationRow) => {
    const marked = await markRead(item);
    if (!marked) return;
    setOpen(false);
    if (item.order_id) setLocation(isAdmin ? '/admin/orders' : `/orders/${item.order_id}`);
  };

  if (!userId) return null;

  return (
    <div className="relative">
      <button type="button" onClick={() => { setOpen(value => !value); if (!open) void load(userId, isAdmin); }}
        aria-label={labels.title} aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-cyan-300/30 hover:text-white">
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-black text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {open && (
        <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="absolute end-0 top-12 z-[70] w-[min(90vw,380px)] overflow-hidden rounded-2xl border border-white/10 bg-[#10101a] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <h2 className="font-bold text-white">{labels.title}</h2>
            <span className="text-xs text-slate-400">{unreadCount} {language === 'ar' ? 'غير مقروء' : language === 'fr' ? 'non lues' : 'unread'}</span>
          </div>
          <div className="max-h-[min(65vh,480px)] overflow-y-auto">
            {loading && <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin" />{labels.loading}</div>}
            {!loading && error && <p role="alert" className="p-5 text-sm text-amber-300">{error}</p>}
            {!loading && !error && items.length === 0 && <p className="p-7 text-center text-sm text-slate-400">{labels.empty}</p>}
            {!loading && !error && items.map(item => (
              <button type="button" key={item.id} onClick={() => void handleOpen(item)}
                className={`block w-full border-b border-white/5 px-4 py-3 text-start transition hover:bg-white/[0.04] ${item.is_read ? 'opacity-70' : 'bg-violet-500/[0.06]'}`}>
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-white">{item.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-300">{item.message}</span>
                    <span className="mt-2 block text-[10px] text-slate-500">{new Date(item.created_at).toLocaleString(language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : 'ar-MR')}</span>
                    {item.order_id && <span className="mt-2 inline-block text-xs font-semibold text-cyan-300">{labels.openOrder} #{item.order_id}</span>}
                  </span>
                  {!item.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-300" />}
                  {updatingId === item.id && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-300" />}
                </span>
              </button>
            ))}
          </div>
          {!loading && items.length > 0 && unreadCount === 0 && <div className="flex items-center justify-center gap-2 p-3 text-xs text-emerald-300"><CheckCheck className="h-4 w-4" />{labels.allRead}</div>}
          <div className="border-t border-white/10 p-2">
            <button type="button" onClick={() => void load(userId, isAdmin)} className="w-full rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5">{language === 'ar' ? 'تحديث الإشعارات' : language === 'fr' ? 'Actualiser' : 'Refresh notifications'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
