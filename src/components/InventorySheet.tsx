/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { InventoryItem } from '../types';
import { Plus, Trash2, HeartHandshake, ShieldCheck, HelpCircle, Star, Sparkles, Download, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function InventorySheet() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [person, setPerson] = useState('');
  const [harmType, setHarmType] = useState<InventoryItem['harmType']>('emotional');
  const [damageDescription, setDamageDescription] = useState('');
  const [willingnessLevel, setWillingnessLevel] = useState(3);
  const [status, setStatus] = useState<InventoryItem['status']>('pendente');
  const [notes, setNotes] = useState('');
  const [filter, setFilter] = useState<string>('todos');
  const [search, setSearch] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('aa_step9_inventory');
    if (saved) {
      try {
        setItems(JSON.parse(saved));
      } catch (e) {
        console.error("Error reading step 9 inventory", e);
      }
    }
  }, []);

  // Save to localStorage
  const saveItems = (newItems: InventoryItem[]) => {
    setItems(newItems);
    localStorage.setItem('aa_step9_inventory', JSON.stringify(newItems));
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!person.trim()) return;

    const newItem: InventoryItem = {
      id: `item-${Date.now()}`,
      person: person.trim(),
      harmType,
      damageDescription: damageDescription.trim(),
      willingnessLevel,
      status,
      notes: notes.trim(),
      dateCreated: new Date().toLocaleDateString('pt-BR'),
    };

    const updated = [newItem, ...items];
    saveItems(updated);

    // Reset fields
    setPerson('');
    setDamageDescription('');
    setWillingnessLevel(3);
    setStatus('pendente');
    setNotes('');
  };

  const handleDeleteItem = (id: string) => {
    if (window.confirm("Remover esta pessoa de sua relação de reparação?")) {
      const updated = items.filter(item => item.id !== id);
      saveItems(updated);
    }
  };

  const handleStatusChange = (id: string, newStatus: InventoryItem['status']) => {
    const updated = items.map(item => {
      if (item.id === id) {
        return { ...item, status: newStatus };
      }
      return item;
    });
    saveItems(updated);
  };

  const handleWillingnessChange = (id: string, stars: number) => {
    const updated = items.map(item => {
      if (item.id === id) {
        return { ...item, willingnessLevel: stars };
      }
      return item;
    });
    saveItems(updated);
  };

  // Export as text file for sharing with sponsor
  const exportToText = () => {
    if (items.length === 0) {
      alert("A sua lista está vazia.");
      return;
    }
    
    let text = `==================================================\n`;
    text += `   RELAÇÃO DE REPARAÇÕES — MEU NONO PASSO AA\n`;
    text += `   Gerado em: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}\n`;
    text += `   Grupo AA On Line Estudos - Dia 03/06/2026\n`;
    text += `==================================================\n\n`;

    items.forEach((item, idx) => {
      text += `${idx + 1}. PESSOA: ${item.person}\n`;
      text += `   Categoria do Dano: ${item.harmType.toUpperCase()}\n`;
      text += `   Descrição do Dano: ${item.damageDescription || 'Não informada'}\n`;
      text += `   Nível de Disposição: ${'★'.repeat(item.willingnessLevel)}${'☆'.repeat(5 - item.willingnessLevel)} (${item.willingnessLevel}/5)\n`;
      text += `   Status da Disposição: ${item.status.toUpperCase()}\n`;
      if (item.notes) {
        text += `   Notas de Ação: ${item.notes}\n`;
      }
      text += `   Data de Inclusão: ${item.dateCreated}\n`;
      text += `--------------------------------------------------\n`;
    });

    text += `\n“Fizemos reparações diretas dos danos causados a tais pessoas, sempre que possível, salvo quando fazê-las significasse prejudicá-las ou a outrem.”\n`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AA_Nono_Passo_Relacao_${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredItems = items.filter(item => {
    const matchesFilter = filter === 'todos' || item.status === filter;
    const matchesSearch = item.person.toLowerCase().includes(search.toLowerCase()) || 
                          item.damageDescription.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const totalReparados = items.filter(i => i.status === 'reparado').length;
  const totalDispostos = items.filter(i => i.willingnessLevel >= 4).length;

  return (
    <div className="bg-[#FDFCF7] border border-stone-200 rounded-xl p-5 md:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-stone-100 pb-4">
        <div>
          <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
            Planilha de Trabalho
          </span>
          <h2 className="font-serif text-2xl font-bold text-[#0F2860] mt-1.5 flex items-center gap-2">
            <HeartHandshake className="text-amber-600" size={24} />
            Minha Relação de Pessoas Prejudicadas
          </h2>
          <p className="text-stone-500 text-xs mt-1">
            Mantenha sua lista pessoal em segurança no seu navegador. Exportável a qualquer momento.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowHelp(!showHelp)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-stone-600 bg-stone-100 font-medium rounded-lg text-xs hover:bg-stone-200 transition-colors"
          >
            <HelpCircle size={14} />
            {showHelp ? "Ocultar Ajuda" : "Como funciona?"}
          </button>
          <button 
            onClick={exportToText}
            className="flex items-center gap-1.5 px-3 py-1.5 text-white bg-[#0F2860] font-medium rounded-lg text-xs hover:bg-[#1A3E8B] shadow-sm transition-colors"
          >
            <Download size={14} />
            Exportar Lista
          </button>
        </div>
      </div>

      {showHelp && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-stone-700 leading-relaxed space-y-2"
        >
          <p className="font-bold flex items-center gap-1 text-amber-900">
            <Sparkles size={14} />
            Orientações do Oitavo Passo:
          </p>
          <p>
            1. <strong>Quem colocar na lista?</strong> Retroceda ano por ano. Liste familiares, ex-parceiros, amigos, ex-colegas de trabalho e conhecidos que sofreram danos emocionais, físicos, materiais ou espirituais devido à sua conduta.
          </p>
          <p>
            2. <strong>O que é Dano?</strong> É o choque de instintos. Se mentiu, omitiu, isolou-se em autocomiseração, domou a família, ou foi agressivo e frio, você causou um dano profundo na segurança íntima daqueles que conviviam com você.
          </p>
          <p>
            3. <strong>A Disposição:</strong> Avalie sua disposição íntima de consertar este dano. Se ainda sente mágoa ou medo de falar com a pessoa, coloque uma classificação de disposição baixa (★) e ore para que o Poder Superior lhe dê a boa vontade necessária de aumentar para (★★★★★) futuramente.
          </p>
        </motion.div>
      )}

      {/* Metrics board */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-stone-50 p-4 rounded-xl border border-stone-200/50 mb-6">
        <div className="text-center p-2">
          <span className="text-xs text-stone-400 block font-medium">Cadastradas</span>
          <span className="text-2xl font-serif font-bold text-[#0F2860] block">{items.length}</span>
        </div>
        <div className="text-center p-2 border-l border-stone-200">
          <span className="text-xs text-stone-400 block font-medium">Reparações Feitas</span>
          <span className="text-2xl font-serif font-bold text-emerald-700 block">{totalReparados}</span>
        </div>
        <div className="text-center p-2 border-l border-stone-200">
          <span className="text-xs text-stone-400 block font-medium">Plena Disposição</span>
          <span className="text-2xl font-serif font-bold text-amber-700 block">{totalDispostos}</span>
        </div>
        <div className="text-center p-2 border-l border-stone-200">
          <span className="text-xs text-stone-400 block font-medium">Fase de Preparo</span>
          <span className="text-2xl font-serif font-bold text-stone-600 block">
            {items.length > 0 ? `${Math.round(((totalReparados + totalDispostos) / (items.length * 2)) * 100)}%` : "0%"}
          </span>
        </div>
      </div>

      {/* Add Item Form */}
      <form onSubmit={handleAddItem} className="space-y-4 mb-6 bg-stone-50 border border-stone-200 p-4 rounded-xl">
        <h3 className="text-xs font-bold text-[#0F2860] uppercase tracking-wider flex items-center gap-1">
          <Plus size={14} /> Registrar Novo Dano ou Pessoa
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Pessoa ou Instituição *</label>
            <input 
              type="text" 
              placeholder="Ex: Mãe, Ex-Chefe, Irmã..." 
              value={person}
              onChange={(e) => setPerson(e.target.value)}
              className="w-full bg-white border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0F2860] text-stone-800"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Categoria do Dano</label>
            <select 
              value={harmType}
              onChange={(e) => setHarmType(e.target.value as InventoryItem['harmType'])}
              className="w-full bg-white border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0F2860] text-stone-800 cursor-pointer"
            >
              <option value="emotional">Emocional (Ofensas, frieza, ciúme)</option>
              <option value="mental">Mental (Mentiras, controle, manipulação)</option>
              <option value="spiritual">Espiritual (Prejudicar crenças ou paz)</option>
              <option value="physical">Físico / Financeiro (Bens, agressividade)</option>
              <option value="various">Misto (Múltiplas naturezas)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Disposição Atual para Reparar</label>
            <div className="flex items-center gap-1 h-[38px] px-3 bg-white border border-stone-300 rounded-lg">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setWillingnessLevel(star)}
                  className="p-1 hover:scale-110 transition-transform"
                >
                  <Star 
                    size={16} 
                    className={`${star <= willingnessLevel ? 'fill-amber-400 text-amber-500' : 'text-stone-300'}`} 
                  />
                </button>
              ))}
              <span className="text-xs text-stone-500 ml-2 font-bold">{willingnessLevel}/5</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Descrição Curta do Dano Causado</label>
          <textarea 
            rows={1}
            placeholder="Ex: Agi com excesso de controle, exigência inflexível na rotina familiar..."
            value={damageDescription}
            onChange={(e) => setDamageDescription(e.target.value)}
            className="w-full bg-white border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0F2860] text-stone-800"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Anotações ou Esboço de Ação futura (Nono Passo)</label>
            <input 
              type="text" 
              placeholder="Ex: Pedir desculpas sem ressentimentos no momento propício..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-white border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0F2860] text-stone-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Status Intermediário da Atitude</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as InventoryItem['status'])}
              className="w-full bg-white border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0F2860] text-stone-800 cursor-pointer"
            >
              <option value="pendente">Pendente (Não há disposição ainda)</option>
              <option value="em_progresso">Esboçando Plano (Aumentando disposição)</option>
              <option value="parcial">Disposição Total (Pronto para agir)</option>
              <option value="reparado">Reparado (Danificado recomposto)</option>
            </select>
          </div>
        </div>

        <div className="text-right">
          <button
            type="submit"
            className="bg-[#0F2860] hover:bg-[#1A3E8B] text-white text-xs font-bold px-5 py-2.5 rounded-lg shadow-sm transition-all flex items-center gap-1.5 ml-auto cursor-pointer"
          >
            <Plus size={14} /> Registrar na Lista
          </button>
        </div>
      </form>

      {/* Filter and Search Layout */}
      <div className="flex flex-wrap gap-2 items-center justify-between mb-4">
        <div className="flex gap-1 bg-stone-100 p-1 rounded-lg">
          {(['todos', 'pendente', 'em_progresso', 'parcial', 'reparado'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1 text-xs rounded font-medium capitalize transition-colors duration-200 cursor-pointer ${
                filter === st 
                  ? 'bg-white text-[#0F2860] shadow-xs font-semibold' 
                  : 'text-stone-500 hover:text-[#0F2860]'
              }`}
            >
              {st === 'em_progresso' ? 'Plano' : st === 'parcial' ? 'Pronto' : st}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-auto">
          <input 
            type="text"
            placeholder="Filtrar por nome..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-60 bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#0F2860] text-stone-800"
          />
        </div>
      </div>

      {/* Grid of items */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-10 border border-dashed border-stone-200 rounded-xl bg-stone-50/50">
          <HeartHandshake className="text-stone-300 mx-auto mb-2" size={32} />
          <p className="text-sm font-medium text-stone-500">Nenhuma pessoa listada correspondente aos filtros.</p>
          <p className="text-xs text-stone-400 mt-0.5">Adicione nomes acima para ver o progresso do seu Oitavo Passo.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-100 text-stone-600 font-bold border-b border-stone-200">
                <th className="p-3">Pessoa prejudicada</th>
                <th className="p-3">Tipo do Dano</th>
                <th className="p-3">Descrição do Fato</th>
                <th className="p-3">Disposição</th>
                <th className="p-3">Situação</th>
                <th className="p-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {filteredItems.map((item) => (
                  <motion.tr 
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="border-b border-stone-200 hover:bg-stone-50 transition-colors"
                  >
                    <td className="p-3 font-semibold text-[#0F2860]">{item.person}</td>
                    <td className="p-3">
                      <span className="bg-stone-200 text-stone-800 px-2 py-0.5 rounded uppercase font-bold text-[10px]">
                        {item.harmType === 'emotional' ? 'Emocional' : 
                         item.harmType === 'mental' ? 'Mental' : 
                         item.harmType === 'spiritual' ? 'Espiritual' : 
                         item.harmType === 'physical' ? 'Físico/Fin.' : 'Vários'}
                      </span>
                    </td>
                    <td className="p-3 text-stone-600 italic max-w-xs truncate" title={item.damageDescription}>
                      {item.damageDescription || "-"}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => handleWillingnessChange(item.id, star)}
                            className="hover:scale-110 transition-transform cursor-pointer"
                          >
                            <Star 
                              size={12} 
                              className={`${star <= item.willingnessLevel ? 'fill-amber-400 text-amber-500' : 'text-stone-300'}`} 
                            />
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value as InventoryItem['status'])}
                        className={`text-[10px] font-bold uppercase rounded px-2 py-0.5 border cursor-pointer focus:outline-none ${
                          item.status === 'reparado' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                          item.status === 'parcial' ? 'bg-amber-100 text-amber-800 border-amber-300' :
                          item.status === 'em_progresso' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                          'bg-stone-100 text-stone-800 border-stone-300'
                        }`}
                      >
                        <option value="pendente">Pendente</option>
                        <option value="em_progresso">Esboçado</option>
                        <option value="parcial">Disposto</option>
                        <option value="reparado">Reparado</option>
                      </select>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Deletar da lista"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
