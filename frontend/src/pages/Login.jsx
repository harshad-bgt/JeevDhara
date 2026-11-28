import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import JeevDharaLoader from '../components/JeevDharaLoader';
import { ArrowRight, Mail, Lock, ShieldAlert } from 'lucide-react';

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

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#050505] pt-28 pb-20 px-5 sm:px-8 flex items-center justify-center">
      <div className="w-full max-w-md editorial-card rounded-2xl p-7 sm:p-10 space-y-7">
        <div className="space-y-2">
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block">
            Member Access
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5]">
            Sign In to JeevDhara
          </h1>
          <p className="text-xs text-[#A1A1AA]">
            Every Drop Carries Life. Access your donor, requester, or institutional desk.
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#781D2A]/25 border border-[#E53935]/40 text-xs text-[#FCA5A5]">
            <ShieldAlert className="w-4 h-4 shrink-0 text-[#E53935]" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-10 flex justify-center">
            <JeevDharaLoader size="md" message="Authenticating credentials..." />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[11px] font-semibold mb-1.5 uppercase tracking-[0.16em] text-[#A1A1AA]"
              >
                Email Address
              </label>
              <div className="relative">
                <input
                  id="login-email"
                  type="email"
                  required
                  placeholder="name@hospital.org or personal email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="editorial-input w-full rounded-xl pl-10 pr-4 py-3 text-sm placeholder:text-[#52525B] focus:outline-none focus:border-[#E53935]"
                />
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-[#71717A]" />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[11px] font-semibold mb-1.5 uppercase tracking-[0.16em] text-[#A1A1AA]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="editorial-input w-full rounded-xl pl-10 pr-4 py-3 text-sm placeholder:text-[#52525B] focus:outline-none focus:border-[#E53935]"
                />
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-[#71717A]" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#C62828] hover:bg-[#E53935] text-white font-semibold py-3.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-white/[0.08]" />
          <span className="mx-3 text-[10px] uppercase tracking-[0.2em] text-[#71717A]">
            Or Continue With
          </span>
          <div className="flex-grow border-t border-white/[0.08]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 rounded-full border border-white/15 bg-[#101010] hover:border-white/30 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>Google Account</span>
        </button>

        <p className="text-center text-xs text-[#A1A1AA]">
          New to JeevDhara?{' '}
          <Link to="/register" className="text-[#E53935] hover:underline font-semibold">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
