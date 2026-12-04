import { useEffect, useState } from 'react';
import { supabase, supabaseConfigurado } from './lib/supabase';
import AuthScreen from './components/AuthScreen';
import ReportForm from './components/ReportForm';
import ReportList from './components/ReportList';
import { Construction, LogOut, RefreshCw } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const [erroInicial, setErroInicial] = useState('');
  const [registros, setRegistros] = useState([]);
  const [carregandoLista, setCarregandoLista] = useState(false);
  const [registroEmEdicao, setRegistroEmEdicao] = useState(null);

  useEffect(() => {
    if (!supabaseConfigurado || !supabase) {
      setErroInicial(
        'Chaves VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY não chegaram neste APK.'
      );
      setCarregandoSessao(false);
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session);
      })
      .catch((err) => {
        setErroInicial(err.message || 'Erro ao conectar no Supabase.');
      })
      .finally(() => {
        setCarregandoSessao(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      carregarRegistros();
    }
  }, [session]);

  async function carregarRegistros() {
    if (!supabase) return;
    setCarregandoLista(true);
    const { data, error } = await supabase
      .from('buracos_vias')
      .select('*')
      .order('criado_em', { ascending: false });

    if (!error && data) {
      setRegistros(data);
    }
    setCarregandoLista(false);
  }

  async function handleDelete(item) {
    if (!supabase) return;
    const confirmar = window.confirm(`Excluir o registro em "${item.logradouro}"?`);
    if (!confirmar) return;

    const { error } = await supabase.from('buracos_vias').delete().eq('id', item.id);
    if (!error) {
      carregarRegistros();
    }
  }

  async function handleLogout() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  if (carregandoSessao) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Carregando AsfaltoZero...
      </div>
    );
  }

  if (erroInicial) {
    return (
      <div className="min-h-screen bg-slate-950 text-red-300 flex items-center justify-center p-6 text-center text-sm">
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 max-w-sm">
          <p className="font-bold text-red-200 mb-2">Erro ao iniciar o aplicativo</p>
          <p>{erroInicial}</p>
        </div>
      </div>
    );
  }

  // Proteção de rota: exige login via Supabase Auth
  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-10">
      <header className="sticky top-0 z-10 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 pt-8 pb-3">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Construction className="w-6 h-6 text-amber-400" />
            <div>
              <h1 className="text-sm font-bold text-white leading-none">
                AsfaltoZero Buracos
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5">{session.user.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-6">
        <ReportForm
          user={session.user}
          registroEmEdicao={registroEmEdicao}
          onCancelEdit={() => setRegistroEmEdicao(null)}
          onSaved={() => {
            setRegistroEmEdicao(null);
            carregarRegistros();
          }}
        />

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">
              Registros Georreferenciados ({registros.length})
            </h2>
            <button
              onClick={carregarRegistros}
              className="text-xs text-amber-400 hover:underline flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${carregandoLista ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>

          <ReportList
            registros={registros}
            userId={session.user.id}
            onEdit={(item) => {
              setRegistroEmEdicao(item);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDelete={handleDelete}
          />
        </section>
      </main>
    </div>
  );
}