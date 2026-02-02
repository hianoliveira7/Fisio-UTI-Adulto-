
import React, { useState, useEffect, useRef, useCallback } from 'react';

interface Props {
  greeting?: string;
  inHero?: boolean;
  bubblePosition?: 'left' | 'top';
  shortMode?: boolean; 
  showBubble?: boolean; 
}

type EyeExpression = 'normal' | 'happy' | 'wink' | 'surprised';

const CLINICAL_PHRASES = [
  "Assistente clínico ativo. Em que posso ajudar? 🤖",
  "Parâmetros ventilatórios checados hoje? Segurança em foco. 🩺",
  "Higienização das mãos é a primeira barreira contra infecção. 🧼",
  "Mobilização precoce reduz o tempo de internação em até 20%. ⚡",
  "Atenção aos critérios de desmame ventilatório. 📋",
  "Cálculos de mecânica respiratória prontos para uso. 🧮",
  "Protocolos de extubação atualizados no sistema. ✨",
  "Monitorização constante evita eventos adversos. ⚠️",
  "Lembre-se de registrar a pressão de cuff a cada turno. 🛌",
  "Round multiprofissional agendado para as 09h. 📋",
  "Ventilação protetora salva vidas. Confira o VC ideal. 💨"
];

const SHORT_PHRASES = [
  "Pronto.",
  "Ativo.",
  "Em espera...",
  "Olá, colega.",
  "Sistema OK.",
  "Aguardando dados."
];

const FisioBot: React.FC<Props> = ({ 
  greeting, 
  inHero = false, 
  bubblePosition = 'left', 
  shortMode = false,
  showBubble = true 
}) => {
  const phraseList = shortMode ? SHORT_PHRASES : CLINICAL_PHRASES;

  const [targetMessage, setTargetMessage] = useState<string>(() => {
    return greeting && greeting.length > 0 ? greeting : phraseList[0];
  });
  
  const [displayedText, setDisplayedText] = useState('');
  const [eyeState, setEyeState] = useState<EyeExpression>('normal');
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rotationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    setDisplayedText('');
    
    const msg = String(targetMessage || "");
    if (!msg) return;

    let idx = 0;
    typingTimerRef.current = setInterval(() => {
      if (idx < msg.length) {
        const char = msg[idx];
        if (char !== undefined) {
          setDisplayedText(prev => prev + char);
          idx++;
        } else {
          clearInterval(typingTimerRef.current!);
        }
      } else {
        clearInterval(typingTimerRef.current!);
      }
    }, 40);

    return () => { if (typingTimerRef.current) clearInterval(typingTimerRef.current); };
  }, [targetMessage]);

  const rotatePhrase = useCallback(() => {
    setTargetMessage(prev => {
      const others = phraseList.filter(p => p !== prev);
      return others[Math.floor(Math.random() * others.length)];
    });
  }, [phraseList]);

  useEffect(() => {
    rotationTimerRef.current = setInterval(rotatePhrase, 15000);
    return () => { if (rotationTimerRef.current) clearInterval(rotationTimerRef.current); };
  }, [rotatePhrase]);

  const handleAction = (type: 'hover' | 'click') => {
    if (type === 'hover') {
      setEyeState(['happy', 'surprised'][Math.floor(Math.random() * 2)] as EyeExpression);
    } else {
      setEyeState('wink');
      rotatePhrase();
    }
  };

  const renderEyes = () => {
    const baseClass = "bg-emerald-400 rounded-full shadow-[0_0_15px_rgba(52,211,153,0.8)] transition-all duration-300";
    if (eyeState === 'happy') return (
      <><div className="w-8 h-3 border-t-4 border-emerald-400 rounded-full mt-4"></div><div className="w-8 h-3 border-t-4 border-emerald-400 rounded-full mt-4"></div></>
    );
    if (eyeState === 'wink') return (
      <><div className={`w-6 h-10 ${baseClass}`}></div><div className="w-8 h-2 bg-emerald-400 mt-6 rounded-full"></div></>
    );
    if (eyeState === 'surprised') return (
      <><div className={`w-10 h-10 ${baseClass} scale-110`}></div><div className={`w-10 h-10 ${baseClass} scale-110`}></div></>
    );
    return (
      <><div className={`w-6 h-10 ${baseClass} opacity-80`}></div><div className={`w-6 h-10 ${baseClass} opacity-80`}></div></>
    );
  };

  return (
    <div 
      className={`relative group cursor-pointer select-none transition-transform duration-500 flex ${bubblePosition === 'top' ? 'flex-col items-center' : 'items-center'} ${inHero ? 'scale-100' : 'scale-90'}`}
      onClick={() => handleAction('click')}
      onMouseEnter={() => handleAction('hover')}
      onMouseLeave={() => setEyeState('normal')}
    >
      {showBubble && (
        <div className={`
          absolute z-50 transition-all duration-500 bg-slate-900 border border-slate-700 px-5 py-3 rounded-2xl shadow-2xl min-w-[150px] max-w-[220px]
          ${bubblePosition === 'top' 
            ? 'bottom-full mb-6 left-1/2 -translate-x-1/2' 
            : 'right-full mr-8 top-1/2 -translate-y-1/2'}
        `}>
          <p className="font-bold text-white font-sans text-center leading-relaxed text-[12px]">
            {displayedText || "..."}
            <span className="inline-block w-1 h-3 bg-emerald-500 ml-1 animate-pulse"></span>
          </p>
          <div className={`absolute w-3 h-3 bg-slate-900 border-r border-b border-slate-700 rotate-45 
            ${bubblePosition === 'top' ? '-bottom-1.5 left-1/2 -translate-x-1/2' : '-right-1.5 top-1/2 -translate-y-1/2'}`}>
          </div>
        </div>
      )}

      <div className={`relative ${inHero ? 'w-28 h-28' : 'w-24 h-24'} animate-float transition-transform duration-500 group-hover:scale-105 z-20`}>
        <div className="absolute inset-0 bg-slate-800 dark:bg-slate-950 rounded-2xl shadow-xl border-2 border-slate-700 overflow-hidden">
          <div className="absolute inset-2 bg-slate-900 rounded-xl flex flex-col items-center justify-center overflow-hidden border border-slate-800">
            <div className="flex gap-4 items-center justify-center w-full h-8">{renderEyes()}</div>
            <div className={`absolute bottom-3 w-6 h-2 border-b-2 border-emerald-400 rounded-full opacity-30 transition-all duration-300 ${eyeState === 'surprised' ? 'scale-150 mb-1' : ''}`}></div>
          </div>
        </div>
        <div className="absolute top-8 -left-1 w-2 h-8 bg-slate-700 rounded-l-md border-l border-white/5"></div>
        <div className="absolute top-8 -right-1 w-2 h-8 bg-slate-700 rounded-r-md border-r border-white/5"></div>
      </div>
    </div>
  );
};

export default FisioBot;
