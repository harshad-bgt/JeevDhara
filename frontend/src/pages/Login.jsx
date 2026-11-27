import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import JeevDharaLoader from '../components/JeevDharaLoader';
import { Droplet, LogIn, Mail, Lock, ShieldAlert } from 'lucide-react';

const Login = () => {
  const { login, loginWithGoogle, error, setError, user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  useEffect(() => {
    return () => setError(null);
  }, [setError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (res.success) navigate('/dashboard');
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const res = await loginWithGoogle();
    setLoading(false);
    if (res.success) navigate('/dashboard');
  };

  const inputStyle = {
    background: 'var(--input-bg)',
    border: '1px solid var(--input-border)',
    color: 'var(--text-heading)'
  };
  const labelStyle = { color: 'var(--text-muted)' };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12 relative">
      <div
        className="card-panel p-6 sm:p-8 space-y-6"
        style={{ border: '1px solid var(--card-border)' }}
      >
        {/* BRAND LOGO & TAGLINE */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div
            className="w-14 h-14 p-2.5 rounded-2xl flex items-center justify-center bg-brand-50/80 dark:bg-brand-900/30"
          >
            <img src="/logo-icon.svg" alt="JeevDhara Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
            Sign In to JeevDhara
          </h1>
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Every Drop Carries Life.
          </p>
        </div>

        {/* ERROR BOX */}
        {error && (
          <div
            className="flex items-center gap-2.5 p-3.5 text-brand-700 text-xs font-semibold rounded-2xl"
            style={{ background: 'rgba(220, 38, 38, 0.08)', border: '1px solid rgba(220, 38, 38, 0.2)' }}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* LOADING STATE OR FORM */}
        {loading ? (
          <div className="py-8">
            <JeevDharaLoader size="md" message="Authenticating credentials..." />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="name@hospital.org or personal email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
                  style={inputStyle}
                />
                <Mail className="absolute left-3.5 top-3 w-4 h-4" style={labelStyle} />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
                  style={inputStyle}
                />
                <Lock className="absolute left-3.5 top-3 w-4 h-4" style={labelStyle} />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-brand-600/20 cursor-pointer btn-blood-glow text-xs uppercase tracking-wider"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In</span>
            </button>
          </form>
        )}

        {/* DIVIDER */}
        <div className="relative flex py-1 items-center">
          <div className="flex-grow" style={{ borderTop: '1px solid var(--card-border)' }} />
          <span className="flex-shrink mx-3 text-[9px] uppercase tracking-widest font-bold" style={labelStyle}>
            Or Connect With
          </span>
          <div className="flex-grow" style={{ borderTop: '1px solid var(--card-border)' }} />
        </div>

        {/* GOOGLE SIGN IN */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl transition-all cursor-pointer text-xs hover:opacity-90"
          style={{
            background: 'var(--subtle-bg)',
            border: '1px solid var(--card-border)',
            color: 'var(--text-heading)'
          }}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>Sign In with Google</span>
        </button>

        {/* REGISTER LINK */}
        <div
          className="text-center text-xs pt-3"
          style={{ borderTop: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
        >
          New to JeevDhara?{' '}
          <Link to="/register" className="text-brand-600 hover:underline font-bold">
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
