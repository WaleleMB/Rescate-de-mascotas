import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, ShieldCheck, User } from 'lucide-react';
import { UserRole } from '../types';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    loginWithEmail,
    loginWithGoogle,
    registerWithEmail
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('adoptante');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await loginWithEmail(email, password);
        if (res.ok) {
          setAuthModalOpen(false);
          setEmail('');
          setPassword('');
        } else {
          setErrorMsg(res.error || 'No se pudo iniciar sesión. Verifica tus datos.');
        }
      } else {
        const res = await registerWithEmail(email, password, name, role);
        if (res.ok) {
          setAuthModalOpen(false);
          setEmail('');
          setPassword('');
          setName('');
        } else {
          setErrorMsg(res.error || 'Error al registrar la cuenta.');
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await loginWithGoogle(role);
      if (res.ok) {
        setAuthModalOpen(false);
      } else {
        setErrorMsg(res.error || 'Error al continuar con Google.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al autenticar con Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-stone-200 p-5 sm:p-6 animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700 cursor-pointer"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tab switch */}
        <div className="flex p-1 bg-[#FAF7F2] border border-stone-200 rounded-2xl mb-5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'login' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              mode === 'register' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
            }`}
          >
            Crear Cuenta
          </button>
        </div>

        <div>
          <h3 className="font-serif text-2xl font-bold text-stone-900">
            {mode === 'login' ? 'Ingresar a Patitas a Casa' : 'Registro de Cuenta'}
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            {mode === 'login'
              ? 'Accede con tu correo electrónico o tu cuenta de Google'
              : 'Elige tu rol: Adoptante o Refugio de Animales'}
          </p>
        </div>

        {errorMsg && (
          <div className="mt-3 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          {mode === 'register' && (
            <>
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Nombre o Razón Social</label>
                <input
                  type="text"
                  required
                  placeholder="Nombre completo o nombre del refugio"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              {/* Role Selection */}
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Selecciona tu Rol:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('adoptante')}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      role === 'adoptante'
                        ? 'bg-[#FAF7F2] border-[#C85A32] text-stone-900 ring-2 ring-[#C85A32]/20'
                        : 'border-stone-200 text-stone-600'
                    }`}
                  >
                    <User className="w-5 h-5 mb-1 text-[#C85A32]" />
                    <div>
                      <span className="font-bold text-xs block">Adoptante</span>
                      <span className="text-[10px] text-stone-400">Buscar y postular</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('refugio')}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      role === 'refugio'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900 ring-2 ring-emerald-500/20'
                        : 'border-stone-200 text-stone-600'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5 mb-1 text-emerald-600" />
                    <div>
                      <span className="font-bold text-xs block">Refugio / ONG</span>
                      <span className="text-[10px] text-stone-400">Publicar y gestionar</span>
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="font-semibold text-stone-700 block mb-1">Correo Electrónico</label>
            <input
              type="email"
              required
              placeholder="correo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-stone-300"
            />
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">Contraseña</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-stone-300"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-[#C85A32] hover:bg-[#B34E27] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Procesando...' : (mode === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta y Perfil')}
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-stone-100 space-y-3">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 px-4 rounded-xl border border-stone-300 bg-white hover:bg-[#FAF7F2] text-stone-800 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span>Continuar con Google</span>
          </button>
        </div>
      </div>
    </div>
  );
};
