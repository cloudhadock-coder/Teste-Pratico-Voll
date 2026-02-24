import React, { useState, useEffect } from 'react';
import { Plus, ArrowUpCircle, ArrowDownCircle, DollarSign, Trash2, Calendar, Tag } from 'lucide-react';

interface Transacao {
  id: string;
  descricao: string;
  valor: number;
  data: string;
  tipo: 'receber' | 'pagar';
}

export default function Financeiro() {
  const [transacoes, setTransacoes] = useState<Transacao[]>(() => {
    const saved = localStorage.getItem('financeiro_transacoes');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const [novaTransacao, setNovaTransacao] = useState({
    descricao: '',
    valor: '',
    data: new Date().toISOString().split('T')[0],
    tipo: 'receber' as 'receber' | 'pagar'
  });

  useEffect(() => {
    localStorage.setItem('financeiro_transacoes', JSON.stringify(transacoes));
  }, [transacoes]);

  const handleAddTransacao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaTransacao.descricao || !novaTransacao.valor || !novaTransacao.data) return;

    const transacao: Transacao = {
      id: crypto.randomUUID(),
      descricao: novaTransacao.descricao,
      valor: parseFloat(novaTransacao.valor),
      data: novaTransacao.data,
      tipo: novaTransacao.tipo
    };

    setTransacoes(prev => {
      const novas = [transacao, ...prev];
      return novas.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
    });
    
    setNovaTransacao({
      descricao: '',
      valor: '',
      data: new Date().toISOString().split('T')[0],
      tipo: 'receber'
    });
  };

  const handleDelete = (id: string) => {
    setTransacoes(prev => prev.filter(t => t.id !== id));
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(`${dateString}T12:00:00`);
      return date.toLocaleDateString('pt-BR');
    } catch (e) {
      return dateString;
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const totalReceber = transacoes.filter(t => t.tipo === 'receber').reduce((acc, curr) => acc + curr.valor, 0);
  const totalPagar = transacoes.filter(t => t.tipo === 'pagar').reduce((acc, curr) => acc + curr.valor, 0);
  const saldo = totalReceber - totalPagar;

  return (
    <div className="p-8 overflow-y-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800 mb-1">Financeiro</h2>
        <p className="text-slate-500 text-sm">Controle de contas a pagar e receber do studio.</p>
      </div>

      {/* Resumo Financeiro */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <ArrowUpCircle className="text-emerald-600" size={24} />
            </div>
          </div>
          <p className="text-slate-500 text-sm font-medium mb-1">A Receber</p>
          <h4 className="text-2xl font-bold text-slate-800">{formatCurrency(totalReceber)}</h4>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
              <ArrowDownCircle className="text-red-600" size={24} />
            </div>
          </div>
          <p className="text-slate-500 text-sm font-medium mb-1">A Pagar</p>
          <h4 className="text-2xl font-bold text-slate-800">{formatCurrency(totalPagar)}</h4>
        </div>

        <div className={`p-6 rounded-2xl border shadow-sm ${saldo >= 0 ? 'bg-emerald-600 border-emerald-700' : 'bg-red-600 border-red-700'}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white">
              <DollarSign size={24} />
            </div>
          </div>
          <p className="text-white/80 text-sm font-medium mb-1">Saldo Previsto</p>
          <h4 className="text-2xl font-bold text-white">{formatCurrency(saldo)}</h4>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Formulário de Lançamento */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Plus size={18} className="text-blue-600" />
              Novo Lançamento
            </h3>
            
            <form onSubmit={handleAddTransacao} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de Lançamento</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNovaTransacao({...novaTransacao, tipo: 'receber'})}
                    className={`py-2 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                      novaTransacao.tipo === 'receber' 
                        ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-500' 
                        : 'bg-slate-50 text-slate-600 border-2 border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <ArrowUpCircle size={16} /> Receita
                  </button>
                  <button
                    type="button"
                    onClick={() => setNovaTransacao({...novaTransacao, tipo: 'pagar'})}
                    className={`py-2 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                      novaTransacao.tipo === 'pagar' 
                        ? 'bg-red-100 text-red-700 border-2 border-red-500' 
                        : 'bg-slate-50 text-slate-600 border-2 border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <ArrowDownCircle size={16} /> Despesa
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Descrição</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    placeholder="Ex: Mensalidade João"
                    value={novaTransacao.descricao}
                    onChange={(e) => setNovaTransacao({...novaTransacao, descricao: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor (R$)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    placeholder="0,00"
                    value={novaTransacao.valor}
                    onChange={(e) => setNovaTransacao({...novaTransacao, valor: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="date"
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    value={novaTransacao.data}
                    onChange={(e) => setNovaTransacao({...novaTransacao, data: e.target.value})}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
              >
                Adicionar Lançamento
              </button>
            </form>
          </div>
        </div>

        {/* Lista de Transações */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
            <div className="p-6 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">Últimos Lançamentos</h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-500 text-xs uppercase tracking-wider">
                    <th className="px-6 py-4 font-semibold">Data</th>
                    <th className="px-6 py-4 font-semibold">Descrição</th>
                    <th className="px-6 py-4 font-semibold">Tipo</th>
                    <th className="px-6 py-4 font-semibold text-right">Valor</th>
                    <th className="px-6 py-4 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transacoes.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                        Nenhum lançamento encontrado.
                      </td>
                    </tr>
                  ) : (
                    transacoes.map((transacao) => (
                      <tr key={transacao.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-600">{formatDate(transacao.data)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-medium text-slate-800">{transacao.descricao}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            transacao.tipo === 'receber' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                          }`}>
                            {transacao.tipo === 'receber' ? <ArrowUpCircle size={12} /> : <ArrowDownCircle size={12} />}
                            {transacao.tipo}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className={`text-sm font-bold ${
                            transacao.tipo === 'receber' ? 'text-emerald-600' : 'text-red-600'
                          }`}>
                            {transacao.tipo === 'receber' ? '+' : '-'}{formatCurrency(transacao.valor)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => handleDelete(transacao.id)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Excluir lançamento"
                          >
                            <Trash2 size={16} />
                          </button>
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
    </div>
  );
}
