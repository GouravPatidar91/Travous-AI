'use client';
import { useState, useEffect, useRef, useCallback } from 'react';

const SYMPTOM_KEYWORDS = [
  'headache', 'fever', 'cold', 'cough', 'sore throat', 'throat pain',
  'chest pain', 'stomach pain', 'nausea', 'vomiting', 'diarrhea',
  'dizziness', 'fatigue', 'weakness', 'body ache', 'back pain',
  'joint pain', 'rash', 'itching', 'swelling', 'breathlessness',
  'shortness of breath', 'runny nose', 'sneezing', 'ear pain',
  'eye pain', 'blurred vision', 'loss of appetite', 'insomnia',
  'anxiety', 'depression', 'constipation', 'acidity', 'heartburn',
  'high blood pressure', 'low blood pressure', 'diabetes', 'dengue',
  'malaria', 'typhoid', 'infection', 'inflammation', 'allergy',
];

export default function LiveTranscript({ isActive }: { isActive: boolean }) {
  const [transcripts, setTranscripts] = useState<string[]>([]);
  const [interimText, setInterimText] = useState<string>('');
  const [isListening, setIsListening] = useState(false);

  // Ref tracks live active state — avoids stale closures in callbacks
  const isActiveRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts, interimText]);

  const processAndSend = useCallback(async (transcriptText: string) => {
    const lowerText = transcriptText.toLowerCase();
    const detectedSymptoms = SYMPTOM_KEYWORDS.filter(sym => lowerText.includes(sym));

    // Always push what the user said
    setTranscripts(prev => [...prev, `[You]: ${transcriptText}`]);

    if (detectedSymptoms.length > 0) {
      setTranscripts(prev => [
        ...prev,
        `[System]: Symptoms noted — ${detectedSymptoms.join(', ')}`,
      ]);
    }

    // Determine intent
    let detectedIntent = 'NONE';
    if (
      /(book|schedule|make|need|want|get|appointment|doctor)/i.test(transcriptText) &&
      !/(remind|medicine)/i.test(transcriptText)
    ) {
      detectedIntent = 'BOOK_DOCTOR';
      setTimeout(
        () =>
          setTranscripts(prev => [
            ...prev,
            `[AI]: Booking initiated. Your confirmation and health advisory will be emailed shortly.`,
          ]),
        1500
      );
    } else if (/(set|make|remind|medicine|pill)/i.test(transcriptText)) {
      detectedIntent = 'MEDICINE_REMINDER';
      setTimeout(
        () =>
          setTranscripts(prev => [
            ...prev,
            `[AI]: Understood. I'm setting your medicine reminder now.`,
          ]),
        1500
      );
    }

    // Fire to backend
    try {
      await fetch('/api/tavus-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'transcript',
          text: transcriptText,
          intent: detectedIntent,
          symptoms: detectedSymptoms,
        }),
      });
    } catch (err) {
      console.error('[LiveTranscript] Webhook trigger failed:', err);
    }
  }, []);

  const stopRecognition = useCallback(() => {
    isActiveRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimText('');
  }, []);

  const startRecognition = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setTranscripts(['⚠️ Speech recognition is not supported. Please use Chrome or Edge.']);
      return;
    }

    // Don't double-start
    if (recognitionRef.current) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // Optimized for Indian English

    recognition.onresult = async (event: any) => {
      let finalChunk = '';
      let interimChunk = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalChunk += event.results[i][0].transcript;
        } else {
          interimChunk += event.results[i][0].transcript;
        }
      }

      setInterimText(interimChunk);

      if (finalChunk.trim().length > 0) {
        setInterimText('');
        await processAndSend(finalChunk.trim());
      }
    };

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      // Only auto-restart if we are still supposed to be active
      // Uses the ref — NOT the stale closure — to check current state
      if (isActiveRef.current) {
        try { recognition.start(); } catch {}
      } else {
        setIsListening(false);
      }
    };

    recognition.onerror = (event: any) => {
      // 'no-speech' is harmless — the browser paused briefly
      if (event.error === 'no-speech') return;
      console.error('[LiveTranscript] STT error:', event.error);
    };

    recognitionRef.current = recognition;
    isActiveRef.current = true;
    recognition.start();
  }, [processAndSend]);

  // React to isActive prop changes
  useEffect(() => {
    if (isActive) {
      startRecognition();
    } else {
      stopRecognition();
    }

    // Cleanup when component unmounts
    return () => {
      stopRecognition();
    };
  }, [isActive, startRecognition, stopRecognition]);

  return (
    <div className="w-full bg-[#0c0f1a] rounded-2xl border border-white/[0.07] overflow-hidden" style={{ minHeight: '280px' }}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/[0.05] flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isListening ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-xs text-emerald-400 uppercase tracking-wider">Listening</span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-gray-600" />
              <span className="text-xs text-gray-600 uppercase tracking-wider">
                {isActive ? 'Initialising...' : 'Inactive — start a consultation first'}
              </span>
            </>
          )}
        </div>
        {transcripts.length > 0 && (
          <button
            onClick={() => setTranscripts([])}
            className="text-xs text-gray-700 hover:text-gray-500 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Transcript Feed */}
      <div ref={scrollRef} className="p-4 space-y-2 overflow-y-auto" style={{ maxHeight: '260px' }}>
        {transcripts.length === 0 && !interimText ? (
          <p className="text-gray-600 italic text-sm pt-2">
            {isActive ? 'Start speaking...' : 'Waiting for consultation to begin...'}
          </p>
        ) : (
          <>
            {transcripts.map((text, i) => {
              const isAI = text.startsWith('[AI]:');
              const isSystem = text.startsWith('[System]:');
              const isUser = text.startsWith('[You]:');
              return (
                <div
                  key={`msg-${i}`}
                  className={`px-3 py-2 rounded-lg text-xs leading-relaxed ${
                    isAI
                      ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-300'
                      : isSystem
                      ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                      : isUser
                      ? 'bg-white/[0.04] text-gray-300'
                      : 'text-gray-500'
                  }`}
                >
                  {text}
                </div>
              );
            })}
            {interimText && (
              <div className="px-3 py-2 rounded-lg border border-dashed border-white/10 text-gray-600 text-xs animate-pulse">
                {interimText}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
