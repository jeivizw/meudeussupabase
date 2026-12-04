import { MapPin, Trash2, Pencil, Calendar } from 'lucide-react';

export default function ReportList({ registros, userId, onEdit, onDelete }) {
  if (registros.length === 0) {
    return (
      <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl">
        <p className="text-sm text-slate-400">Nenhuma ocorrência registrada ainda.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {registros.map((item) => {
        const ehDono = item.user_id === userId;
        return (
          <article
            key={item.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden"
          >
            <img
              src={item.foto_url}
              alt={item.logradouro}
              className="w-full h-44 object-cover bg-slate-950"
            />
            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-white leading-snug">
                  {item.logradouro}
                </h3>
                <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {item.profundidade_est}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <span className="flex items-center gap-1 font-mono">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  {Number(item.latitude).toFixed(5)}, {Number(item.longitude).toFixed(5)}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  {new Date(item.criado_em).toLocaleString('pt-BR')}
                </span>
              </div>

              {ehDono && (
                <div className="pt-2 border-t border-slate-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs text-red-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir
                  </button>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}