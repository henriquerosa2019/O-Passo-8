/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TRADITION_EIGHT_SECTIONS } from './data';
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

interface ParsedBackupData {
  inventory?: any[];
  reflections?: { [key: string]: string };
  bookmarks?: { [key: string]: boolean };
}

function parseAnyInput(text: string): ParsedBackupData {
  const trimmed = text.trim();
  
  // 1. Try default JSON parsing first
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && (parsed.app === "aa_tradition8_study" || parsed.inventory || parsed.reflections || parsed.bookmarks)) {
        return {
          inventory: parsed.inventory,
          reflections: parsed.reflections,
          bookmarks: parsed.bookmarks
        };
      }
    } catch (e) {
      // JSON syntax error, let's fallback to TXT report parsing
    }
  }

  // 1.2. Try Base64 encoded JSON parsing (from "Copiar Código de Backup")
  try {
    const decoded = decodeURIComponent(escape(atob(trimmed)));
    if (decoded.startsWith('{')) {
      const parsed = JSON.parse(decoded);
      if (parsed && (parsed.app === "aa_tradition8_study" || parsed.inventory || parsed.reflections || parsed.bookmarks)) {
        return {
          inventory: parsed.inventory,
          reflections: parsed.reflections,
          bookmarks: parsed.bookmarks
        };
      }
    }
  } catch (e) {
    // Not a base64 json, continue to TXT report parsing
  }

  // 2. Try parsing human-readable .txt report
  const parsedData: ParsedBackupData = {};

  // Check if it's the reflections report
  if (trimmed.includes("CADERNO DE REFLEXÕES")) {
    const reflections: { [key: string]: string } = {};
    const lines = trimmed.split(/\r?\n/);
    let currentSectionId = "";
    let insideContent = false;
    let contentLines: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Check for chapter title line, e.g. "1. CAPÍTULO: Resumo de Reparação..."
      const chapMatch = line.match(/^\s*(\d+)\.\s+CAPÍTULO:\s+(.*)$/i);
      if (chapMatch) {
        // If we were already in a section, save it before starting a new one
        if (currentSectionId && contentLines.length > 0) {
          const cleanContent = contentLines.map(cl => {
            if (cl.startsWith("   ")) return cl.substring(3);
            return cl.trim();
          }).join("\n").trim();
          if (cleanContent) {
            reflections[currentSectionId] = cleanContent;
          }
        }

        const title = chapMatch[2].trim();
        const found = TRADITION_EIGHT_SECTIONS.find(s => s.title.toLowerCase() === title.toLowerCase());
        if (found) {
          currentSectionId = found.id;
        } else {
          const idx = parseInt(chapMatch[1]) - 1;
          const foundAlternative = TRADITION_EIGHT_SECTIONS[idx];
          if (foundAlternative) {
            currentSectionId = foundAlternative.id;
          }
        }
        insideContent = false;
        contentLines = [];
        continue;
      }

      if (currentSectionId) {
        if (line.includes("--------------------------------------------")) {
          if (!insideContent) {
            insideContent = true;
          } else {
            // Ending delimiter
            insideContent = false;
            const cleanContent = contentLines.map(cl => {
              if (cl.startsWith("   ")) return cl.substring(3);
              return cl.trim();
            }).join("\n").trim();
            if (cleanContent) {
              reflections[currentSectionId] = cleanContent;
            }
            currentSectionId = "";
            contentLines = [];
          }
          continue;
        }

        if (insideContent) {
          contentLines.push(line);
        }
      }
    }

    // Capture the last one if block wasn't closed properly
    if (currentSectionId && contentLines.length > 0) {
      const cleanContent = contentLines.map(cl => {
        if (cl.startsWith("   ")) return cl.substring(3);
        return cl.trim();
      }).join("\n").trim();
      if (cleanContent) {
        reflections[currentSectionId] = cleanContent;
      }
    }

    if (Object.keys(reflections).length > 0) {
      parsedData.reflections = reflections;
    }
  }

  // Check if it's the inventory/relations report
  if (trimmed.includes("RELAÇÃO DE REPARAÇÕES")) {
    const inventory: any[] = [];
    // Split by the pattern: any number of lines followed by a line starting with a number and ". PESSOA: "
    const sections = trimmed.split(/\r?\n(?=\s*\d+\.\s+PESSOA:)/);

    sections.forEach((chunk, sIdx) => {
      const lines = chunk.split(/\r?\n/);
      let person = "";
      let harmType = "emotional";
      let damageDescription = "";
      let willingnessLevel = 3;
      let status = "pendente";
      let notes = "";
      let dateCreated = new Date().toLocaleDateString('pt-BR');

      lines.forEach(line => {
        const lowerLine = line.toLowerCase();
        
        // Match name
        const personMatch = line.match(/^\s*\d*\.?\s*PESSOA:\s*(.*)$/i);
        if (personMatch) {
          person = personMatch[1].trim();
        } else if (lowerLine.includes("categoria do dano:")) {
          const val = line.split(/categoria do dano:/i)[1]?.trim().toUpperCase() || "";
          if (val.includes("EMOCIONAL")) harmType = "emotional";
          else if (val.includes("MENTAL")) harmType = "mental";
          else if (val.includes("ESPIRITUAL")) harmType = "spiritual";
          else if (val.includes("FÍSICO") || val.includes("FINANCEIRO") || val.includes("PHYSICAL")) harmType = "physical";
          else if (val.includes("VÁRIOS") || val.includes("MISTO")) harmType = "various";
        } else if (lowerLine.includes("descrição do dano:")) {
          const val = line.split(/descrição do dano:/i)[1]?.trim() || "";
          if (val !== "Não informada") {
            damageDescription = val;
          }
        } else if (lowerLine.includes("nível de disposição:")) {
          const val = line.split(/nível de disposição:/i)[1]?.trim() || "";
          const match = val.match(/\((\d+)\/5\)/);
          if (match) {
            willingnessLevel = parseInt(match[1]);
          } else {
            const stars = (val.match(/★/g) || []).length;
            if (stars > 0) willingnessLevel = stars;
          }
        } else if (lowerLine.includes("status da disposição:") || lowerLine.includes("situação:")) {
          const val = line.split(/status da disposição:|situação:/i)[1]?.trim().toUpperCase() || "";
          if (val.includes("REPARADO")) status = "reparado";
          else if (val.includes("DISPOSTO") || val.includes("PARCIAL")) status = "parcial";
          else if (val.includes("ESBOÇADO") || val.includes("PROGRESSO") || val.includes("PLAN")) status = "em_progresso";
          else status = "pendente";
        } else if (lowerLine.includes("notas de ação:")) {
          notes = line.split(/notas de ação:/i)[1]?.trim() || "";
        } else if (lowerLine.includes("data de inclusão:")) {
          dateCreated = line.split(/data de inclusão:/i)[1]?.trim() || new Date().toLocaleDateString('pt-BR');
        }
      });

      if (person) {
        inventory.push({
          id: `item-${Date.now()}-${sIdx}-${Math.random().toString(36).substring(2, 6)}`,
          person,
          harmType,
          damageDescription,
          willingnessLevel,
          status,
          notes,
          dateCreated
        });
      }
    });

    if (inventory.length > 0) {
      parsedData.inventory = inventory;
    }
  }

  if (parsedData.reflections || parsedData.inventory) {
    return parsedData;
  }

  throw new Error("Formato não reconhecido como JSON ou Relatório de Estudo compatível.");
}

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
      app: "aa_tradition8_study",
      timestamp: new Date().toISOString(),
      inventory: JSON.parse(localStorage.getItem('aa_tradition8_inventory') || '[]'),
      reflections: JSON.parse(localStorage.getItem('aa_tradition8_reflections') || '{}'),
      bookmarks: JSON.parse(localStorage.getItem('aa_tradition8_bookmarks') || '{}'),
    };
  };

  const handleExportBackupFile = () => {
    const data = getBackupDataObject();
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AA_Oitava_Tradicao_Completa_Backup_${new Date().toISOString().split('T')[0]}.json`;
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
        const parsed = parseAnyInput(text);
        const isFromTextReport = !text.trim().startsWith("{");
        
        let confirmMsg = "Deseja mesmo importar este backup? Seus dados atuais e respostas neste dispositivo serão substituídos de forma definitiva.";
        if (isFromTextReport) {
          confirmMsg = "💡 IDENTIFICAMOS UM RELATÓRIO EM TEXTO (.TXT)!\n\nConseguimos processar e recuperar seus dados diretamente deste arquivo de leitura física.\n\nDeseja mesmo importar estes dados? Seus registros e respostas atuais no navegador serão totalmente substituídos.";
        }

        if (window.confirm(confirmMsg)) {
          if (parsed.inventory) localStorage.setItem('aa_tradition8_inventory', JSON.stringify(parsed.inventory));
          if (parsed.reflections) localStorage.setItem('aa_tradition8_reflections', JSON.stringify(parsed.reflections));
          if (parsed.bookmarks) {
            localStorage.setItem('aa_tradition8_bookmarks', JSON.stringify(parsed.bookmarks));
            setBookmarks(parsed.bookmarks);
          }
          setImportTrigger(prev => prev + 1);
          
          if (isFromTextReport) {
            alert("✅ CADERNO E RELATÓRIO EXTRAÍDOS COM SUCESSO!\n\nSeus dados foram recuperados a partir do relatório de texto. Seus registros anteriores e diários já estão carregados no painel!");
          } else {
            alert("✅ IMPORTAÇÃO REALIZADA COM ÊXITO!\n\nSeu arquivo de backup foi restaurado com sucesso neste dispositivo. Todos os seus registros da Planilha e as respostas do Diário estão prontos!");
          }
          setShowBackupModal(false);
        }
      } catch (err: any) {
        console.warn("Expected backup import syntax parse error handled gracefully:", err);
        const errMsg = err?.message || "";
        alert(`⚠️ ARQUIVO INCOMPATÍVEL:\n\nNão foi possível ler as informações deste arquivo.\n\nCertifique-se de selecionar o arquivo '.json' de backup oficial ou o arquivo de relatório '.txt' exportado por este aplicativo.`);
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
      const parsed = parseAnyInput(cleaned);
      const isFromTextReport = !cleaned.startsWith("{") && !(() => {
        try {
          const decoded = decodeURIComponent(escape(atob(cleaned)));
          return decoded.startsWith("{");
        } catch(e) { return false; }
      })();

      let confirmMsg = "Deseja mesmo restaurar este backup por código? Todas os dados atuais no seu navegador serão sobrescritos.";
      if (isFromTextReport) {
        confirmMsg = "💡 IDENTIFICAMOS UM RELATÓRIO EM TEXTO COPIADO!\n\nConseguimos processar e extrair seus dados do texto colado.\n\nDeseja restaurar esse progresso substituindo os registros atuais do seu navegador?";
      }

      if (window.confirm(confirmMsg)) {
        if (parsed.inventory) localStorage.setItem('aa_tradition8_inventory', JSON.stringify(parsed.inventory));
        if (parsed.reflections) localStorage.setItem('aa_tradition8_reflections', JSON.stringify(parsed.reflections));
        if (parsed.bookmarks) {
          localStorage.setItem('aa_tradition8_bookmarks', JSON.stringify(parsed.bookmarks));
          setBookmarks(parsed.bookmarks);
        }
        setImportTrigger(prev => prev + 1);
        setBackupTextarea('');
        
        if (isFromTextReport) {
          alert("✅ CADERNO E RELATÓRIO EXTRAÍDOS COM SUCESSO!\n\nSeus dados foram recuperados a partir do relatório de texto. Seus registros anteriores e diários já estão carregados no painel!");
        } else {
          alert("✅ IMPORTAÇÃO REALIZADA COM ÊXITO!\n\nSeu progresso da Planilha e as partilhas do Diário foram importados com sucesso a partir do código!");
        }
        setShowBackupModal(false);
      }
    } catch (e: any) {
      console.warn("Expected raw text import parse error handled gracefully:", e);
      alert("⚠️ CÓDIGO OU TEXTO INCOMPATÍVEL:\n\nO texto colado não pôde ser interpretado. Certifique-se de que copiou o código de backup ou o relatório formatado de forma completa e tente novamente.");
    }
  };

  // Load bookmarks & theme configuration from local storage
  useEffect(() => {
    const savedBookmarks = localStorage.getItem('aa_tradition8_bookmarks');
    if (savedBookmarks) {
      try {
        setBookmarks(JSON.parse(savedBookmarks));
      } catch (e) {
        console.error("Error reading tradition 8 bookmarks", e);
      }
    }

    const savedTheme = localStorage.getItem('aa_tradition8_theme');
    if (savedTheme && (savedTheme === 'sepia' || savedTheme === 'dark' || savedTheme === 'light')) {
      setTheme(savedTheme);
    }

    const savedFontSize = localStorage.getItem('aa_tradition8_fontsize');
    if (savedFontSize && (savedFontSize === 'base' || savedFontSize === 'lg' || savedFontSize === 'xl' || savedFontSize === '2xl')) {
      setFontSize(savedFontSize as any);
    }
  }, []);

  // Save layout configurations on changes
  useEffect(() => {
    localStorage.setItem('aa_tradition8_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('aa_tradition8_fontsize', fontSize);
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

    TRADITION_EIGHT_SECTIONS.forEach((sec, sIdx) => {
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
    if (target >= 0 && target < TRADITION_EIGHT_SECTIONS.length) {
      setCurrentIdx(target);
    }
  };

  const handleToggleBookmark = (paragraphId: string) => {
    const updated = { ...bookmarks, [paragraphId]: !bookmarks[paragraphId] };
    setBookmarks(updated);
    localStorage.setItem('aa_tradition8_bookmarks', JSON.stringify(updated));
  };

  const formatTimer = (totalSecs: number) => {
    const hours = Math.floor(totalSecs / 3600);
    const minutes = Math.floor((totalSecs % 3600) / 60);
    const seconds = totalSecs % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const activeSection = TRADITION_EIGHT_SECTIONS[currentIdx];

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
          <h1>OITAVA TRADIÇÃO</h1>
          <div className="step-subtitle">
            “Alcoólicos Anônimos deverá manter-se sempre não-profissional, embora nossos centros de serviços possam contratar funcionários especializados.”
          </div>
        </header>

        {/* PROGRESS BAR */}
        <div className="progress-container">
          <div 
            className="progress-bar" 
            style={{ width: `${((currentIdx + 1) / TRADITION_EIGHT_SECTIONS.length) * 100}%` }}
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
                  {TRADITION_EIGHT_SECTIONS.map((sec, idx) => (
                    <option key={sec.id} value={idx}>
                      {idx + 1}. {sec.title}
                    </option>
                  ))}
                </select>
                <span className="page-indicator dark:bg-stone-800 dark:border-stone-700 dark:text-stone-200">
                  {currentIdx + 1} / {TRADITION_EIGHT_SECTIONS.length}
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
                <Search size={14} /> Localizador de Termos na Oitava Tradição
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
              placeholder="Digite termos para busca instantânea (ex: 'auto-suficiência', 'doação', 'sacola', 'financeiro')..."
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
                  sections={TRADITION_EIGHT_SECTIONS}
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
                  OITAVA TRADIÇÃO — TEXTO NA ÍNTEGRA
                </h2>
                <div className="divider-separator">◆ ◆ ◆</div>
              </div>

              <div className="space-y-12">
                {TRADITION_EIGHT_SECTIONS.map((sec, idx) => (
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
              disabled={currentIdx === TRADITION_EIGHT_SECTIONS.length - 1}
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
            “Alcoólicos Anônimos deverá manter-se sempre não-profissional, embora nossos centros de serviços possam contratar funcionários especializados.”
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
