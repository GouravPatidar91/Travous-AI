'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabaseClient';

export default function LandingPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (isLogin) {
        const { error } = await supabaseBrowser.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/triage'); // Redirect to Chatbot on success
      } else {
        const { error } = await supabaseBrowser.auth.signUp({ email, password });
        if (error) throw error;
        // Depending on Supabase settings, sign-up might require email confirmation.
        // If confirmation is OFF (recommended for hackathon), they can instantly log in.
        router.push('/triage'); 
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-black text-white selection:bg-indigo-500/30 flex items-center justify-center relative overflow-hidden">
      {/* Cinematic Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/30 blur-[120px] mix-blend-screen rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] mix-blend-screen rounded-full" />
      
      <div className="w-full max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center z-10 relative">
        
        {/* Left Side: Hero Proposition */}
        <div className="space-y-8 flex flex-col justify-center">
          <div className="inline-flex items-center space-x-2 bg-indigo-900/30 border border-indigo-500/30 rounded-full px-4 py-1.5 w-fit">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm font-medium text-indigo-200">System Online — v2.0 Hackathon Build</span>
          </div>

          <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight leading-tight">
            Travous AI.<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
              Redefined.
            </span>
          </h1>

          <p className="text-lg text-gray-400 max-w-lg leading-relaxed">
            Welcome to the future of medical triage. Our conversational AI seamlessly analyzes intent, proxies secure clinical data to Supabase, and orchestrates appointments via zero-latency webhooks.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="p-4 rounded-xl border border-gray-800 bg-gray-900/40 backdrop-blur-sm">
              <h3 className="font-semibold text-emerald-400 mb-1">HIPAA Protocol</h3>
              <p className="text-xs text-gray-500">RLS Database Security Active</p>
            </div>
            <div className="p-4 rounded-xl border border-gray-800 bg-gray-900/40 backdrop-blur-sm">
              <h3 className="font-semibold text-purple-400 mb-1">Live Automation</h3>
              <p className="text-xs text-gray-500">Integrated SMTP Pipeline</p>
            </div>
          </div>
        </div>

        {/* Right Side: Glassmorphic Auth Form */}
        <div className="w-full max-w-md mx-auto">
          <div className="bg-gray-900/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-8 shadow-2xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">
                {isLogin ? 'Doctor Portal Access' : 'Create Identity'}
              </h2>
              <p className="text-sm text-gray-400">
                Authenticate to access the Triage UI.
              </p>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300 text-sm text-center">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Clinical Email</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black/50 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="doctor@travous.ai"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">PIN / Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/50 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full mt-6 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold py-3 px-4 rounded-lg shadow-lg transform transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Authenticating...' : isLogin ? 'Access System' : 'Provision Account'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button 
                onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); }}
                className="text-sm text-indigo-300 hover:text-indigo-200 transition-colors"
              >
                {isLogin ? "Don't have access? Request an account" : "Already provisioned? Log in here"}
              </button>
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}
