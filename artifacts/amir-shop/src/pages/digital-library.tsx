import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { AlertCircle, BookOpen, Check, CheckCircle2, Copy, Loader2, PackageCheck, RefreshCw, Search, ShoppingBag } from 'lucide-react';

type LibraryDelivery = {
  id: number;
  order_id: number;
  delivery_payload: string | null;
  customer_message: string | null;
  delivered_at: string | null;
  orders: { id: number; user_id: string; product_name_snapshot: string | null; created_at: string; status: string } | null;
};

export default function DigitalLibrary() {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || i18n.language || 'ar').split('-')[0];
  const isArabic = language === 'ar';
  const copy = language === 'en'
    ? { title: 'My digital library', subtitle: 'All digital codes delivered to your completed orders, in one secure place.', search: 'Search products or order number…', signIn: 'Sign in to view your library', empty: 'Your digital library is empty for now.', loading: 'Loading your digital library…', copy: 'Copy codes', copied: 'Codes copied', failed: 'Could not copy. Select and copy the codes manually.', order: 'Order', delivered: 'Delivered', refresh: 'Refresh', noPayload: 'No digital code was attached to this delivery.' }
    : language === 'fr'
      ? { title: 'Ma bibliothèque numérique', subtitle: 'Tous les codes livrés dans vos commandes, réunis dans un espace sécurisé.', search: 'Rechercher un produit ou une commande…', signIn: 'Connectez-vous pour voir votre bibliothèque', empty: 'Votre bibliothèque numérique est vide.', loading: 'Chargement de votre bibliothèque…', copy: 'Copier les codes', copied: 'Codes copiés', failed: 'Copie impossible. Sélectionnez les codes manuellement.', order: 'Commande', delivered: 'Livré', refresh: 'Actualiser', noPayload: 'Aucun code numérique dans cette livraison.' }
      : { title: 'مكتبتي الرقمية', subtitle: 'جميع الأكواد والمنتجات الرقمية التي تم تسليمها لطلباتك في مكان واحد وآمن.', search: 'ابحث باسم المنتج أو رقم الطلب…', signIn: 'سجّل الدخول لعرض مكتبتك الرقمية', empty: 'مكتبتك الرقمية فارغة حاليًا.', loading: 'جارٍ تحميل مكتبتك الرقمية…', copy: 'نسخ الأكواد', copied: 'تم نسخ الأكواد', failed: 'تعذر النسخ. حدد الأكواد وانسخها يدويًا.', order: 'الطلب', delivered: 'تم التسليم', refresh: 'تحديث', noPayload: 'لا يوجد كود رقمي مرفق بهذا التسليم.' };

  const [deliveries, setDeliveries] = useState<LibraryDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const loadLibrary = async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      setSignedIn(!!user);
      if (!user) {
        setDeliveries([]);
        return;
      }
      const { data, error: queryError } = await supabase
        .from('order_deliveries')
        .select('id,order_id,delivery_payload,customer_message,delivered_at,orders!inner(id,user_id,product_name_snapshot,created_at,status)')
        .eq('status', 'delivered')
        .eq('orders.user_id', user.id)
        .order('delivered_at', { ascending: false });
      if (queryError) throw queryError;
      setDeliveries((data || []) as unknown as LibraryDelivery[]);
    } catch (cause) {
      console.error('Could not load digital library:', cause);
      setError(isArabic ? 'تعذر تحميل المكتبة الرقمية الآن.' : 'Could not load the digital library.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { void loadLibrary(); }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return deliveries;
    return deliveries.filter(item => [
      String(item.order_id),
      item.orders?.product_name_snapshot || '',
      item.customer_message || '',
    ].some(value => value.toLowerCase().includes(term)));
  }, [deliveries, search]);

  const copyCodes = async (item: LibraryDelivery) => {
    if (!item.delivery_payload) return;
    try {
      await navigator.clipboard.writeText(item.delivery_payload);
      setCopiedId(item.id);
      toast.success(copy.copied);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error(copy.failed);
    }
  };

  return (
    <div className="mx-auto min-h-[70vh] max-w-[1180px] px-4 py-10 sm:px-6 lg:py-14" dir={isArabic ? 'rtl' : 'ltr'}>
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><div className="mb-3 inline-flex items-center gap-2 text-xs font-bold tracking-[.18em] text-[#d7b86f]"><BookOpen className="h-4 w-4" /> {language === 'ar' ? 'المكتبة الرقمية' : language === 'fr' ? 'BIBLIOTHÈQUE NUMÉRIQUE' : 'DIGITAL LIBRARY'}</div><h1 className="text-3xl font-black text-[#f3ead8] sm:text-4xl">{copy.title}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-[#a99b7e]">{copy.subtitle}</p></div>
        <button onClick={() => void loadLibrary(true)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.07] px-4 py-3 text-xs font-bold text-[#e0c27b] transition hover:bg-[#c6a15b]/[.14] disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />{copy.refresh}</button>
      </div>

      <label className="mb-6 flex max-w-md items-center gap-3 rounded-xl border border-[#c6a15b]/20 bg-[#11100c] px-4 py-3"><Search className="h-4 w-4 text-[#b99b5d]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={copy.search} aria-label={copy.search} className="min-w-0 flex-1 bg-transparent text-xs text-[#eee3cd] outline-none placeholder:text-[#8f836c]" /></label>

      {loading ? <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#c6a15b]/15 bg-[#11100c] py-16 text-sm text-[#b6a98f]"><Loader2 className="h-5 w-5 animate-spin text-[#d7b86f]" />{copy.loading}</div>
        : error ? <div role="alert" className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/[.06] p-5 text-sm text-red-200"><AlertCircle className="h-5 w-5" />{error}</div>
        : !signedIn ? <div className="rounded-2xl border border-[#c6a15b]/15 bg-[#11100c] py-16 text-center"><ShoppingBag className="mx-auto mb-4 h-9 w-9 text-[#d7b86f]" /><p className="text-sm text-[#c6b99e]">{copy.signIn}</p><Link href="/account" className="mt-5 inline-flex rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-6 py-3 text-xs font-black text-[#17130b]">{language === 'en' ? 'Sign in' : language === 'fr' ? 'Connexion' : 'تسجيل الدخول'}</Link></div>
        : filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-[#c6a15b]/20 bg-[#11100c]/70 py-16 text-center"><PackageCheck className="mx-auto mb-4 h-9 w-9 text-[#8f836c]" /><p className="text-sm text-[#a99b7e]">{copy.empty}</p></div>
        : <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map(item => <article key={item.id} className="overflow-hidden rounded-2xl border border-[#c6a15b]/15 bg-[#11100c] shadow-[0_18px_45px_rgba(0,0,0,.2)]">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#c6a15b]/10 p-5"><div><h2 className="font-extrabold text-[#f0e5ce]">{item.orders?.product_name_snapshot || (language === 'en' ? 'Digital product' : language === 'fr' ? 'Produit numérique' : 'منتج رقمي')}</h2><p className="mt-1 text-[11px] text-[#94876e]">{copy.order} #{item.order_id} · {item.delivered_at ? new Date(item.delivered_at).toLocaleDateString(language === 'ar' ? 'ar-MR' : language === 'fr' ? 'fr-FR' : 'en-US') : ''}</p></div><span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" />{copy.delivered}</span></div>
            <div className="p-5">{item.delivery_payload ? <><pre dir="auto" className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-[#c6a15b]/15 bg-[#080807] p-4 font-mono text-xs leading-6 text-[#f3ead8] select-all">{item.delivery_payload}</pre><div className="mt-4 flex justify-end"><button onClick={() => void copyCodes(item)} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-4 py-2.5 text-xs font-black text-[#17130b]">{copiedId === item.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiedId === item.id ? copy.copied : copy.copy}</button></div></> : <p className="text-xs text-[#94876e]">{copy.noPayload}</p>}</div>
          </article>)}
        </div>}
    </div>
  );
}
