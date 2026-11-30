import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import { Database } from '@/lib/database.types';
import { Plus, Edit2, Power, X, Loader2, Search, ChevronRight, ChevronLeft, RefreshCw, Package as PackageIcon } from 'lucide-react';
import { toast } from 'sonner';

type Package = Database['public']['Tables']['packages']['Row'] & { games: { name: string } | null };
type Game = Database['public']['Tables']['games']['Row'];

export default function AdminPackages() {
  const { t } = useTranslation();
  useAdminAuth();

  const [packages, setPackages] = useState<Package[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [filterGameId, setFilterGameId] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;
  const filteredPackages = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return packages;
    return packages.filter(pkg => [pkg.name, pkg.amount, pkg.games?.name || '', pkg.description || '', String(pkg.price)].some(value => String(value).toLowerCase().includes(term)));
  }, [packages, searchTerm]);
  const pageCount = Math.max(1, Math.ceil(filteredPackages.length / PAGE_SIZE));
  const visiblePackages = filteredPackages.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeCount = packages.filter(pkg => pkg.active).length;
  const inactiveCount = packages.length - activeCount;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    game_id: 0,
    name: '',
    amount: '',
    price: 0,
    currency: 'MRU',
    description: '',
    active: true,
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: gamesData } = await supabase.from('games').select('*').order('name');
      if (gamesData) setGames(gamesData);

      let query = supabase.from('packages').select('*, games(name)').order('created_at', { ascending: false });
      if (filterGameId !== 'all') {
        query = query.eq('game_id', parseInt(filterGameId));
      }
      
      const { data: pkgsData, error } = await query;
      if (error) throw error;
      if (pkgsData) setPackages(pkgsData as any);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filterGameId]);

  useEffect(() => { setPage(1); }, [filterGameId, searchTerm]);

  const openModal = (pkg?: Package) => {
    if (pkg) {
      setEditingId(pkg.id);
      setFormData({
        game_id: pkg.game_id ?? 0,
        name: pkg.name,
        amount: pkg.amount,
        price: pkg.price ? pkg.price / 50 : 0,
        currency: 'MRU',
        description: pkg.description || '',
        active: pkg.active ?? true,
      });
    } else {
      setEditingId(null);
      setFormData({
        game_id: games[0]?.id || 0,
        name: '',
        amount: '',
        price: 0,
        currency: 'MRU',
        description: '',
        active: true,
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.game_id) { toast.error('اختر اللعبة'); return; }
    if (!Number.isFinite(formData.price) || formData.price <= 0) { toast.error('أدخل سعر الباقة بالدولار بشكل صحيح'); return; }
    const priceMru = Math.ceil(formData.price * 50);
    
    setSubmitting(true);
    const payload = {
      game_id: formData.game_id,
      name: formData.name,
      amount: formData.amount,
      price: priceMru,
      currency: 'MRU',
      product_type: 'currency',
      description: formData.description || null,
      active: formData.active,
    };

    try {
      if (editingId) {
        const { error } = await supabase.from('packages').update(payload).eq('id', editingId);
        if (error) throw error;
        toast.success('Package updated successfully');
      } else {
        const { error } = await supabase.from('packages').insert(payload);
        if (error) throw error;
        toast.success('Package added successfully');
      }
      closeModal();
      fetchData();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Keep package rows as historical references for existing orders.
  // Retiring a package is a soft deactivation, never a destructive delete.
  const handleToggleActive = async (pkg: Package) => {
    const nextActive = !(pkg.active ?? false);
    const message = nextActive
      ? 'هل تريد إعادة تفعيل هذه الباقة؟'
      : 'سيتم إيقاف ظهور الباقة للشراء، مع الاحتفاظ بها للطلبات السابقة. هل تريد المتابعة؟';
    if (!confirm(message)) return;

    try {
      const { error } = await supabase
        .from('packages')
        .update({ active: nextActive })
        .eq('id', pkg.id);
      if (error) throw error;
      toast.success(nextActive ? 'تمت إعادة تفعيل الباقة' : 'تم إيقاف الباقة مع حفظ سجلها');
      await fetchData();
    } catch (error: any) {
      toast.error(error.message || 'تعذر تحديث حالة الباقة');
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6" dir="rtl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div><p className="mb-2 text-xs tracking-[.2em] text-cyan-300">AMIR SHOP • CATALOG MANAGEMENT</p><h1 className="text-2xl font-black text-white md:text-3xl">إدارة الباقات والكتالوج</h1><p className="mt-2 text-sm text-slate-400">تحكم في الباقات والأسعار والحالة دون حذف سجل الطلبات السابقة.</p></div>
          
          <div className="flex items-center gap-4">
            <select 
              value={filterGameId} 
              onChange={(e) => setFilterGameId(e.target.value)}
              className="bg-card border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-primary"
            >
              <option value="all">كل الألعاب</option>
              {games.map(g => (
                <option key={g.id} value={g.id.toString()}>{g.name}</option>
              ))}
            </select>
            
            <button 
              onClick={() => openModal()}
              className="px-4 py-2 bg-secondary hover:bg-secondary/90 text-white rounded-lg flex items-center gap-2 font-medium glow-secondary transition-all"
            >
              <Plus className="w-5 h-5" />
              {t('admin.packages.add')}
            </button>
          </div>
        </div>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/10 bg-[#11111b] p-4"><PackageIcon className="mb-2 h-5 w-5 text-violet-300"/><p className="text-xs text-slate-400">الباقات ضمن التصفية</p><p className="mt-1 text-2xl font-black text-white">{loading ? '—' : packages.length}</p></div><div className="rounded-2xl border border-emerald-500/20 bg-[#11111b] p-4"><p className="text-xs text-slate-400">باقات نشطة</p><p className="mt-1 text-2xl font-black text-emerald-300">{loading ? '—' : activeCount}</p></div><div className="rounded-2xl border border-amber-500/20 bg-[#11111b] p-4"><p className="text-xs text-slate-400">باقات متوقفة</p><p className="mt-1 text-2xl font-black text-amber-300">{loading ? '—' : inactiveCount}</p></div></section>

        <div className="bg-card border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-white">قائمة الباقات</h2><p className="mt-1 text-xs text-slate-500">{filteredPackages.length} نتيجة</p></div><div className="flex items-center gap-2"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 sm:w-72"><Search className="h-4 w-4 shrink-0 text-slate-500"/><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="ابحث عن لعبة أو باقة..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600"/></label><button onClick={() => fetchData()} disabled={loading} aria-label="تحديث الباقات" className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/5 disabled:opacity-40"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}/></button></div></div>
          {loading ? (
            <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-secondary" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-sm text-right">
                <thead className="bg-white/5 text-muted-foreground uppercase text-xs">
                  <tr>
                    <th className="px-6 py-4">اللعبة</th>
                    <th className="px-6 py-4">اسم الباقة</th>
                    <th className="px-6 py-4">الكمية</th>
                    <th className="px-6 py-4">السعر</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visiblePackages.map((pkg) => (
                    <tr key={pkg.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-medium text-white">{pkg.games?.name}</td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-white">{pkg.name}</div>
                        {pkg.description && <div className="text-xs text-muted-foreground mt-0.5">{pkg.description}</div>}
                      </td>
                      <td className="px-6 py-4 font-mono text-secondary">{pkg.amount}</td>
                      <td className="px-6 py-4 font-bold text-white">{pkg.price} {pkg.currency}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${pkg.active ? 'bg-green-500/20 text-green-500' : 'bg-white/10 text-white/50'}`}>
                          {pkg.active ? 'نشطة' : 'متوقفة'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openModal(pkg)} className="p-2 hover:bg-white/10 rounded-lg text-blue-400 transition-colors">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleToggleActive(pkg)} title={pkg.active ? 'إيقاف الباقة دون حذفها' : 'إعادة تفعيل الباقة'} aria-label={pkg.active ? 'إيقاف الباقة' : 'إعادة تفعيل الباقة'} className={`p-2 hover:bg-white/10 rounded-lg transition-colors ${pkg.active ? 'text-amber-400' : 'text-emerald-400'}`}>
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredPackages.length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">لا توجد باقات مطابقة.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {!loading && <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3"><span className="text-xs text-slate-500">{filteredPackages.length.toLocaleString('fr-FR')} باقة</span><div className="flex items-center gap-2"><button aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronRight className="h-4 w-4"/></button><span className="min-w-20 text-center text-xs text-slate-400">صفحة {page} من {pageCount}</span><button aria-label="الصفحة التالية" disabled={page >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronLeft className="h-4 w-4"/></button></div></div>}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-lg flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h2 className="text-xl font-bold text-white">{editingId ? t('admin.packages.edit') : t('admin.packages.add')}</h2>
              <button onClick={closeModal} className="p-2 hover:bg-white/10 rounded-lg text-muted-foreground transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-white/80">{t('admin.packages.game')}</label>
                <select required value={formData.game_id} onChange={e => setFormData({...formData, game_id: parseInt(e.target.value)})} className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-secondary">
                  <option value={0} disabled>Select a Game</option>
                  {games.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-white/80">{t('admin.packages.name')}</label>
                  <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-secondary" placeholder="e.g. UC, Diamonds" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-white/80">{t('admin.packages.amount')}</label>
                  <input required value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-secondary font-mono" placeholder="e.g. 60+3" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-white/80">Description (optional)</label>
                <input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-secondary" placeholder="e.g. Best value pack" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-white/80">سعر الباقة بالدولار</label>
                  <input type="number" min="0.01" step="0.01" required value={formData.price} onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})} className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-secondary" />
                  <p className="mt-1 text-xs text-cyan-300">1 USD = 50 MRU — السعر المحفوظ: {Number.isFinite(formData.price) && formData.price > 0 ? `${Math.ceil(formData.price * 50).toLocaleString('fr-FR')} MRU` : '—'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-white/80">{t('admin.packages.currency')}</label>
                  <div className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-cyan-300 font-bold">MRU — الأوقية الجديدة فقط</div>
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer mt-2 p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors">
                <input type="checkbox" checked={formData.active} onChange={e => setFormData({...formData, active: e.target.checked})} className="w-5 h-5 accent-secondary bg-background border-white/20" />
                <span className="font-medium text-white">{t('admin.packages.isActive')}</span>
              </label>

              <div className="mt-4 flex justify-end gap-3">
                <button type="button" onClick={closeModal} className="px-6 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white font-medium transition-colors">{t('common.cancel')}</button>
                <button type="submit" disabled={submitting} className="px-6 py-2 rounded-lg bg-secondary hover:bg-secondary/90 text-white font-medium transition-colors flex items-center gap-2">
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
