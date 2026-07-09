/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { StudySection, UserNote } from '../types';
import { FileText, Save, Check, Award, Download, Trash2, ArrowRightLeft, Sparkles, MessageSquareHeart } from 'lucide-react';
import { motion } from 'motion/react';

interface StudyNotebookProps {
  activeSection: StudySection;
  sections: StudySection[];
}

export default function StudyNotebook({ activeSection, sections }: StudyNotebookProps) {
  const [noteText, setNoteText] = useState('');
  const [allNotes, setAllNotes] = useState<{ [sectionId: string]: string }>({});
  const [isSaved, setIsSaved] = useState(false);
  const [showAllNotes, setShowAllNotes] = useState(false);

  // Load all reflections from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('aa_tradition8_reflections');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setAllNotes(parsed);
        if (parsed[activeSection.id]) {
          setNoteText(parsed[activeSection.id]);
        } else {
          setNoteText('');
        }
      } catch (e) {
        console.error("Error reading AA reflections metadata", e);
      }
    }
  }, [activeSection.id]);

  const handleSaveNote = (textToSave: string) => {
    const updated = { ...allNotes, [activeSection.id]: textToSave };
    setAllNotes(updated);
    localStorage.setItem('aa_tradition8_reflections', JSON.stringify(updated));
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
    }, 1500);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNoteText(val);
    // Autosave as user types
    handleSaveNote(val);
  };

  const handleClearNote = () => {
    if (window.confirm("Deseja apagar sua resposta para esta seção?")) {
      setNoteText('');
      const updated = { ...allNotes };
      delete updated[activeSection.id];
      setAllNotes(updated);
      localStorage.setItem('aa_tradition8_reflections', JSON.stringify(updated));
    }
  };

  const exportAllNotes = () => {
    const savedCount = Object.keys(allNotes).filter(k => allNotes[k].trim()).length;
    if (savedCount === 0) {
      alert("Você ainda não salvou nenhuma folha de reflexão neste dispositivo.");
      return;
    }

    let report = `==================================================\n`;
    report += `    CADERNO DE REFLEXÕES — MINHA OITAVA TRADIÇÃO AA\n`;
    report += `    Grupo de Estudo AA On Line — Dia 03/06/2026\n`;
    report += `    Páginas respondidas: ${savedCount} de ${sections.length}\n`;
    report += `    Gerado em: ${new Date().toLocaleDateString('pt-BR')}\n`;
    report += `==================================================\n\n`;

    sections.forEach((sec, idx) => {
      const content = allNotes[sec.id];
      if (content && content.trim()) {
        report += `${idx + 1}. CAPÍTULO: ${sec.title}\n`;
        report += `   PERGUNTA DE ESTUDO: ${sec.reflectionPrompt}\n`;
        report += `   MINHAS ANOTAÇÕES SELETIVAS:\n`;
        report += `   --------------------------------------------\n`;
        report += `   ${content.split('\n').join('\n   ')}\n`;
        report += `   --------------------------------------------\n\n`;
      }
    });

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AA_Estudo_Oitava_Tradicao_Reflexoes_${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const answeredCount = Object.keys(allNotes).filter(k => allNotes[k].trim()).length;

  return (
    <div className="bg-white border border-stone-200 rounded-xl p-5 md:p-6 shadow-xs h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-4 mb-4 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="text-[#0F2860]" size={20} />
            <h3 className="font-serif text-lg font-bold text-[#0F2860]">
              Caderno de Partilhas Internas
            </h3>
          </div>
          <span className="text-[10px] bg-stone-100 text-[#0F2860] px-2 py-0.5 rounded-full font-bold">
            {answeredCount}/{sections.length} Respondidos
          </span>
        </div>

        {/* Reflection prompt message box */}
        <div className="bg-stone-50 border border-stone-200 p-4 rounded-lg mb-4 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-stone-700 mb-1.5 uppercase tracking-wider text-[10px]">
            <Sparkles className="text-amber-500 animate-pulse" size={12} />
            Pergunta Estimulante do Capítulo:
          </div>
          <p className="text-stone-600 font-medium italic leading-relaxed text-justify">
            "{activeSection.reflectionPrompt}"
          </p>
        </div>

        {/* Note Editor Area */}
        <div className="relative">
          <textarea
            rows={6}
            placeholder="Digite aqui suas observações, ressentimentos revistos, disposição íntima, ou o esboço da sua partilha para a reunião de hoje..."
            value={noteText}
            onChange={handleTextChange}
            className="w-full bg-[#FAF8F5] border border-stone-300 rounded-lg p-3 text-xs leading-relaxed text-stone-800 placeholder-stone-400 focus:outline-[#0F2860]"
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 pointer-events-none">
            {isSaved ? (
              <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded flex items-center gap-1">
                <Check size={8} /> Salvo localmente
              </span>
            ) : (
              <span className="text-[9px] text-stone-400 font-semibold bg-stone-100 px-2 py-0.5 rounded">
                Autosalvamento ativo
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex gap-2 justify-between items-center sm:flex-nowrap">
        {noteText.trim() && (
          <button
            onClick={handleClearNote}
            className="text-stone-400 hover:text-rose-600 p-2 rounded transition-colors text-xs flex items-center gap-1 cursor-pointer"
            title="Limpar anotação deste capítulo"
          >
            <Trash2 size={13} />
            Limpar
          </button>
        )}
        <div className="flex gap-2 ml-auto">
          <button
            onClick={() => setShowAllNotes(!showAllNotes)}
            className="px-3 py-1.5 text-stone-700 bg-stone-100 font-bold rounded-lg text-xs hover:bg-stone-200 transition-colors cursor-pointer"
          >
            {showAllNotes ? "Voltar ao Editor" : "Ver Todas as Anotações"}
          </button>
          
          <button
            onClick={exportAllNotes}
            disabled={answeredCount === 0}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer ${
              answeredCount > 0 
                ? 'bg-[#0F2860] hover:bg-[#1A3E8B]' 
                : 'bg-stone-300 cursor-not-allowed'
            }`}
          >
            <Download size={12} />
            Exportar Diário
          </button>
        </div>
      </div>

      {showAllNotes && (
        <div className="fixed inset-0 z-50 bg-[#00000030] backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF8F5] border border-stone-300 w-full max-w-2xl rounded-xl shadow-lg flex flex-col max-h-[85vh]">
            <div className="p-4 border-b border-stone-200 bg-[#0F2860] text-white flex items-center justify-between rounded-t-xl">
              <h4 className="font-serif font-bold text-lg">Meu Diário de Estudo Completo (Oitava Tradição)</h4>
              <button 
                onClick={() => setShowAllNotes(false)}
                className="text-white bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded text-xs font-bold cursor-pointer transition-colors"
              >
                Fechar
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 flex-grow text-xs">
              {sections.map((sec, idx) => {
                const note = allNotes[sec.id];
                return (
                  <div key={sec.id} className="border-b border-stone-200 pb-3">
                    <h5 className="font-bold text-[#0F2860] text-sm">
                      {idx + 1}. {sec.title}
                    </h5>
                    <p className="text-stone-400 italic mb-2 mt-0.5">"{sec.reflectionPrompt}"</p>
                    {note && note.trim() ? (
                      <p className="bg-white p-3 rounded-lg border border-stone-200 text-stone-700 whitespace-pre-wrap leading-relaxed text-justify shadow-3xs">
                        {note}
                      </p>
                    ) : (
                      <p className="text-stone-400 italic pl-3 border-l-2 border-stone-200">Sem reflexões salvas para este capítulo ainda.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
