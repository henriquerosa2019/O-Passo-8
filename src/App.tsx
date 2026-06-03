/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { EIGHTH_STEP_SECTIONS } from './data';
import SectionReader from './components/SectionReader';
import StudyNotebook from './components/StudyNotebook';
import InventorySheet from './components/InventorySheet';
import { 
  BookOpen, 
  Sparkles, 
  Clock, 
  Play, 
  Pause, 
  RotateCcw, 
  Sliders, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Moon, 
  Sun, 
  Type, 
  Printer, 
  FileText, 
  ExternalLink,
  BookHeart,
  Upload,
  Download,
  Copy,
  Check,
  Database
} from 'lucide-react';

export default function App() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'guided' | 'continuous'>('guided');
  const [fontSize, setFontSize] = useState<'base' | 'lg' | 'xl' | '2xl'>('lg');
  const [theme, setTheme] = useState<'sepia' | 'dark' | 'light'>('sepia');
  
  // Timer state
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  
  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<{ [key: string]: boolean }>({});
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ sectionIndex: number; title: string; paraIndex: number; text: string }[]>([]);
  const [showSearchBox, setShowSearchBox] = useState(false);

  // Backup & Restore state
  const [importTrigger, setImportTrigger] = useState(0);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [backupTextarea, setBackupTextarea] = useState('');
  const [copiedBackup, setCopiedBackup] = useState(false);

  const getBackupDataObject = () => {
    return {
      version: 1,
      app: "aa_step8_study",
      timestamp: new Date().toISOString(),
      inventory: JSON.parse(localStorage.getItem('aa_step8_inventory') || '[]'),
      reflections: JSON.parse(localStorage.getItem('aa_step8_reflections') || '{}'),
      bookmarks: JSON.parse(localStorage.getItem('aa_step8_bookmarks') || '{}'),
    };
  };

  const handleExportBackupFile = () => {
    const data = getBackupDataObject();
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AA_Oitavo_Passo_Completo_Backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyRawBackupText = () => {
    const data = getBackupDataObject();
    const str = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    navigator.clipboard.writeText(str).then(() => {
      setCopiedBackup(true);
      setTimeout(() => setCopiedBackup(false), 2000);
    }).catch(err => {
      console.error("Failed to copy backup", err);
      alert("Seu navegador impediu a cópia automática. Copie o código gerado manualmente.");
    });
  };

  const handleImportBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = (event.target?.result as string) || "";
      try {
        // Detect human-readable report instead of actual backup
        if (text.includes("=====") || text.includes("CADERNO DE REFLEXÕES") || text.includes("RELAÇÃO DE REPARAÇÕES") || text.startsWith("=")) {
          alert("⚠️ ARQUIVO INCORRETO DETECTADO:\n\nVocê selecionou um Relatório Físico (.txt) para leitura e impressão humana!\n\nEste arquivo formatado (que possui as linhas '======') não pode ser reimportado pelo sistema como dados de navegação.\n\nPara restaurar as suas informações, selecione o arquivo de backup oficial com extensão '.json' (gerado no botão 'Baixar Arquivo de Backup (.json)').");
          return;
        }

        const parsed = JSON.parse(text);
        
        if (!parsed || (parsed.app !== "aa_step8_study" && !parsed.inventory && !parsed.reflections)) {
          alert("Arquivo selecionado não é um backup compatível com o Oitavo Passo.");
          return;
        }

        const confirmMsg = "Deseja mesmo importar este backup? Seus dados atuais e respostas neste dispositivo serão substituídos de forma definitiva.";
        if (window.confirm(confirmMsg)) {
          if (parsed.inventory) localStorage.setItem('aa_step8_inventory', JSON.stringify(parsed.inventory));
          if (parsed.reflections) localStorage.setItem('aa_step8_reflections', JSON.stringify(parsed.reflections));
          if (parsed.bookmarks) {
            localStorage.setItem('aa_step8_bookmarks', JSON.stringify(parsed.bookmarks));
            setBookmarks(parsed.bookmarks);
          }
          setImportTrigger(prev => prev + 1);
          alert("Backup importado com total sucesso! Seus dados e caderno de partilhas foram carregados.");
          setShowBackupModal(false);
        }
      } catch (err: any) {
        console.error(err);
        const errMsg = err?.message || "";
        if (text.includes("=====") || text.startsWith("=") || errMsg.includes("Unexpected token") || !text.trim().startsWith("{")) {
          alert("⚠️ ERRO DE COMPATIBILIDADE:\n\nO arquivo selecionado não contém dados em formato JSON válido.\n\nParece que você tentou carregar o relatório de texto (.txt) exportado para partilha com padrinho/madrinha. Para restaurar ou migrar seus dados, utilize o arquivo de backup correto que possui extensão '.json'.");
        } else {
          alert(`Ocorreu um erro ao carregar ou analisar o arquivo JSON de backup: ${errMsg}`);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportRawText = () => {
    const cleaned = backupTextarea.trim();
    if (!cleaned) {
      alert("Por favor, cole um código de backup válido primeiro.");
      return;
    }

    try {
      // Detect human-readable report instead of actual backup code
      if (cleaned.includes("=====") || cleaned.includes("CADERNO DE REFLEXÕES") || cleaned.includes("RELAÇÃO DE REPARAÇÕES") || cleaned.startsWith("=")) {
        alert("⚠️ TEXTO INCORRETO DETECTADO:\n\nVocê colou o Relatório Formatado de Leitura (que contém os divisores '======')!\n\nEste texto serve apenas para ler, imprimir ou partilhar com seu padrinho/madrinha. Ele não pode ser reimportado pelo sistema como dados ativos.\n\nPara fazer a sincronização, use o arquivo original de backup (.json) no método A ou cole o 'Código de Backup (Texto)' codificado corretos.");
        return;
      }

      let parsedString = '';
      if (cleaned.startsWith('{')) {
        parsedString = cleaned;
      } else {
        parsedString = decodeURIComponent(escape(atob(cleaned)));
      }

      const parsed = JSON.parse(parsedString);
      if (!parsed || (parsed.app !== "aa_step8_study" && !parsed.inventory && !parsed.reflections)) {
        alert("O código colado não representa uma chave de backup compatível com este estudo.");
        return;
      }

      const confirmMsg = "Deseja mesmo restaurar este backup por código? Todas os dados atuais no seu navegador serão sobrescritos.";
      if (window.confirm(confirmMsg)) {
        if (parsed.inventory) localStorage.setItem('aa_step8_inventory', JSON.stringify(parsed.inventory));
        if (parsed.reflections) localStorage.setItem('aa_step8_reflections', JSON.stringify(parsed.reflections));
        if (parsed.bookmarks) {
          localStorage.setItem('aa_step8_bookmarks', JSON.stringify(parsed.bookmarks));
          setBookmarks(parsed.bookmarks);
        }
        setImportTrigger(prev => prev + 1);
        setBackupTextarea('');
        alert("Lista e diário restaurados com sucesso a partir do código!");
        setShowBackupModal(false);
      }
    } catch (e: any) {
      console.error(e);
      const errMsg = e?.message || "";
      if (cleaned.includes("=====") || cleaned.startsWith("=") || errMsg.includes("Unexpected token") || !cleaned.startsWith("{")) {
        alert("⚠️ ERRO DE COMPATIBILIDADE:\n\nO código ou texto colado não representa uma chave de backup codificada compatível.\n\nParece que você colou o relatório formatado para partilha humana (que contém divisores '======'). Esse relatório serve para ler e imprimir. \n\nPara fazer a restauração, copie o código compactado gerado através do botão 'Copiar Código de Backup (Texto)'.");
      } else {
        alert(`O código fornecido parece inválido: ${errMsg}. Certifique-se de copiar o texto por completo.`);
      }
    }
  };

  // Load bookmarks & theme configuration from local storage
  useEffect(() => {
    const savedBookmarks = localStorage.getItem('aa_step8_bookmarks');
    if (savedBookmarks) {
      try {
        setBookmarks(JSON.parse(savedBookmarks));
      } catch (e) {
        console.error("Error reading step 8 bookmarks", e);
      }
    }

    const savedTheme = localStorage.getItem('aa_step8_theme');
    if (savedTheme && (savedTheme === 'sepia' || savedTheme === 'dark' || savedTheme === 'light')) {
      setTheme(savedTheme);
    }

    const savedFontSize = localStorage.getItem('aa_step8_fontsize');
    if (savedFontSize && (savedFontSize === 'base' || savedFontSize === 'lg' || savedFontSize === 'xl' || savedFontSize === '2xl')) {
      setFontSize(savedFontSize as any);
    }
  }, []);

  // Save layout configurations on changes
  useEffect(() => {
    localStorage.setItem('aa_step8_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('aa_step8_fontsize', fontSize);
  }, [fontSize]);

  // Timer Tick
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Keyboard navigation listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewMode === 'continuous') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return; // Don't trigger slides while typing responses in inputs
      }
      if (e.key === 'ArrowRight') {
        changeSection(1);
      } else if (e.key === 'ArrowLeft') {
        changeSection(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, currentIdx]);

  // Search Engine across entire corpus
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const query = searchQuery.toLowerCase();
    const results: typeof searchResults = [];

    EIGHTH_STEP_SECTIONS.forEach((sec, sIdx) => {
      // Search in title
      if (sec.title.toLowerCase().includes(query) || (sec.subtitle && sec.subtitle.toLowerCase().includes(query))) {
        results.push({
          sectionIndex: sIdx,
          title: sec.title,
          paraIndex: 0,
          text: `[Título/Subtítulo] ${sec.subtitle || ''}`
        });
      }

      // Search in paragraphs
      sec.paragraphs.forEach((p, pIdx) => {
        if (p.toLowerCase().includes(query)) {
          results.push({
            sectionIndex: sIdx,
            title: sec.title,
            paraIndex: pIdx,
            text: p
          });
        }
      });
    });

    setSearchResults(results);
  }, [searchQuery]);

  const changeSection = (delta: number) => {
    const target = currentIdx + delta;
    if (target >= 0 && target < EIGHTH_STEP_SECTIONS.length) {
      setCurrentIdx(target);
    }
  };

  const handleToggleBookmark = (paragraphId: string) => {
    const updated = { ...bookmarks, [paragraphId]: !bookmarks[paragraphId] };
    setBookmarks(updated);
    localStorage.setItem('aa_step8_bookmarks', JSON.stringify(updated));
  };

  const formatTimer = (totalSecs: number) => {
    const hours = Math.floor(totalSecs / 3600);
    const minutes = Math.floor((totalSecs % 3600) / 60);
    const seconds = totalSecs % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const activeSection = EIGHTH_STEP_SECTIONS[currentIdx];

  // Map font-size options
  const fontSizeMapping = {
    'base': 'text-base',
    'lg': 'text-lg',
    'xl': 'text-xl',
    '2xl': 'text-2xl'
  };

  return (
    <div className={`transition-colors duration-300 min-h-screen ${theme === 'dark' ? 'dark-theme' : ''}`}>
      <div className="study-container">
        {/* ROYAL HEADER */}
        <header className="royal-header">
          <span className="group-tag">Grupo AA On Line Estudos — DIA 03/06/2026</span>
          <h1>OITAVO PASSO</h1>
          <div className="step-subtitle">
            “Fizemos uma relação de todas as pessoas a quem tínhamos prejudicado e nos dispusemos a reparar os danos a elas causados.”
          </div>
        </header>

        {/* PROGRESS BAR */}
        <div className="progress-container">
          <div 
            className="progress-bar" 
            style={{ width: `${((currentIdx + 1) / EIGHTH_STEP_SECTIONS.length) * 100}%` }}
          />
        </div>

        {/* STUDY BAR CONTROLS */}
        <div className="study-bar">
          <div className="study-bar-controls">
            <span className="text-xs font-bold text-[#0F2860] uppercase mr-2 dark:text-stone-300">Modo de Vista:</span>
            <div className="flex bg-stone-100 dark:bg-stone-800 p-0.5 rounded-lg border border-stone-200 dark:border-stone-700 mr-4">
              <button
                onClick={() => setViewMode('guided')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'guided' 
                    ? 'bg-[#0F2860] text-white shadow-xs' 
                    : 'text-stone-600 hover:text-[#0F2860] dark:text-stone-400 dark:hover:text-stone-200'
                }`}
              >
                Leitura Guiada
              </button>
              <button
                onClick={() => setViewMode('continuous')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'continuous' 
                    ? 'bg-[#0F2860] text-white shadow-xs' 
                    : 'text-stone-600 hover:text-[#0F2860] dark:text-stone-400 dark:hover:text-stone-200'
                }`}
              >
                Texto Completo
              </button>
            </div>

            {viewMode === 'guided' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#0F2860] dark:text-amber-500">Capítulo:</span>
                <select
                  value={currentIdx}
                  onChange={(e) => setCurrentIdx(parseInt(e.target.value))}
                  className="chapter-selector dark:bg-stone-800 dark:border-stone-700 dark:text-stone-200"
                >
                  {EIGHTH_STEP_SECTIONS.map((sec, idx) => (
                    <option key={sec.id} value={idx}>
                      {idx + 1}. {sec.title}
                    </option>
                  ))}
                </select>
                <span className="page-indicator dark:bg-stone-800 dark:border-stone-700 dark:text-stone-200">
                  {currentIdx + 1} / {EIGHTH_STEP_SECTIONS.length}
                </span>
              </div>
            )}
          </div>

          {/* Quick study widgets settings (Themes, Fonts, Search, Timer) */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Live Timer widget */}
            <div className="timer-panel dark:bg-stone-800 dark:border-stone-700" title="Tempo Decorrido na Reunião">
              <Clock size={14} className="timer-icon animate-pulse" />
              <span className="timer-time dark:text-stone-200">{formatTimer(elapsedSeconds)}</span>
              <button 
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className="text-stone-500 hover:text-[#0F2860] p-0.5 dark:text-stone-400 dark:hover:text-stone-200 cursor-pointer"
                title={isTimerRunning ? "Pausar cronômetro" : "Retomar cronômetro"}
              >
                {isTimerRunning ? <Pause size={12} /> : <Play size={12} />}
              </button>
              <button 
                onClick={() => setElapsedSeconds(0)}
                className="text-stone-400 hover:text-[#0F2860] p-0.5 cursor-pointer"
                title="Zerar cronômetro"
              >
                <RotateCcw size={11} />
              </button>
            </div>

            {/* font scale selector */}
            <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800 p-0.5 rounded-lg border border-stone-200 dark:border-stone-700">
              {(['base', 'lg', 'xl', '2xl'] as const).map(sz => (
                <button
                  key={sz}
                  onClick={() => setFontSize(sz)}
                  className={`p-1.5 rounded text-xs font-bold cursor-pointer ${fontSize === sz ? 'bg-white dark:bg-stone-700 text-[#0F2860] dark:text-white shadow-xs' : 'text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'}`}
                  title={`Tamanho ${sz}`}
                >
                  {sz === 'base' ? 'A-' : sz === 'lg' ? 'A' : sz === 'xl' ? 'A+' : 'A++'}
                </button>
              ))}
            </div>

            {/* Theme switcher */}
            <div className="flex bg-stone-100 dark:bg-stone-800 p-0.5 rounded-lg border border-stone-200 dark:border-stone-700">
              <button
                onClick={() => setTheme('sepia')}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${theme === 'sepia' ? 'bg-[#E7E3DA] text-[#2A2A35] shadow-xs' : 'text-stone-500 hover:text-stone-750'}`}
                title="Estilo Sépia"
              >
                Sépia
              </button>
              <button
                onClick={() => setTheme('light')}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${theme === 'light' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-750'}`}
                title="Tema Claro"
              >
                Claro
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${theme === 'dark' ? 'bg-stone-850 text-stone-200 shadow-xs' : 'text-stone-500 hover:text-stone-300'}`}
                title="Tema Escuro"
              >
                Escuro
              </button>
            </div>

            {/* Search Input activator */}
            <button
              onClick={() => setShowSearchBox(!showSearchBox)}
              className={`p-2 rounded-lg border transition-all cursor-pointer ${
                showSearchBox || searchQuery.trim()
                  ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900 dark:text-amber-100 dark:border-amber-700' 
                  : 'bg-white dark:bg-stone-800 text-[#0F2860] dark:text-amber-400 hover:bg-stone-100 border-stone-200 dark:border-stone-700'
              }`}
              title="Pesquisar Termos"
            >
              <Search size={14} />
            </button>

            {/* Backup & Restore Dialog activator */}
            <button
              onClick={() => setShowBackupModal(true)}
              className="p-2 ml-1 rounded-lg border bg-white border-stone-200 text-[#0F2860] dark:bg-stone-800 dark:border-stone-700 dark:text-amber-400 hover:bg-stone-100 dark:hover:bg-stone-750 transition-all flex items-center gap-1 cursor-pointer animate-pulse"
              title="Sincronização e Cópia de Segurança"
            >
              <Database size={13} />
              <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">Backup / Nuvem</span>
            </button>
          </div>
        </div>

        {/* Matched Search Results display card */}
        {showSearchBox && (
          <div className="bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-700 p-4 mx-6 my-4 rounded-xl shadow-xs">
            <div className="flex items-center justify-between gap-4 mb-3 border-b border-stone-100 dark:border-stone-750 pb-2">
              <h4 className="text-xs font-bold text-[#0F2860] dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Search size={14} /> Localizador de Termos no Oitavo Passo
              </h4>
              <button 
                onClick={() => {
                  setSearchQuery('');
                  setShowSearchBox(false);
                }}
                className="text-stone-400 hover:text-stone-600 dark:text-stone-400 dark:hover:text-stone-200 text-xs font-bold cursor-pointer"
              >
                Fechar Localizador
              </button>
            </div>
            
            <input 
              type="text"
              placeholder="Digite termos para busca instantânea (ex: 'reparação', 'dano', 'orgulho', 'perdão', 'lápis')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#FAF8F5] dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-850 dark:text-stone-100 focus:outline-[#0F2860] mb-3"
              autoFocus
            />

            {searchQuery.trim() && (
              <div className="max-h-60 overflow-y-auto space-y-2 text-xs">
                {searchResults.length === 0 ? (
                  <p className="text-stone-400 italic">Nenhum resultado encontrado para a palavra-chave.</p>
                ) : (
                  <div>
                    <p className="font-bold text-[#0F2860] dark:text-amber-400 mb-2">{searchResults.length} ocorrência(s):</p>
                    <div className="space-y-1.5">
                      {searchResults.map((res, sIdx) => (
                        <div 
                          key={sIdx}
                          onClick={() => {
                            if (viewMode === 'guided') {
                              setCurrentIdx(res.sectionIndex);
                            } else {
                              setViewMode('guided');
                              setCurrentIdx(res.sectionIndex);
                            }
                            setShowSearchBox(false);
                          }}
                          className="bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-750 p-2.5 rounded hover:bg-amber-100/50 dark:hover:bg-stone-800 cursor-pointer transition-colors text-justify"
                        >
                          <span className="font-bold text-[#0F2860] dark:text-amber-400 block font-serif">{res.title}:</span>
                          <span className="text-stone-600 dark:text-stone-300 leading-relaxed italic">"...{res.text}..."</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* CONTENT AREA */}
        <main className="content-area">
          {viewMode === 'guided' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-8 flex flex-col">
                <SectionReader
                  section={activeSection}
                  fontSizeClass={fontSizeMapping[fontSize] as any}
                  bookmarks={bookmarks}
                  onToggleBookmark={handleToggleBookmark}
                />
              </div>

              {/* Side Notebook */}
              <div className="lg:col-span-4" key={`notebook-wrap-${importTrigger}`}>
                <StudyNotebook 
                  activeSection={activeSection}
                  sections={EIGHTH_STEP_SECTIONS}
                />
              </div>
            </div>
          ) : (
            /* Continuous Book reading view */
            <div className="continuous-book-view max-w-4xl mx-auto dark:bg-stone-900 border dark:border-stone-850">
              <div className="text-center mb-10 pb-6 border-b border-stone-200 dark:border-stone-800">
                <span className="text-amber-800 dark:text-amber-400 font-bold bg-amber-100 dark:bg-stone-800 text-[10px] px-3 py-1 rounded-full uppercase tracking-widest">
                  Estudo Consecutivo Integral
                </span>
                <h2 className="font-serif text-3xl font-bold mt-2 text-[#0F2860] dark:text-white">
                  OITAVO PASSO — TEXTO NA ÍNTEGRA
                </h2>
                <div className="divider-separator">◆ ◆ ◆</div>
              </div>

              <div className="space-y-12">
                {EIGHTH_STEP_SECTIONS.map((sec, idx) => (
                  <div key={sec.id} className="continuous-section border-b border-dashed border-stone-200 dark:border-stone-800 pb-8 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-sm font-bold bg-[#0F2860] text-white w-7 h-7 rounded-full flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <h3 className="font-serif text-xl font-bold text-[#0F2860] dark:text-amber-400">
                          {sec.title}
                        </h3>
                        {sec.subtitle && (
                          <p className="text-stone-400 italic text-xs font-serif dark:text-stone-500">
                            {sec.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className={`space-y-4 ${fontSizeMapping[fontSize]} text-stone-850 dark:text-stone-200 leading-relaxed text-justify px-2`}>
                      {sec.paragraphs.map((p, pIdx) => (
                        <p key={pIdx}>
                          {p.startsWith("“") && p.endsWith("”") ? (
                            <span className="font-serif italic font-semibold text-[#0F2860] dark:text-amber-250 block bg-stone-50/70 dark:bg-stone-800/70 border-l-4 border-amber-500 p-4 my-2 rounded-r">
                              {p}
                            </span>
                          ) : (
                            p
                          )}
                        </p>
                      ))}
                    </div>

                    {sec.highlightQuote && (
                      <div className="my-4 p-4 bg-amber-50/40 dark:bg-stone-800/40 border-l-4 border-[#C8971A] rounded-r text-xs text-amber-900 dark:text-amber-250 font-serif italic ml-2">
                        “{sec.highlightQuote}”
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* BOTTOM GUIDED CONTROLS FOR SLIDES */}
        {viewMode === 'guided' && (
          <div className="nav-controls bg-stone-50 dark:bg-stone-900 border-t dark:border-stone-800">
            <button
              onClick={() => changeSection(-1)}
              disabled={currentIdx === 0}
              className="px-4 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 font-bold rounded-lg border border-stone-200 dark:border-stone-700 text-[#0F2860] dark:text-white text-xs disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              <ChevronLeft size={16} /> Anterior
            </button>

            <span className="text-[11px] text-stone-500 dark:text-stone-400 font-bold hidden sm:inline">
              Navegue usando as setas ← → do seu teclado de forma rápida
            </span>

            <button
              onClick={() => changeSection(1)}
              disabled={currentIdx === EIGHTH_STEP_SECTIONS.length - 1}
              className="px-4 py-2 bg-[#0F2860] hover:bg-[#1A3E8B] text-white font-bold rounded-lg text-xs disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5 shadow-xs transition-colors"
            >
              Próximo <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* KEYBOARD NAVIGATION TIPS banner */}
        {viewMode === 'guided' && (
          <div className="keyboard-tips dark:bg-stone-850 dark:border-stone-800">
            💡 <strong>Dica de Aprendizado:</strong> Use as setas <strong>← Anterior</strong> ou <strong>Próximo →</strong> do teclado para passar as telas sem esforço ou interrupções de cliques.
          </div>
        )}

        {/* WORKSHOP / LEDGER SHEET CONTAINER */}
        <section key={`inventory-wrap-${importTrigger}`} className="bg-stone-100 dark:bg-[#111112] p-6 border-t border-stone-250 dark:border-stone-800">
          <InventorySheet />
        </section>

        {/* ROYAL FOOTER */}
        <footer className="royal-footer">
          <div className="footer-tagline">
            “O Oitavo Passo é o começo do fim do nosso isolamento de nossos semelhantes e de Deus.”
          </div>
          <p className="max-w-2xl mx-auto text-[11px] opacity-75 leading-relaxed">
            Texto na íntegra transcrito de "Alcoólicos Anônimos" para aprofundamento literário e terapêutico dos membros da comunidade.
          </p>
          <div className="co-workers">
            <span>Unidade</span>
            <span>•</span>
            <span>Recuperação</span>
            <span>•</span>
            <span>Serviço</span>
          </div>
          <div className="step-citation">
            Grupo AA On Line Estudos • Todos os direitos reservados para fins de estudo comunitário.
          </div>
        </footer>

        {/* BACKUP & RESTORE MODAL */}
        {showBackupModal && (
          <div className="fixed inset-0 z-50 bg-[#00000050] backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FAF8F5] dark:bg-stone-900 border border-stone-300 dark:border-stone-800 w-full max-w-xl rounded-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-stone-850 dark:text-stone-100">
              {/* Header */}
              <div className="p-4 border-b border-stone-200 dark:border-stone-800 bg-[#0F2860] text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database size={18} className="text-amber-400 font-bold" />
                  <h4 className="font-serif font-bold text-base">Cópia de Segurança & Sincronização</h4>
                </div>
                <button 
                  onClick={() => setShowBackupModal(false)}
                  className="bg-white/10 hover:bg-white/20 text-white rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer"
                >
                  Fechar
                </button>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto space-y-5 text-xs text-justify leading-relaxed animate-fade-in">
                <p className="text-stone-500 dark:text-stone-400">
                  Como seus dados (<strong>Planilha de Reparações</strong>, <strong>Caderno de Partilhas</strong> e <strong>Favoritos</strong>) de estudo são armazenados localmente no seu navegador para manter total privacidade, use as opções abaixo para cirar cópias de segurança ou de migrar suas informações se trocar de navegador, computador ou celular!
                </p>

                {/* Export Column */}
                <div className="p-4 bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 rounded-lg space-y-3">
                  <h5 className="font-bold text-[#0F2860] dark:text-amber-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                    <Download size={13} /> Opção 1: Salvar e Exportar Progresso
                  </h5>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                    Gere uma cópia completa contendo todas as pessoas prejudicadas registradas e respostas do diário preparadas sob o seu perfil.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={handleExportBackupFile}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0F2860] hover:bg-[#1A3E8B] text-white font-bold rounded-lg text-xs cursor-pointer transition-colors shadow-3xs"
                    >
                      <Download size={12} />
                      Baixar Arquivo de Backup (.json)
                    </button>

                    <button
                      onClick={handleCopyRawBackupText}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-stone-200 hover:bg-stone-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-bold rounded-lg text-xs cursor-pointer transition-colors"
                    >
                      {copiedBackup ? (
                        <>
                          <Check size={12} className="text-emerald-600 animate-bounce" />
                          Código Copiado!
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          Copiar Código de Backup (Texto)
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Import Column */}
                <div className="p-4 bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800 rounded-lg space-y-4">
                  <h5 className="font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                    <Upload size={13} /> Opção 2: Importar e Carregar Progresso
                  </h5>

                  {/* Sub-option A: File Import */}
                  <div className="space-y-1.5 border-b border-stone-200 dark:border-stone-750 pb-3.5">
                    <span className="block font-semibold text-stone-700 dark:text-stone-300 text-[11px]">Método A: Carregar Arquivo de Backup</span>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Escolha o arquivo <strong>.json</strong> baixado anteriormente em outro dispositivo.
                    </p>
                    <div className="pt-1">
                      <label 
                        htmlFor="backup-file-upload" 
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-3xs dark:bg-amber-950 dark:border-amber-800 dark:text-amber-200"
                      >
                        <Upload size={12} />
                        Selecionar Arquivo de Backup...
                      </label>
                      <input 
                        id="backup-file-upload"
                        type="file" 
                        accept=".json,application/json,text/plain"
                        onChange={handleImportBackupFile}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Sub-option B: Quick Paste Code */}
                  <div className="space-y-2">
                    <span className="block font-semibold text-stone-700 dark:text-stone-300 text-[11px]">Método B: Restaurar via Código Copiado</span>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Cole a chave/código de backup (texto codificado grande copiado em outro navegador/dispositivo) na caixa abaixo:
                    </p>
                    <textarea
                      rows={3}
                      placeholder="Cole aqui o seu código copiado anteriormente..."
                      value={backupTextarea}
                      onChange={(e) => setBackupTextarea(e.target.value)}
                      className="w-full bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-750 p-2 rounded text-[10px] font-mono leading-relaxed text-stone-800 dark:text-stone-100 focus:outline-none focus:border-[#0F2860]"
                    />
                    <button
                      onClick={handleImportRawText}
                      disabled={!backupTextarea.trim()}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Check size={12} />
                      Restaurar de Código de Texto
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
