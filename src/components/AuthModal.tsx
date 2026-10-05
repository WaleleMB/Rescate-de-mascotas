import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, ShieldCheck, User, Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';
import { UserRole } from '../types';

export const AuthModal: React.FC = () => {
  const { 
    authModalOpen, 
    setAuthModalOpen, 
    loginWithEmail, 
    registerWithEmail, 
    switchPredefinedUser 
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
        const ok = await loginWithEmail(email, password);
        if (ok) setAuthModalOpen(false);
        else setErrorMsg('No se pudo iniciar sesión. Verifica tus datos.');
      } else {
        const ok = await registerWithEmail(email, password, name, role);
        if (ok) setAuthModalOpen(false);
        else setErrorMsg('Error al registrar la cuenta.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div 
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tab switch */}
        <div className="flex p-1 bg-stone-100 rounded-2xl mb-5 text-xs font-semibold">
          <button
            onClick={() => setMode('login')}
            className={`flex-1 py-2 rounded-xl transition-all ${
              mode === 'login' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
            }`}
          >
            Iniciar Sesión (RF-2)
          </button>
          <button
            onClick={() => setMode('register')}
            className={`flex-1 py-2 rounded-xl transition-all ${
              mode === 'register' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
            }`}
          >
            Crear Cuenta (RF-1)
          </button>
        </div>

        <div>
          <h3 className="font-display text-2xl font-bold text-stone-900">
            {mode === 'login' ? 'Bienvenido a Patitas a Casa' : 'Registro por Roles Diferenciados'}
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            {mode === 'login' 
              ? 'Accede con tu cuenta persistente de Firebase (RF-2)' 
              : 'Elige tu rol: Adoptante o Refugio de Animales (RF-1)'}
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
                  placeholder="Ej. Refugio Amigos Fieles o Juan Pérez"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              {/* Role Selection (RF-1) */}
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Selecciona tu Rol (RF-1):</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('adoptante')}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      role === 'adoptante' 
                        ? 'bg-amber-50 border-amber-600 text-amber-900 ring-2 ring-amber-500/20' 
                        : 'border-stone-200 text-stone-600'
                    }`}
                  >
                    <User className="w-5 h-5 mb-1 text-amber-600" />
                    <div>
                      <span className="font-bold text-xs block">Adoptante</span>
                      <span className="text-[10px] text-stone-400">Buscar y postular</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('refugio')}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      role === 'refugio' 
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900 ring-2 ring-emerald-500/20' 
                        : 'border-stone-200 text-stone-600'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5 mb-1 text-emerald-600" />
                    <div>
                      <span className="font-bold text-xs block">Refugio / ONG</span>
                      <span className="text-[10px] text-stone-400">Publicar animales (RF-5)</span>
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
              placeholder="tu.email@ejemplo.com"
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
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-stone-300"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-xs transition-colors"
          >
            {loading ? 'Procesando con Firebase...' : (mode === 'login' ? 'Iniciar Sesión (RF-2)' : 'Crear Cuenta y Perfil (RF-1)')}
          </button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="mt-5 pt-4 border-t border-stone-100">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block mb-2 text-center">
            O ingresar rápido con cuentas de prueba:
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => {
                switchPredefinedUser('adopter');
                setAuthModalOpen(false);
              }}
              className="p-2 rounded-xl border border-stone-200 hover:bg-amber-50 text-stone-700 font-medium text-left"
            >
              🙋‍♀️ <strong>Adoptante</strong> (Ana R.)
            </button>
            <button
              onClick={() => {
                switchPredefinedUser('shelter1');
                setAuthModalOpen(false);
              }}
              className="p-2 rounded-xl border border-stone-200 hover:bg-emerald-50 text-stone-700 font-medium text-left"
            >
              🏠 <strong>Refugio Verificado</strong> (Huellitas)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
