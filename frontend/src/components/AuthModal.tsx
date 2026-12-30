import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  AudioWaveform,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  UserPlus,
  X,
} from 'lucide-react';
import { ApiError, isUsingMocks } from '../services';
import { useAppStore, type AuthModalMode } from '../store/useAppStore';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal() {
  const initialMode = useAppStore((state) => state.authModalMode);
  const closeAuthModal = useAppStore((state) => state.closeAuthModal);
  const loginWithCredentials = useAppStore(
    (state) => state.loginWithCredentials,
  );
  const registerAccount = useAppStore((state) => state.registerAccount);

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mocksEnabled = isUsingMocks();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) {
        closeAuthModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeAuthModal, isLoading]);

  const handleModeSwitch = (nextMode: AuthModalMode) => {
    if (isLoading) return;
    setMode(nextMode);
    setErrorMessage(null);
  };

  const validateForm = (): string | null => {
    if (mode === 'register' && name.trim().length < 2) {
      return 'Ingresa un nombre o alias de al menos 2 caracteres.';
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (password.length < 6) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      if (mode === 'login') {
        await loginWithCredentials({ email, password });
      } else {
        await registerAccount({ name, email, password });
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 0) {
          setErrorMessage(
            'No se pudo conectar con el servidor. Verifica que la API esté activa e inténtalo nuevamente.',
          );
        } else {
          setErrorMessage(error.message);
        }
      } else {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Ocurrió un error inesperado al autenticar.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/80"
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.2)]">
              <AudioWaveform className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="text-lg font-bold text-zinc-100"
              >
                {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              </h2>
              <p className="text-xs text-zinc-300">
                Accede a tu estudio, Code Jams y perfil
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            disabled={isLoading}
            aria-label="Cerrar ventana de autenticación"
            className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Selector Login / Registro */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleModeSwitch('login')}
            className={[
              'rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm cursor-pointer disabled:opacity-60',
              mode === 'login'
                ? 'bg-cyan-400/15 text-cyan-300 ring-1 ring-cyan-400/40'
                : 'text-zinc-300 hover:text-zinc-100',
            ].join(' ')}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleModeSwitch('register')}
            className={[
              'rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm cursor-pointer disabled:opacity-60',
              mode === 'register'
                ? 'bg-violet-500/20 text-violet-200 ring-1 ring-violet-500/45'
                : 'text-zinc-300 hover:text-zinc-100',
            ].join(' ')}
          >
            Registrarse
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-name"
                className="block text-sm font-medium text-zinc-200"
              >
                Nombre o alias de creador
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                placeholder="Ej: Alex Nova"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-zinc-200"
            >
              Correo electrónico
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              placeholder="tu@correo.com"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="block text-sm font-medium text-zinc-200"
            >
              Contraseña
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 pr-10 pl-3.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                }
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {mocksEnabled && (
            <p className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-300">
              Modo mock activo: usa cualquier correo válido (incluye{' '}
              <span className="font-mono text-violet-300">admin</span> para
              probar como administrador).
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className={[
              'inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer disabled:cursor-wait disabled:opacity-65',
              mode === 'login'
                ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200 hover:border-cyan-400/80 hover:bg-cyan-400/25'
                : 'border-violet-500/50 bg-violet-500/20 text-violet-100 hover:border-violet-400/80 hover:bg-violet-500/30',
            ].join(' ')}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {mode === 'login' ? 'Iniciando sesión...' : 'Creando cuenta...'}
                </span>
              </>
            ) : mode === 'login' ? (
              <>
                <LogIn className="h-4 w-4" />
                <span>Iniciar sesión</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                <span>Crear cuenta</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
