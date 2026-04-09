'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabaseClient';
import LiveTranscript from '@/components/LiveTranscript';
import { Conversation } from '@/components/cvi/components/conversation';

export default function TriagePage() {
  const [conversationUrl, setConversationUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string>('');
  const router = useRouter();

  useEffect(() => {
    supabaseBrowser.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push('/');
      } else {
        setAuthLoading(false);
        setUserEmail(session.user?.email || '');
      }
    });
  }, [router]);

  const handleSignOut = async () => {
    await supabaseBrowser.auth.signOut();
    router.push('/');
  };

  const startConversation = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/tavus-session', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start session');
      setConversationUrl(data.conversation_url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Receives native Tavus user utterances from the Daily.co WebRTC
   * data channel — no browser mic needed.
   */
  const handleNativeUtterance = async (text: string) => {
    console.log(`[TriagePage] Native Tavus utterance: "${text}"`);

    // Symptom keyword extraction
    const SYMPTOM_KEYWORDS = [
      'headache', 'fever', 'cold', 'cough', 'sore throat', 'chest pain',
      'stomach pain', 'nausea', 'dizziness', 'fatigue', 'back pain',
      'rash', 'itching', 'swelling', 'breathlessness', 'runny nose',
      'ear pain', 'eye pain', 'insomnia', 'anxiety', 'acidity', 'dengue',
      'malaria', 'typhoid', 'infection', 'allergy', 'vomiting', 'diarrhea',
    ];
    const lower = text.toLowerCase();
    const symptoms = SYMPTOM_KEYWORDS.filter(s => lower.includes(s));

    // Intent detection
    let intent = 'NONE';
    if (/(book|schedule|appointment|doctor|consultation)/i.test(text) && !/(remind|medicine)/i.test(text)) {
      intent = 'BOOK_DOCTOR';
    } else if (/(remind|medicine|pill|reminder)/i.test(text)) {
      intent = 'MEDICINE_REMINDER';
    }

    // Forward to backend trigger engine
    try {
      await fetch('/api/tavus-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'transcript', text, intent, symptoms }),
      });
    } catch (e) {
      console.error('[TriagePage] Webhook call failed:', e);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#050810] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm tracking-widest uppercase">Verifying Access</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050810] text-white font-sans flex flex-col">

      {/* Top Navigation Bar */}
      <nav className="w-full border-b border-white/[0.06] bg-[#050810]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="font-semibold text-white tracking-tight">Travous AI</span>
            <span className="text-white/20 mx-1">|</span>
            <span className="text-gray-400 text-sm">AI Health Assistant</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{userEmail}</span>
            </div>
            <button
              onClick={handleSignOut}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors px-3 py-1.5 rounded-md hover:bg-white/5 border border-white/[0.06]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-10 flex flex-col gap-10">

        {/* Page Header */}
        <div className="text-center space-y-3 pt-4">
          <div className="inline-flex items-center gap-2 bg-indigo-950/60 border border-indigo-500/20 rounded-full px-4 py-1 mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            <span className="text-xs text-indigo-300 font-medium tracking-wide uppercase">Live Session Active</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white">
            Your Personal Health Companion
          </h1>
          <p className="text-gray-400 text-base max-w-xl mx-auto leading-relaxed">
            Speak naturally about your symptoms. Our AI assistant listens, understands, and helps you book appointments or set medication reminders — effortlessly.
          </p>
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        {/* Two Column Layout: Video + Transcript */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">

          {/* Left Column: AI Video Avatar (3/5 width) */}
          <div className="lg:col-span-3 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">AI Health Assistant</h2>
                <p className="text-sm text-gray-500 mt-0.5">Conversational medical guidance, available 24/7</p>
              </div>
              {conversationUrl && (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-3 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Connected
                </span>
              )}
            </div>

            {/* Video Container */}
            <div className="relative rounded-2xl border border-white/[0.07] bg-[#0c0f1a] overflow-hidden shadow-2xl shadow-black/50"
              style={{ minHeight: '420px' }}>

              {/* Subtle grid bg */}
              <div className="absolute inset-0 opacity-[0.03]"
                style={{ backgroundImage: 'linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

              {conversationUrl ? (
                <Conversation
                  onLeave={() => setConversationUrl(null)}
                  conversationUrl={conversationUrl}
                  onUserUtterance={handleNativeUtterance}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-8 p-8">
                  {/* Animated Avatar */}
                  <div className="relative">
                    <div className="absolute inset-0 w-28 h-28 rounded-full bg-indigo-500/20 animate-ping" style={{ animationDuration: '3s' }} />
                    <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-indigo-600/80 to-purple-700/80 border border-indigo-500/30 flex items-center justify-center shadow-[0_0_60px_rgba(99,102,241,0.3)] overflow-hidden">
                      <img src="/image.png" alt="AI Assistant" className="w-full h-full object-cover" />
                    </div>
                  </div>

                  <div className="text-center space-y-2">
                    <h3 className="text-xl font-semibold text-white">Ready to assist you</h3>
                    <p className="text-gray-500 text-sm max-w-xs">Start a session to speak with your AI health companion about symptoms, appointments, or medications.</p>
                  </div>

                  {error && (
                    <div className="w-full max-w-sm bg-red-900/20 border border-red-500/20 rounded-xl px-4 py-3 text-red-300 text-sm text-center">
                      {error}
                    </div>
                  )}

                  <button
                    onClick={startConversation}
                    disabled={isLoading}
                    className="group relative flex items-center gap-3 px-8 py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl font-semibold text-white shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                        </svg>
                        Begin Consultation
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Feature Tags */}
            <div className="flex flex-wrap gap-2">
              {[
                { icon: '🛡️', label: 'Secure & Private' },
                { icon: '⚡', label: 'Instant Booking' },
                { icon: '💊', label: 'Medicine Reminders' },
                { icon: '🌐', label: 'Available 24/7' },
              ].map((tag) => (
                <span key={tag.label} className="inline-flex items-center gap-1.5 text-xs text-gray-400 bg-white/[0.04] border border-white/[0.06] px-3 py-1.5 rounded-full">
                  <span>{tag.icon}</span>
                  {tag.label}
                </span>
              ))}
            </div>
          </div>

          {/* Right Column: Transcript + How It Works (2/5 width) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            
            {/* Live Transcript */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-white">Conversation</h2>
                <span className="text-xs text-gray-600 uppercase tracking-wider">Live</span>
              </div>
              <LiveTranscript isActive={!!conversationUrl} />
            </div>

            {/* Divider */}
            <div className="w-full h-px bg-white/[0.06]" />

            {/* How It Works */}
            <div>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">How It Works</h3>
              <div className="space-y-4">
                {[
                  {
                    step: '01',
                    title: 'Start a Conversation',
                    desc: 'Click "Begin Consultation" to connect with your AI health assistant.',
                    color: 'text-indigo-400',
                    bg: 'bg-indigo-500/10',
                    border: 'border-indigo-500/20',
                  },
                  {
                    step: '02',
                    title: 'Describe Your Needs',
                    desc: 'Say "book an appointment" or "set a medicine reminder" naturally.',
                    color: 'text-purple-400',
                    bg: 'bg-purple-500/10',
                    border: 'border-purple-500/20',
                  },
                  {
                    step: '03',
                    title: 'Receive Confirmation',
                    desc: 'Get an instant email confirmation for your booking or reminder.',
                    color: 'text-emerald-400',
                    bg: 'bg-emerald-500/10',
                    border: 'border-emerald-500/20',
                  },
                ].map((item) => (
                  <div key={item.step} className={`flex gap-4 p-4 rounded-xl border ${item.border} ${item.bg}`}>
                    <span className={`text-xs font-bold ${item.color} mt-0.5 shrink-0`}>{item.step}</span>
                    <div>
                      <p className="text-sm font-semibold text-white mb-0.5">{item.title}</p>
                      <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Clinical Disclaimer */}
            <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
              <p className="text-xs text-amber-500/70 leading-relaxed">
                <span className="font-semibold text-amber-400/90">Important: </span>
                This AI assistant is for guidance only and does not replace professional medical advice. Always consult a qualified doctor for medical decisions.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-gray-600">
          <span>© 2026 Curezy Health Technologies. All rights reserved.</span>
          <span className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            All systems operational
          </span>
        </div>
      </footer>
    </div>
  );
}
