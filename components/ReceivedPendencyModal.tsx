import React from 'react';
import { UserTask } from '../types';
import { markTaskAsRead } from '../services/api';

interface Props {
  task: UserTask | null;
  onClose: () => void;
  onSnooze: (taskId: string) => void;
}

const ReceivedPendencyModal: React.FC<Props> = ({ task, onClose, onSnooze }) => {
  if (!task) return null;

  const handleComplete = async () => {
    try {
      await markTaskAsRead(task.id);
      onClose();
    } catch (err) {
      console.error("Erro ao marcar como lida:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-1 border-4 border-rose-500/30 shadow-[0_0_50px_rgba(244,63,94,0.3)] w-full max-w-md overflow-hidden animate-bounce-subtle">
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8">
            <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-rose-500 text-white flex items-center justify-center text-2xl shadow-lg animate-pulse">
                    <i className="fas fa-exclamation-triangle"></i>
                </div>
                <div>
                    <h2 className="text-xl font-display font-black text-slate-900 dark:text-white leading-tight">Nova Pendência!</h2>
                    <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Ação Necessária Imediata</p>
                </div>
            </div>

            <div className="space-y-6">
                <div className="p-5 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Enviado por: <span className="text-indigo-600 dark:text-indigo-400">{task.sender_name}</span></p>
                    {task.patient_name && (
                        <div className="mb-3 p-3 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl border border-indigo-100 dark:border-indigo-800">
                             <p className="text-[8px] font-black text-indigo-500 uppercase mb-1">Paciente Associado</p>
                             <p className="text-sm font-bold text-slate-800 dark:text-white">{task.patient_name}</p>
                        </div>
                    )}
                    <p className="text-base font-bold text-slate-700 dark:text-slate-200 leading-relaxed italic">
                        "{task.message}"
                    </p>
                </div>

                <div className="flex flex-col gap-3">
                    <button 
                        onClick={handleComplete}
                        className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3"
                    >
                        <i className="fas fa-check-double"></i> Marcar como Concluída
                    </button>
                    <button 
                        onClick={() => onSnooze(task.id)}
                        className="w-full py-3 text-slate-400 dark:text-slate-500 font-bold text-[10px] uppercase tracking-widest hover:text-slate-600 transition-colors flex items-center justify-center gap-2"
                    >
                        <i className="fas fa-clock"></i> Lembrar em 1 hora
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ReceivedPendencyModal;