import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Calendar, Clock, User, Plus, Trash2, Sparkles, MessageCircle, X, Tag } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';

interface Agendamento {
  id: number;
  aluno_nome: string;
  data_aula: string;
  horario: string;
  tema?: string;
}

export default function Agenda() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [novoAgendamento, setNovoAgendamento] = useState({
    aluno_nome: '',
    data_aula: '',
    horario: '',
    tema: ''
  });

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [selectedAgendamento, setSelectedAgendamento] = useState<Agendamento | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState('');
  const [aiMode, setAiMode] = useState<'resumo' | 'whatsapp'>('resumo');

  useEffect(() => {
    fetchAgendamentos();
  }, []);

  const fetchAgendamentos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('agendamentos')
        .select('*')
        .gte('data_aula', today)
        .order('data_aula', { ascending: true })
        .order('horario', { ascending: true });

      if (error) throw error;
      setAgendamentos(data || []);
    } catch (err: any) {
      console.error('Erro ao buscar agendamentos:', err);
      setError(err.message || 'Erro ao carregar agendamentos');
    } finally {
      setLoading(false);
    }
  };

  const createAgendamento = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      setError(null);
      
      // Como a coluna 'tema' não existe no banco de dados, 
      // não podemos enviá-la no insert. O tema será usado apenas localmente
      // ou precisará ser adicionado ao banco de dados posteriormente.
      const { data, error } = await supabase
        .from('agendamentos')
        .insert([{
          aluno_nome: novoAgendamento.aluno_nome,
          data_aula: novoAgendamento.data_aula,
          horario: novoAgendamento.horario
        }])
        .select();

      if (error) throw error;
      
      setNovoAgendamento({ aluno_nome: '', data_aula: '', horario: '', tema: '' });
      fetchAgendamentos();
    } catch (err: any) {
      console.error('Erro ao criar agendamento:', err);
      setError(err.message || 'Erro ao criar agendamento');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteAgendamento = async (id: number) => {
    try {
      const { error } = await supabase
        .from('agendamentos')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchAgendamentos();
    } catch (err: any) {
      console.error('Erro ao deletar agendamento:', err);
      setError(err.message || 'Erro ao deletar agendamento');
    }
  };

  // Helper to format date safely
  const formatDate = (dateString: string) => {
    try {
      // Create date from string, adding time to avoid timezone shift issues
      const date = new Date(`${dateString}T12:00:00`);
      return date.toLocaleDateString('pt-BR');
    } catch (e) {
      return dateString;
    }
  };

  const openAiAssistant = (agendamento: Agendamento, mode: 'resumo' | 'whatsapp') => {
    setSelectedAgendamento(agendamento);
    setAiMode(mode);
    setAiResult('');
    setAiModalOpen(true);
  };

  const generateAiContent = async () => {
    if (!selectedAgendamento) return;
    
    setAiLoading(true);
    setAiResult('');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      let prompt = '';
      const temaAula = selectedAgendamento.tema || 'Pilates';
      
      if (aiMode === 'resumo') {
        prompt = `Você é um assistente pedagógico. O aluno ${selectedAgendamento.aluno_nome} teve aula de ${temaAula} na data ${formatDate(selectedAgendamento.data_aula)}. Escreva um resumo motivador de 3 frases sobre o que foi aprendido e qual o próximo passo.`;
      } else {
        prompt = `Com base no tema '${temaAula}', gere uma explicação 'ELI5' (Explique como se eu tivesse 5 anos) para ser enviada via WhatsApp para o aluno ${selectedAgendamento.aluno_nome}, com emojis e um tom encorajador. Seja breve e direto.`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setAiResult(response.text || 'Não foi possível gerar o conteúdo.');
    } catch (error) {
      console.error('AI Error:', error);
      setAiResult('Erro ao conectar com a IA. Verifique sua chave de API.');
    } finally {
      setAiLoading(false);
    }
  };

  const sendWhatsApp = () => {
    const text = encodeURIComponent(aiResult);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div className="p-8 overflow-y-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800 mb-1">Agenda de Aulas</h2>
        <p className="text-slate-500 text-sm">Gerencie os horários e agendamentos dos alunos.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Formulário */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Plus size={18} className="text-emerald-600" />
              Novo Agendamento
            </h3>
            
            <form onSubmit={createAgendamento} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Aluno</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="Ex: Maria Silva"
                    value={novoAgendamento.aluno_nome}
                    onChange={(e) => setNovoAgendamento({...novoAgendamento, aluno_nome: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data da Aula</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="date"
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    value={novoAgendamento.data_aula}
                    onChange={(e) => setNovoAgendamento({...novoAgendamento, data_aula: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Horário</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="time"
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    value={novoAgendamento.horario}
                    onChange={(e) => setNovoAgendamento({...novoAgendamento, horario: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tema da Aula (Opcional)</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="Ex: Pilates Solo, Respiração"
                    value={novoAgendamento.tema}
                    onChange={(e) => setNovoAgendamento({...novoAgendamento, tema: e.target.value})}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Agendando...' : 'Agendar Aula'}
              </button>
            </form>
          </div>
        </div>

        {/* Lista de Agendamentos */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">Próximas Aulas</h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-500 text-xs uppercase tracking-wider">
                    <th className="px-6 py-4 font-semibold">Data</th>
                    <th className="px-6 py-4 font-semibold">Horário</th>
                    <th className="px-6 py-4 font-semibold">Aluno</th>
                    <th className="px-6 py-4 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                        Carregando agendamentos...
                      </td>
                    </tr>
                  ) : agendamentos.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                        Nenhum agendamento encontrado.
                      </td>
                    </tr>
                  ) : (
                    agendamentos.map((agendamento) => (
                      <tr key={agendamento.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-700">
                            <Calendar size={14} className="text-slate-400" />
                            {formatDate(agendamento.data_aula)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-700">
                            <Clock size={14} className="text-slate-400" />
                            {agendamento.horario}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                              {agendamento.aluno_nome.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-slate-800">{agendamento.aluno_nome}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button 
                              onClick={() => openAiAssistant(agendamento, 'resumo')}
                              className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Gerar Resumo da Aula"
                            >
                              <Sparkles size={16} />
                            </button>
                            <button 
                              onClick={() => openAiAssistant(agendamento, 'whatsapp')}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Gerar Lembrete WhatsApp"
                            >
                              <MessageCircle size={16} />
                            </button>
                            <button 
                              onClick={() => deleteAgendamento(agendamento.id)}
                              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="Cancelar agendamento"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Assistente IA */}
      <AnimatePresence>
        {aiModalOpen && selectedAgendamento && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAiModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    aiMode === 'resumo' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {aiMode === 'resumo' ? <Sparkles size={20} /> : <MessageCircle size={20} />}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">
                      {aiMode === 'resumo' ? 'Resumo da Aula' : 'Lembrete WhatsApp'}
                    </h3>
                    <p className="text-xs text-slate-500">Aluno: {selectedAgendamento.aluno_nome}</p>
                  </div>
                </div>
                <button onClick={() => setAiModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                {!aiResult && !aiLoading && (
                  <div className="text-center py-8">
                    <p className="text-slate-600 mb-4">
                      {aiMode === 'resumo' 
                        ? 'Clique abaixo para gerar um resumo pedagógico desta aula usando IA.'
                        : 'Clique abaixo para gerar uma explicação simples (ELI5) para enviar ao aluno.'}
                    </p>
                    <button
                      onClick={generateAiContent}
                      className={`px-6 py-2 rounded-lg text-white font-medium shadow-sm transition-colors ${
                        aiMode === 'resumo' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      Gerar com IA
                    </button>
                  </div>
                )}

                {aiLoading && (
                  <div className="flex flex-col items-center justify-center py-12 gap-4">
                    <div className="w-8 h-8 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin"></div>
                    <p className="text-sm text-slate-500 font-medium animate-pulse">A IA está pensando...</p>
                  </div>
                )}

                {aiResult && !aiLoading && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-sm whitespace-pre-wrap leading-relaxed">
                      {aiResult}
                    </div>
                    
                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={generateAiContent}
                        className="flex-1 py-2 px-4 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
                      >
                        Gerar Novamente
                      </button>
                      
                      {aiMode === 'whatsapp' && (
                        <button
                          onClick={sendWhatsApp}
                          className="flex-1 py-2 px-4 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
                        >
                          <MessageCircle size={16} />
                          Enviar WhatsApp
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
