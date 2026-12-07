import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import { Database } from '@/lib/database.types';
import { Plus, Edit2, Power, X, Loader2, Image as ImageIcon, Search, ChevronRight, ChevronLeft, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

type Game = Database['public']['Tables']['games']['Row'];

export default function AdminGames() {
  const { t } = useTranslation();
  useAdminAuth();

  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const filteredGames = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return term ? games.filter(game => game.name.toLowerCase().includes(term)) : games;
  }, [games, searchTerm]);
  const visibleGames = filteredGames.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageCount = Math.max(1, Math.ceil(filteredGames.length / PAGE_SIZE));
  const activeCount = games.filter(game => game.active).length;
  const inactiveCount = games.length - activeCount;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    image: '',
    active: true,
  });

  const fetchGames = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('games').select('*').order('created_at', { ascending: false });
    if (data) setGames(data);
    if (error) toast.error(error.message);
    setLoading(false);
  };

  useEffect(() => {
    fetchGames();
  }, []);

  useEffect(() => { setPage(1); }, [searchTerm]);

  const openModal = (game?: Game) => {
    if (game) {
      setEditingId(game.id);
      setFormData({
        name: game.name,
        image: game.image || '',
        active: game.active ?? true,
      });
    } else {
      setEditingId(null);
      setFormData({ name: '', image: '', active: true });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      name: formData.name,
      image: formData.image || null,
      active: formData.active,
    };

    try {
      if (editingId) {
        const { error } = await supabase.from('games').update(payload).eq('id', editingId);
        if (error) throw error;
        toast.success('تم تحديث اللعبة بنجاح');
      } else {
        const { error } = await supabase.from('games').insert(payload);
        if (error) throw error;
        toast.success('تمت إضافة اللعبة بنجاح');
      }
      closeModal();
      fetchGames();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Retain games referenced by historical orders; hide them through soft deactivation.
  const handleToggleActive = async (game: Game) => {
    const nextActive = !(game.active ?? false);
    const message = nextActive
      ? 'هل تريد إعادة تفعيل اللعبة؟'
      : 'سيتم إيقاف ظهور اللعبة للشراء مع الاحتفاظ بالطلبات والباقات السابقة. هل تريد المتابعة؟';
    if (!confirm(message)) return;
    try {
      const { error } = await supabase.from('games').update({ active: nextActive }).eq('id', game.id);
      if (error) throw error;
      toast.success(nextActive ? 'تمت إعادة تفعيل اللعبة' : 'تم إيقاف اللعبة مع حفظ سجلها');
      await fetchGames();
    } catch (error: any) {
      toast.error(error.message || 'تعذر تحديث حالة اللعبة');
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div><p className="mb-2 text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • GAME MANAGEMENT</p><h1 className="text-2xl font-black text-white md:text-3xl">إدارة الألعاب</h1><p className="mt-2 text-sm text-[#a99b7e]">إدارة ظهور الألعاب وصورها مع الحفاظ على سجلات الطلبات السابقة.</p></div>
          <button 
            onClick={() => openModal()}
            className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg flex items-center gap-2 font-medium glow-primary transition-all"
          >
            <Plus className="w-5 h-5" />
            {t('admin.games.add')}
          </button>
        </div>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/10 bg-[#11100c] p-4"><p className="text-xs text-[#a99b7e]">إجمالي الألعاب</p><p className="mt-2 text-2xl font-black text-white">{loading ? '—' : games.length}</p></div><div className="rounded-2xl border border-emerald-500/20 bg-[#11100c] p-4"><p className="text-xs text-[#a99b7e]">ألعاب نشطة</p><p className="mt-2 text-2xl font-black text-emerald-300">{loading ? '—' : activeCount}</p></div><div className="rounded-2xl border border-amber-500/20 bg-[#11100c] p-4"><p className="text-xs text-[#a99b7e]">ألعاب متوقفة</p><p className="mt-2 text-2xl font-black text-amber-300">{loading ? '—' : inactiveCount}</p></div></section>

        <div className="bg-card border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-white">قائمة الألعاب</h2><p className="mt-1 text-xs text-[#95886e]">{filteredGames.length} لعبة</p></div><div className="flex items-center gap-2"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 sm:w-72"><Search className="h-4 w-4 shrink-0 text-[#95886e]"/><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="ابحث عن لعبة..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#756b57]"/></label><button onClick={() => fetchGames()} disabled={loading} aria-label="تحديث الألعاب" className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/5 disabled:opacity-40"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}/></button></div></div>
          {loading ? (
            <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm text-right">
                <thead className="bg-white/5 text-muted-foreground uppercase text-xs">
                  <tr>
                    <th className="px-6 py-4 w-20">الصورة</th>
                    <th className="px-6 py-4">اسم اللعبة</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 text-right">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visibleGames.map((game) => (
                    <tr key={game.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4">
                        <div className="w-12 h-12 rounded overflow-hidden bg-white/5 flex items-center justify-center">
                          {game.image ? (
                            <img src={game.image.startsWith("http") ? game.image : `${import.meta.env.BASE_URL}${(game.image.startsWith('/') ? game.image.slice(1) : game.image)}`} alt="" loading="lazy" className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-6 h-6 text-white/20" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-white">{game.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${game.active ? 'bg-green-500/20 text-green-500' : 'bg-white/10 text-white/50'}`}>
                          {game.active ? 'نشطة' : 'متوقفة'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openModal(game)} className="p-2 hover:bg-white/10 rounded-lg text-blue-400 transition-colors">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleToggleActive(game)} title={game.active ? 'إيقاف اللعبة دون حذفها' : 'إعادة تفعيل اللعبة'} aria-label={game.active ? 'إيقاف اللعبة' : 'إعادة تفعيل اللعبة'} className={`p-2 hover:bg-white/10 rounded-lg transition-colors ${game.active ? 'text-amber-400' : 'text-emerald-400'}`}>
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredGames.length === 0 && (
                    <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">لا توجد ألعاب مطابقة.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {!loading && <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3"><span className="text-xs text-[#95886e]">{filteredGames.length.toLocaleString('fr-FR')} لعبة</span><div className="flex items-center gap-2"><button aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronRight className="h-4 w-4"/></button><span className="min-w-20 text-center text-xs text-[#a99b7e]">صفحة {page} من {pageCount}</span><button aria-label="الصفحة التالية" disabled={page >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronLeft className="h-4 w-4"/></button></div></div>}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-md flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h2 className="text-xl font-bold text-white">{editingId ? t('admin.games.edit') : t('admin.games.add')}</h2>
              <button onClick={closeModal} className="p-2 hover:bg-white/10 rounded-lg text-muted-foreground transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-white/80">{t('admin.games.name')}</label>
                <input
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-primary"
                  placeholder="مثال: PUBG Mobile"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-white/80">{t('admin.games.imageUrl')}</label>
                <input
                  value={formData.image}
                  onChange={e => setFormData({...formData, image: e.target.value})}
                  className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-primary"
                  placeholder="catalog/pubg-mobile.svg أو رابط صورة"
                />
                {formData.image && (
                  <div className="mt-2 w-16 h-16 rounded overflow-hidden border border-white/10">
                    <img src={formData.image.startsWith("http") ? formData.image : `${import.meta.env.BASE_URL}${formData.image.startsWith("/") ? formData.image.slice(1) : formData.image}`} alt="معاينة صورة اللعبة" loading="lazy" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-3 cursor-pointer mt-2 p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors">
                <input type="checkbox" checked={formData.active} onChange={e => setFormData({...formData, active: e.target.checked})} className="w-5 h-5 accent-primary bg-background border-white/20" />
                <span className="font-medium text-white">{t('admin.games.isActive')}</span>
              </label>

              <div className="mt-4 flex justify-end gap-3">
                <button type="button" onClick={closeModal} className="px-6 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white font-medium transition-colors">{t('common.cancel')}</button>
                <button type="submit" disabled={submitting} className="px-6 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white font-medium transition-colors flex items-center gap-2">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
