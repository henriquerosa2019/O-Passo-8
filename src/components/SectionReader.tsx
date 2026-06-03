/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { StudySection } from '../types';
import { Volume2, VolumeX, Bookmark, BookOpen, Sparkles, AlertCircle, Quote, Volume1, Play, Pause, Square } from 'lucide-react';
import { motion } from 'motion/react';

interface SectionReaderProps {
  section: StudySection;
  fontSizeClass: 'text-base' | 'text-lg' | 'text-xl' | 'text-2xl';
  bookmarks: { [key: string]: boolean };
  onToggleBookmark: (paragraphId: string) => void;
}

export default function SectionReader({ 
  section, 
  fontSizeClass, 
  bookmarks, 
  onToggleBookmark 
}: SectionReaderProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voiceRate, setVoiceRate] = useState(1.0);
  const [currentSpeechIndex, setCurrentSpeechIndex] = useState<number | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      stopSpeech();
    };
  }, []);

  // Stop speech synthesis if section changes
  useEffect(() => {
    stopSpeech();
  }, [section.id]);

  const stopSpeech = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentSpeechIndex(null);
  };

  const togglePlayPauseSpeech = () => {
    if (!synthRef.current) {
      alert("A síntese de voz não é suportada por este navegador.");
      return;
    }

    if (isPlaying) {
      if (isPaused) {
        synthRef.current.resume();
        setIsPaused(false);
      } else {
        synthRef.current.pause();
        setIsPaused(true);
      }
    } else {
      playAllParagraphs();
    }
  };

  const playAllParagraphs = () => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    // Core portuguese transcription
    const textToRead = `${section.title}. ${section.subtitle || ''}. ${section.paragraphs.join('. ')}`;
    const utterance = new SpeechSynthesisUtterance(textToRead);
    
    // Choose Brazilian voice if possible
    const voices = synthRef.current.getVoices();
    const ptVoice = voices.find(voice => voice.lang.startsWith('pt'));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }
    utterance.lang = 'pt-BR';
    utterance.rate = voiceRate;

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentSpeechIndex(null);
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentSpeechIndex(null);
    };

    utteranceRef.current = utterance;
    synthRef.current.speak(utterance);
  };

  return (
    <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-5 md:p-8 shadow-xs flex-grow">
      {/* Header element for section */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6 border-b border-stone-100 pb-4">
        <div>
          <span className="text-[10px] bg-[#0F2860] text-[#F8F5EE] tracking-widest font-extrabold px-3 py-1 rounded-full uppercase">
            Capítulo de Estudo
          </span>
          <h2 className="font-serif text-3xl font-bold text-[#0F2860] mt-2 leading-tight">
            {section.title}
          </h2>
          {section.subtitle && (
            <p className="font-serif italic text-base text-stone-500 mt-1">
              {section.subtitle}
            </p>
          )}
        </div>

        {/* Audio control widget */}
        <div className="flex items-center gap-2 bg-stone-100/80 border border-stone-200/50 p-1.5 rounded-xl">
          <span className="text-[10px] text-stone-500 font-bold px-2">AUDIOGUIA:</span>
          
          <button
            onClick={togglePlayPauseSpeech}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isPlaying && !isPaused
                ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' 
                : 'bg-white hover:bg-stone-50 text-[#0F2860]'
            }`}
            title={isPlaying ? (isPaused ? "Retomar áudio" : "Pausar áudio") : "Ouvir esta seção por voz"}
          >
            {isPlaying && !isPaused ? <Pause size={14} /> : <Play size={14} />}
          </button>

          {isPlaying && (
            <button
              onClick={stopSpeech}
              className="p-2 rounded-lg bg-white hover:bg-stone-100 text-rose-600 transition-colors cursor-pointer"
              title="Para leitura"
            >
              <Square size={14} fill="currentColor" />
            </button>
          )}

          <div className="flex items-center gap-1.5 px-2">
            <span className="text-[9px] text-stone-500 font-bold">VEL:</span>
            <select
              value={voiceRate}
              onChange={(e) => {
                const newRate = parseFloat(e.target.value);
                setVoiceRate(newRate);
                if (isPlaying) {
                  // restart speech with new velocity
                  setTimeout(() => playAllParagraphs(), 100);
                }
              }}
              className="text-[10px] bg-white border border-stone-200 rounded p-1 font-bold text-stone-700 focus:outline-none cursor-pointer"
            >
              <option value="0.8">0.8x</option>
              <option value="1.0">1.0x</option>
              <option value="1.2">1.2x</option>
              <option value="1.5">1.5x</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Text Content */}
      <div className={`space-y-6 ${fontSizeClass} text-stone-800 leading-relaxed text-justify font-sans`}>
        {section.paragraphs.map((para, idx) => {
          const paraId = `${section.id}-p-${idx}`;
          const isHighlighted = !!bookmarks[paraId];

          return (
            <div 
              key={idx}
              className={`relative group p-3.5 rounded-lg transition-all duration-300 ${
                isHighlighted 
                  ? 'bg-amber-50/70 border-l-4 border-amber-500 shadow-3xs' 
                  : 'hover:bg-stone-50/50 border-l-4 border-transparent'
              }`}
            >
              <p className="inline-block w-full">
                {para.startsWith("“") && para.endsWith("”") ? (
                  <span className="font-serif italic font-medium text-[#0F2860] hover:text-[#1A3E8B] transition-colors">
                    {para}
                  </span>
                ) : (
                  para
                )}
              </p>

              {/* Bookmark overlay badge action */}
              <button
                onClick={() => onToggleBookmark(paraId)}
                className={`absolute top-2 right-2 p-1.5 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer shadow-xs ${
                  isHighlighted 
                    ? 'bg-amber-100 text-amber-700 opacity-100' 
                    : 'bg-white text-stone-400 hover:text-[#0F2860] hover:bg-stone-100'
                }`}
                title="Destacar / Marcar este parágrafo"
              >
                <Bookmark size={12} className={isHighlighted ? "fill-amber-500 text-amber-500" : ""} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Structured Callout Element (For Quote of Step 8) */}
      {section.highlightQuote && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="my-8 p-6 bg-white border border-stone-200 border-l-4 border-[#C8971A] rounded-r-xl shadow-3xs relative overflow-hidden"
        >
          <div className="absolute top-2 right-4 text-stone-100 pointer-events-none">
            <Quote size={80} className="opacity-15 rotate-180" />
          </div>
          <p className="font-serif font-semibold italic text-lg md:text-xl text-[#0F2860] relative z-10 leading-snug">
            “{section.highlightQuote}”
          </p>
          <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider block mt-2.5">
            Reflexão do Capitulo
          </span>
        </motion.div>
      )}

      {/* Key Takeaways block */}
      {section.keyTakeaways && section.keyTakeaways.length > 0 && (
        <div className="mt-8 bg-stone-50/50 border border-stone-200/60 p-5 rounded-xl">
          <h4 className="text-xs font-bold text-[#0F2860] uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <Sparkles className="text-amber-500" size={14} />
            Pontos de Relevância Literária:
          </h4>
          <ul className="text-xs text-stone-600 space-y-2.5">
            {section.keyTakeaways.map((takeaway, tIdx) => (
              <li key={tIdx} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 bg-[#C8971A] rounded-full mt-1.5 flex-shrink-0" />
                <span className="leading-relaxed">{takeaway}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
