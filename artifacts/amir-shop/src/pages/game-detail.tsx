import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Database } from '@/lib/database.types';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ChevronRight, Zap } from 'lucide-react';

type Game = Database['public']['Tables']['games']['Row'];
type Package = Database['public']['Tables']['packages']['Row'];

export default function GameDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const [game, setGame] = useState<Game | null>(null);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let alive = true;
    async function loadData() {
      setLoading(true);
      setLoadError('');
      setGame(null);
      setPackages([]);
      try {
        const gameId = Number(id);
        if (!Number.isSafeInteger(gameId) || gameId <= 0) throw new Error('رابط اللعبة غير صالح.');
        const { data: gameData, error: gameError } = await supabase
          .from('games').select('*').eq('id', gameId).eq('active', true).maybeSingle();
        if (gameError) throw gameError;
        if (!gameData) throw new Error('اللعبة غير موجودة أو غير متاحة حاليًا.');
        const { data: packageData, error: packageError } = await supabase
          .from('packages').select('*').eq('game_id', gameData.id).eq('active', true)
          .eq('currency', 'MRU').gt('price', 0).order('price', { ascending: true });
        if (packageError) throw packageError;
        if (alive) {
          setGame(gameData);
          setPackages(packageData || []);
        }
      } catch (error) {
        console.error('Could not load game catalog:', error);
        if (alive) setLoadError(error instanceof Error ? error.message : 'تعذر تحميل اللعبة الآن.');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void loadData();
    return () => { alive = false; };
  }, [id]);

  if (loading) return (
    <div className="flex-1 w-full flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  if (!game) return (
    <div dir="rtl" className="flex-1 mx-auto flex w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <AlertCircle className="mb-4 h-10 w-10 text-amber-300" />
      <h2 className="text-xl font-bold text-white">تعذر فتح صفحة اللعبة</h2>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">{loadError || 'هذه اللعبة غير متاحة حاليًا.'}</p>
      <Link href="/" className="mt-6 rounded-xl bg-primary px-5 py-3 font-bold text-white">العودة إلى المتجر</Link>
    </div>
  );

  return (
    <div dir="rtl" className="flex-1 w-full flex flex-col max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
        <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> {t('common.backToGames')}
        </Link>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-1">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            className="rounded-2xl border border-white/10 bg-card overflow-hidden shadow-2xl sticky top-24">
            <div className="aspect-[4/3] w-full relative">
              {game.image ? (
                <img src={game.image.startsWith('http') ? game.image : `${import.meta.env.BASE_URL}${game.image.startsWith('/') ? game.image.slice(1) : game.image}`}
                  alt={game.name} loading="lazy" decoding="async" className="w-full h-full object-cover"
                  onError={e => { e.currentTarget.src = `${import.meta.env.BASE_URL}catalog/game-memberships.svg`; }} />
              ) : <div className="w-full h-full bg-muted" />}
              <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-90" />
              <h1 className="absolute bottom-4 left-6 right-6 text-3xl font-bold text-white text-glow drop-shadow-xl z-10">{game.name}</h1>
            </div>
          </motion.div>
        </div>
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10 text-primary"><Zap className="w-5 h-5" /></div>
            <h2 className="text-2xl font-bold text-white">{t('game.selectPackage')}</h2>
          </div>
          {loadError ? (
            <div role="alert" className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-6 text-amber-100">{loadError}</div>
          ) : packages.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-white/20 bg-white/5">
              <p className="text-muted-foreground">لا توجد باقات مفعّلة بسعر معتمد بالأوقية الجديدة حاليًا. نضيف الباقات بعد التحقق من التوفر والسعر.</p>
              <Link href="/" className="mt-5 inline-flex rounded-xl border border-white/10 px-4 py-2 text-sm text-white">العودة للمتجر</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {packages.map((pkg, i) => (
                <motion.div key={pkg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link href={`/order/${game.id}/${pkg.id}`}
                    className="group flex flex-col justify-between p-6 rounded-xl border border-white/10 bg-card/50 hover:bg-card hover:border-primary/50 transition-all cursor-pointer relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-primary/20 transition-colors" />
                    <div className="relative z-10">
                      <div className="font-bold text-xl text-white mb-1 group-hover:text-primary transition-colors">{pkg.amount} {pkg.name}</div>
                      {pkg.description && <div className="text-sm text-muted-foreground mt-1">{pkg.description}</div>}
                      <div className="text-2xl font-black text-secondary flex items-end gap-1 mt-4">
                        {typeof pkg.price === 'number' && pkg.price > 0 ? <>{pkg.price.toLocaleString('fr-FR')} <span className="text-sm font-medium text-muted-foreground mb-1">MRU</span></> : <span className="text-base font-medium text-muted-foreground">السعر غير محدد بالأوقية الجديدة</span>}
                      </div>
                    </div>
                    <div className="mt-6 flex items-center justify-between text-sm font-medium text-white/70 group-hover:text-white transition-colors">
                      <span>{t('game.buyNow')}</span><ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
