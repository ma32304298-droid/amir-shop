import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin-layout';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import {
  CheckCircle2, Clock3, KeyRound, Loader2, PackageCheck, Plus,
  RefreshCw, ShieldCheck, UploadCloud, XCircle,
} from 'lucide-react';

type Product = { id: number; name: string; category: string; active: boolean | null; fulfillment_method: string };
type InventoryRow = { id: number; catalog_product_id: number; status: string; created_at: string; order_id: number | null; sold_at: string | null };
type DigitalOrder = { id: number; status: string; quantity: number; product_name_snapshot: string | null; catalog_product_id: number | null; created_at: string };

async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export default function AdminInventory() {
  const { i18n } = useTranslation();
  useAdminAuth();
  const language = (i18n.resolvedLanguage || i18n.language || 'ar').split('-')[0];
  const copy = language === 'en'
    ? {
        title: 'Digital code inventory', subtitle: 'Private stock, duplicate protection, and atomic order fulfillment.',
        import: 'Import codes', select: 'Select digital product', paste: 'Paste one code per line', add: 'Import securely',
        note: 'Codes are only visible to administrators. Customers receive them through their protected order delivery after payment.',
        total: 'Total codes', available: 'Available', sold: 'Sold', void: 'Voided',
        stock: 'Stock overview', orders: 'Paid orders awaiting digital fulfillment', noOrders: 'No paid digital-code orders are waiting.',
        fulfill: 'Fulfill order', noStock: 'Not enough available codes for this order.',
        refresh: 'Refresh', product: 'Product', status: 'Status', order: 'Order', created: 'Added',
        availableLabel: 'Available', soldLabel: 'Sold', voidLabel: 'Voided', loading: 'Loading inventory…',
        selectError: 'Select a product first.', codesError: 'Paste at least one code.', duplicateError: 'The pasted list contains duplicate codes.',
        limitError: 'Import is limited to 500 codes per batch.', importSuccess: 'Codes imported securely.', fulfillSuccess: 'Digital order fulfilled. The customer can now view the codes.',
        failed: 'Operation failed. Please check your permissions and try again.', active: 'Active product', inactive: 'Inactive product',
      }
    : language === 'fr'
      ? {
          title: 'Stock de codes numériques', subtitle: 'Stock privé, détection des doublons et livraison atomique.',
          import: 'Importer des codes', select: 'Choisir un produit numérique', paste: 'Un code par ligne', add: 'Importer en sécurité',
          note: 'Les codes sont visibles uniquement par les administrateurs. Le client les reçoit dans sa commande après paiement.',
          total: 'Total des codes', available: 'Disponibles', sold: 'Vendus', void: 'Désactivés',
          stock: 'État du stock', orders: 'Commandes payées en attente de livraison numérique', noOrders: 'Aucune commande numérique payée en attente.',
          fulfill: 'Livrer la commande', noStock: 'Stock insuffisant pour cette commande.',
          refresh: 'Actualiser', product: 'Produit', status: 'État', order: 'Commande', created: 'Ajouté',
          availableLabel: 'Disponible', soldLabel: 'Vendu', voidLabel: 'Désactivé', loading: 'Chargement du stock…',
          selectError: 'Choisissez d’abord un produit.', codesError: 'Collez au moins un code.', duplicateError: 'La liste contient des codes en double.',
          limitError: 'Maximum 500 codes par import.', importSuccess: 'Codes importés en sécurité.', fulfillSuccess: 'Commande livrée. Le client peut consulter ses codes.',
          failed: 'Échec de l’opération. Vérifiez vos droits puis réessayez.', active: 'Produit actif', inactive: 'Produit inactif',
        }
      : {
          title: 'مخزون الأكواد الرقمية', subtitle: 'مخزون خاص، منع التكرار، وتسليم ذري وآمن للطلبات.',
          import: 'إضافة أكواد', select: 'اختر المنتج الرقمي', paste: 'ضع كل كود في سطر مستقل', add: 'استيراد آمن',
          note: 'الأكواد لا يراها إلا المشرفون. يستلمها العميل داخل طلبه المحمي بعد تأكيد الدفع والتسليم.',
          total: 'إجمالي الأكواد', available: 'متاح', sold: 'مباع', void: 'ملغي',
          stock: 'حالة المخزون', orders: 'طلبات مدفوعة تنتظر تسليم الأكواد', noOrders: 'لا توجد طلبات أكواد مدفوعة تنتظر التنفيذ.',
          fulfill: 'تسليم الطلب', noStock: 'المخزون المتاح لا يكفي لهذه الطلبية.',
          refresh: 'تحديث', product: 'المنتج', status: 'الحالة', order: 'الطلب', created: 'تاريخ الإضافة',
          availableLabel: 'متاح', soldLabel: 'مباع', voidLabel: 'ملغي', loading: 'جارٍ تحميل المخزون…',
          selectError: 'اختر المنتج أولًا.', codesError: 'أدخل كودًا واحدًا على الأقل.', duplicateError: 'القائمة تحتوي على أكواد مكررة.',
          limitError: 'الحد الأقصى 500 كود في الدفعة الواحدة.', importSuccess: 'تم استيراد الأكواد بأمان.', fulfillSuccess: 'تم تسليم الطلب، ويمكن للعميل رؤية الأكواد الآن.',
          failed: 'فشلت العملية. تحقق من الصلاحيات وحاول مجددًا.', active: 'منتج نشط', inactive: 'منتج غير نشط',
        };

  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [orders, setOrders] = useState<DigitalOrder[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [codesText, setCodesText] = useState('');
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [fulfillingId, setFulfillingId] = useState<number | null>(null);
  const [stockCounts, setStockCounts] = useState({ total: 0, available: 0, sold: 0, void: 0 });

  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    try {
      const [productResult, inventoryResult, orderResult, totalCount, availableCount, soldCount, voidCount] = await Promise.all([
        supabase.from('catalog_products').select('id,name,category,active,fulfillment_method').order('name'),
        supabase.from('digital_inventory_keys').select('id,catalog_product_id,status,created_at,order_id,sold_at').order('created_at', { ascending: false }).limit(500),
        supabase.from('orders').select('id,status,quantity,product_name_snapshot,catalog_product_id,created_at').eq('fulfillment_method_snapshot', 'digital_code').in('status', ['paid', 'processing']).order('created_at', { ascending: true }).limit(100),
        supabase.from('digital_inventory_keys').select('id', { count: 'exact', head: true }),
        supabase.from('digital_inventory_keys').select('id', { count: 'exact', head: true }).eq('status', 'available'),
        supabase.from('digital_inventory_keys').select('id', { count: 'exact', head: true }).eq('status', 'sold'),
        supabase.from('digital_inventory_keys').select('id', { count: 'exact', head: true }).eq('status', 'void'),
      ]);
      if (productResult.error) throw productResult.error;
      if (inventoryResult.error) throw inventoryResult.error;
      if (orderResult.error) throw orderResult.error;
      if (totalCount.error) throw totalCount.error;
      if (availableCount.error) throw availableCount.error;
      if (soldCount.error) throw soldCount.error;
      if (voidCount.error) throw voidCount.error;
      setProducts(productResult.data || []);
      setInventory(inventoryResult.data || []);
      setOrders(orderResult.data || []);
      setStockCounts({ total: totalCount.count || 0, available: availableCount.count || 0, sold: soldCount.count || 0, void: voidCount.count || 0 });
    } catch (error) {
      console.error('Digital inventory load failed:', error);
      toast.error(copy.failed);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [copy.failed]);

  useEffect(() => { void loadData(); }, [loadData]);

  const productNames = useMemo(() => new Map(products.map(product => [product.id, product.name])), [products]);
  const counts = stockCounts;

  const importCodes = async () => {
    const productId = Number(selectedProduct);
    const codes = codesText.split(/\r?\n/).map(code => code.trim()).filter(Boolean);
    if (!productId) { toast.error(copy.selectError); return; }
    if (!codes.length) { toast.error(copy.codesError); return; }
    if (codes.length > 500) { toast.error(copy.limitError); return; }
    if (new Set(codes).size !== codes.length) { toast.error(copy.duplicateError); return; }

    setImporting(true);
    try {
      const rows = await Promise.all(codes.map(async key_value => ({
        catalog_product_id: productId,
        key_value,
        key_fingerprint: await sha256(key_value),
        status: 'available',
      })));
      const { error } = await supabase.from('digital_inventory_keys').insert(rows);
      if (error) {
        if (error.code === '23505') throw new Error(copy.duplicateError);
        throw error;
      }
      setCodesText('');
      toast.success(copy.importSuccess);
      await loadData(true);
    } catch (error) {
      console.error('Digital inventory import failed:', error);
      toast.error(copy.failed);
    } finally {
      setImporting(false);
    }
  };

  const fulfillOrder = async (orderId: number, quantity: number) => {
    const confirmed = window.confirm(language === 'ar'
      ? `سيتم تخصيص ${quantity} كودًا لهذا الطلب وتسليمه للعميل فورًا. هل تريد المتابعة؟`
      : language === 'fr'
        ? `Cela attribuera ${quantity} code(s) à cette commande et les livrera immédiatement. Continuer ?`
        : `This will allocate ${quantity} code(s) and deliver them immediately. Continue?`);
    if (!confirmed) return;
    setFulfillingId(orderId);
    try {
      const { data, error } = await supabase.rpc('admin_fulfill_digital_code_order', { p_order_id: orderId });
      if (error) {
        if (/insufficient digital inventory/i.test(error.message)) throw new Error(copy.noStock);
        throw error;
      }
      const result = data as { status?: string; key_count?: number };
      toast.success(result.status === 'already_delivered' ? copy.fulfillSuccess : `${copy.fulfillSuccess} (${result.key_count || 0})`);
      await loadData(true);
    } catch (error) {
      console.error('Digital code fulfillment failed:', error);
      toast.error(error instanceof Error ? error.message : copy.failed);
    } finally {
      setFulfillingId(null);
    }
  };

  const statusLabel = (status: string) => status === 'sold' ? copy.soldLabel : status === 'void' ? copy.voidLabel : copy.availableLabel;
  const statusClass = (status: string) => status === 'sold'
    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
    : status === 'void'
      ? 'border-red-500/20 bg-red-500/10 text-red-300'
      : 'border-[#c6a15b]/25 bg-[#c6a15b]/10 text-[#e0c27b]';

  return (
    <AdminLayout>
      <div className="space-y-8" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[#d7b86f]"><KeyRound className="h-5 w-5" /><span className="text-xs font-bold tracking-[.18em] uppercase">{language === 'ar' ? 'تنفيذ المنتجات الرقمية' : language === 'fr' ? 'Livraison numérique' : 'Digital fulfillment'}</span></div>
            <h1 className="text-3xl font-black text-foreground">{copy.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">{copy.subtitle}</p>
          </div>
          <button onClick={() => void loadData(true)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.07] px-4 py-3 text-sm font-bold text-[#e0c27b] transition hover:bg-[#c6a15b]/[.13] disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />{copy.refresh}</button>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-[#c6a15b]/20 bg-[#c6a15b]/[.06] p-4 text-sm leading-7 text-[#c9b88e]">
          <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[#d7b86f]" /><p>{copy.note}</p>
        </div>

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: copy.total, value: counts.total, icon: KeyRound },
            { label: copy.available, value: counts.available, icon: CheckCircle2 },
            { label: copy.sold, value: counts.sold, icon: PackageCheck },
            { label: copy.void, value: counts.void, icon: XCircle },
          ].map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl border border-[#c6a15b]/15 bg-card p-5"><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><Icon className="h-4 w-4 text-[#d7b86f]" /></div><div className="mt-3 text-3xl font-black tabular-nums text-foreground">{value}</div></div>)}
        </section>

        <section className="grid gap-6 xl:grid-cols-[.95fr_1.05fr]">
          <div className="rounded-2xl border border-[#c6a15b]/15 bg-card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2"><UploadCloud className="h-5 w-5 text-[#d7b86f]" /><h2 className="text-lg font-extrabold text-foreground">{copy.import}</h2></div>
            <label className="mb-2 block text-xs font-bold text-muted-foreground" htmlFor="inventory-product">{copy.select}</label>
            <select id="inventory-product" value={selectedProduct} onChange={event => setSelectedProduct(event.target.value)} className="mb-4 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-[#c6a15b]/60">
              <option value="">{copy.select}</option>
              {products.filter(product => product.fulfillment_method === 'digital_code').map(product => <option key={product.id} value={product.id}>{product.name} · {product.active ? copy.active : copy.inactive}</option>)}
            </select>
            <label className="mb-2 block text-xs font-bold text-muted-foreground" htmlFor="inventory-codes">{copy.paste}</label>
            <textarea id="inventory-codes" value={codesText} onChange={event => setCodesText(event.target.value)} rows={8} spellCheck={false} autoComplete="off" className="w-full resize-y rounded-xl border border-border bg-background p-4 font-mono text-xs leading-6 text-foreground outline-none placeholder:text-muted-foreground focus:border-[#c6a15b]/60" placeholder="CODE-XXXX-XXXX&#10;CODE-YYYY-YYYY" />
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-[11px] text-muted-foreground">{codesText.split(/\r?\n/).filter(line => line.trim()).length} / 500</span>
              <button onClick={() => void importCodes()} disabled={importing || !selectedProduct || !codesText.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-5 py-3 text-sm font-black text-[#17130b] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">{importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{copy.add}</button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#c6a15b]/15 bg-card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2"><Clock3 className="h-5 w-5 text-[#d7b86f]" /><h2 className="text-lg font-extrabold text-foreground">{copy.orders}</h2></div>
            {loading ? <div className="flex items-center justify-center py-14 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> <span className="ms-2 text-sm">{copy.loading}</span></div> :
              orders.length === 0 ? <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">{copy.noOrders}</div> :
              <div className="space-y-3">
                {orders.map(order => <div key={order.id} className="flex flex-col gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0"><div className="font-bold text-foreground">#{order.id} · {order.product_name_snapshot || products.find(p => p.id === order.catalog_product_id)?.name || copy.product}</div><p className="mt-1 text-xs text-muted-foreground">{copy.product}: {order.quantity} · {order.status}</p></div>
                  <button onClick={() => void fulfillOrder(order.id, order.quantity)} disabled={fulfillingId === order.id} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-4 py-2.5 text-xs font-black text-[#17130b] disabled:opacity-50">{fulfillingId === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}{copy.fulfill}</button>
                </div>)}
              </div>}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#c6a15b]/15 bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-extrabold text-foreground">{copy.stock}</h2><p className="mt-1 text-xs text-muted-foreground">{inventory.length} · {copy.total}</p></div><KeyRound className="h-5 w-5 text-[#d7b86f]" /></div>
          {loading ? <div className="py-12 text-center text-sm text-muted-foreground">{copy.loading}</div> : inventory.length === 0 ? <div className="py-12 text-center text-sm text-muted-foreground">{copy.noOrders}</div> :
            <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-start text-sm"><thead className="bg-background/70 text-xs text-muted-foreground"><tr><th className="px-5 py-3">{copy.product}</th><th className="px-5 py-3">{copy.status}</th><th className="px-5 py-3">{copy.order}</th><th className="px-5 py-3">{copy.created}</th></tr></thead><tbody>{inventory.map(row => <tr key={row.id} className="border-t border-border"><td className="px-5 py-3 font-semibold text-foreground">{productNames.get(row.catalog_product_id) || `#${row.catalog_product_id}`}</td><td className="px-5 py-3"><span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusClass(row.status)}`}>{statusLabel(row.status)}</span></td><td className="px-5 py-3 text-muted-foreground">{row.order_id ? `#${row.order_id}` : '—'}</td><td className="px-5 py-3 text-xs text-muted-foreground">{new Date(row.created_at).toLocaleDateString(language === 'ar' ? 'ar-MR' : language === 'fr' ? 'fr-FR' : 'en-US')}</td></tr>)}</tbody></table></div>}
        </section>
      </div>
    </AdminLayout>
  );
}
