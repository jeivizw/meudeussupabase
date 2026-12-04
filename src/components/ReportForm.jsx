import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  capturarFoto,
  capturarLocalizacao,
  dataUrlParaBlob,
  notificarGeorreferenciamento,
} from '../services/nativeService';
import { Camera, MapPin, Save, X, Loader2 } from 'lucide-react';

const OPCOES_PROFUNDIDADE = [
  'Superficial (até 5 cm)',
  'Moderada (5 a 15 cm)',
  'Profunda / Cratera (acima de 15 cm)',
  'Afundamento de Bueiro',
  'Dano em Guia / Sarjeta',
];

export default function ReportForm({ user, registroEmEdicao, onCancelEdit, onSaved }) {
  const [logradouro, setLogradouro] = useState('');
  const [profundidadeEst, setProfundidadeEst] = useState(OPCOES_PROFUNDIDADE[1]);
  const [fotoPreview, setFotoPreview] = useState('');
  const [novaFotoCapturada, setNovaFotoCapturada] = useState(false);
  const [coords, setCoords] = useState({ latitude: null, longitude: null });

  const [loadingGps, setLoadingGps] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (registroEmEdicao) {
      setLogradouro(registroEmEdicao.logradouro);
      setProfundidadeEst(registroEmEdicao.profundidade_est);
      setFotoPreview(registroEmEdicao.foto_url);
      setNovaFotoCapturada(false);
      setCoords({
        latitude: registroEmEdicao.latitude,
        longitude: registroEmEdicao.longitude,
      });
    } else {
      limparFormulario();
    }
  }, [registroEmEdicao]);

  function limparFormulario() {
    setLogradouro('');
    setProfundidadeEst(OPCOES_PROFUNDIDADE[1]);
    setFotoPreview('');
    setNovaFotoCapturada(false);
    setCoords({ latitude: null, longitude: null });
    setErro('');
  }

  async function handleCapturarFoto() {
    setErro('');
    try {
      const dataUrl = await capturarFoto();
      setFotoPreview(dataUrl);
      setNovaFotoCapturada(true);
    } catch (err) {
      setErro(err.message || 'Falha ao acionar a câmera.');
    }
  }

  async function handleCapturarGps() {
    setErro('');
    setLoadingGps(true);
    try {
      const pos = await capturarLocalizacao();
      setCoords(pos);
    } catch (err) {
      setErro(err.message || 'Falha ao obter coordenadas GPS.');
    } finally {
      setLoadingGps(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');

    if (!logradouro.trim()) {
      return setErro('Informe o logradouro (rua/avenida e referência).');
    }
    if (!fotoPreview) {
      return setErro('Capture a fotografia do dano viário antes de salvar.');
    }
    if (coords.latitude === null || coords.longitude === null) {
      return setErro('Capture as coordenadas GPS antes de salvar.');
    }

    setSalvando(true);
    try {
      let fotoUrlFinal = fotoPreview;

      // Faz upload ao bucket pavimentacao-fotos se uma nova foto foi capturada
      if (novaFotoCapturada) {
        const blob = await dataUrlParaBlob(fotoPreview);
        const fileName = `${user.id}/${Date.now()}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from('pavimentacao-fotos')
          .upload(fileName, blob, { contentType: 'image/jpeg', upsert: false });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('pavimentacao-fotos')
          .getPublicUrl(fileName);

        fotoUrlFinal = publicUrlData.publicUrl;
      }

      if (registroEmEdicao) {
        const { error: updateError } = await supabase
          .from('buracos_vias')
          .update({
            logradouro: logradouro.trim(),
            profundidade_est: profundidadeEst,
            foto_url: fotoUrlFinal,
            latitude: coords.latitude,
            longitude: coords.longitude,
          })
          .eq('id', registroEmEdicao.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from('buracos_vias').insert({
          user_id: user.id,
          logradouro: logradouro.trim(),
          profundidade_est: profundidadeEst,
          foto_url: fotoUrlFinal,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });

        if (insertError) throw insertError;

        // Dispara a notificação nativa obrigatória do card #17
        await notificarGeorreferenciamento(
          logradouro.trim(),
          coords.latitude,
          coords.longitude
        );
      }

      limparFormulario();
      onSaved();
    } catch (err) {
      setErro(err.message || 'Erro ao salvar registro no Supabase.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">
          {registroEmEdicao ? 'Editar Ocorrência Viária' : 'Nova Ocorrência Viária'}
        </h2>
        {registroEmEdicao && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
          >
            <X className="w-4 h-4" /> Cancelar
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300 mb-1">
          Logradouro e Ponto de Referência
        </label>
        <input
          type="text"
          required
          value={logradouro}
          onChange={(e) => setLogradouro(e.target.value)}
          placeholder="Ex: Av. General Carneiro, altura nº 1240"
          className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300 mb-1">
          Tipo / Profundidade Estimada
        </label>
        <select
          value={profundidadeEst}
          onChange={(e) => setProfundidadeEst(e.target.value)}
          className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400"
        >
          {OPCOES_PROFUNDIDADE.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleCapturarFoto}
          className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white flex items-center justify-center gap-2 transition"
        >
          <Camera className="w-4 h-4 text-amber-400" />
          {fotoPreview ? 'Trocar Foto' : 'Capturar Foto'}
        </button>

        <button
          type="button"
          onClick={handleCapturarGps}
          disabled={loadingGps}
          className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          {loadingGps ? (
            <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
          ) : (
            <MapPin className="w-4 h-4 text-emerald-400" />
          )}
          {loadingGps ? 'Obtendo GPS...' : 'Capturar GPS'}
        </button>
      </div>

      {coords.latitude !== null && coords.longitude !== null && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between">
          <span>GPS Georreferenciado:</span>
          <span className="font-mono font-semibold">
            {coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}
          </span>
        </div>
      )}

      {fotoPreview && (
        <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
          <img
            src={fotoPreview}
            alt="Pré-visualização do buraco"
            className="w-full h-48 object-cover"
          />
        </div>
      )}

      {erro && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
          {erro}
        </div>
      )}

      <button
        type="submit"
        disabled={salvando}
        className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
      >
        {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {salvando
          ? 'Enviando ao Supabase...'
          : registroEmEdicao
          ? 'Atualizar Registro'
          : 'Registrar Ocorrência Viária'}
      </button>
    </form>
  );
}