import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import AuthScreen from './components/AuthScreen';
import ReportForm from './components/ReportForm';
import ReportList from './components/ReportList';
import { Construction, LogOut, RefreshCw } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const [registros, setRegistros] = useState([]);
  const [carregandoLista, setCarregandoLista] = useState(false);
  const [registroEmEdicao, setRegistroEmEdicao] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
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
    const confirmar = window.confirm(`Excluir o registro em "${item.logradouro}"?`);
    if (!confirmar) return;

    const { error } = await supabase.from('buracos_vias').delete().eq('id', item.id);
    if (!error) {
      carregarRegistros();
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  if (carregandoSessao) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Carregando AsfaltoZero...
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