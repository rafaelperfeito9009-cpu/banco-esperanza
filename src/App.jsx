
import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  Landmark, ShieldCheck, Eye, EyeOff,
  ArrowRight, LockKeyhole
} from 'lucide-react';

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  // Verificar sessão do usuário
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  // Verificar se o usuário é administrador
  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      if (!user) {
        setIsAdmin(false);
        setCheckingAdmin(false);
        return;
      }

      setCheckingAdmin(true);

      const { data, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error('Erro ao verificar administrador:', error);
        setIsAdmin(false);
      } else {
        setIsAdmin(!!data);
      }

      setCheckingAdmin(false);
    }

    checkAdmin();

    return () => {
      active = false;
    };
  }, [user]);

  // Login
  async function handleLogin(event) {
    event.preventDefault();
    setMessage('');

    if (!supabase) {
      setMessage('A conexão com o banco ainda não foi configurada.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setMessage(error.message);
    }

    setLoading(false);
  }

  // Logout
  async function handleLogout() {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
  }

  // Área após login
  if (user) {
    return (
      <main className="logged-page">
        <div className="logged-card">
          <Landmark size={42} />

          <h1>Bem-vindo ao Esperanza</h1>

          <p>Sua sessão está autenticada.</p>

          <p className="user-email">{user.email}</p>

          {checkingAdmin ? (
            <p>Verificando permissões...</p>
          ) : isAdmin ? (
            <>
              <h2>Administrador</h2>

              <p>
                Você tem acesso administrativo
                ao Banco Esperanza.
              </p>

              <p>Painel administrativo em preparação.</p>
            </>
          ) : (
            <>
              <h2>Cidadão</h2>
              <p>Você está acessando como cidadão.</p>
            </>
          )}

          <button
            onClick={handleLogout}
            className="login-button"
          >
            Sair da conta
          </button>
        </div>
      </main>
    );
  }

  // Tela de login
  return (
    <main className="login-page">
      <section className="brand-panel">
        <div className="brand-content">
          <div className="brand-symbol">
            <Landmark size={43} strokeWidth={1.4} />
          </div>

          <span className="brand-overline">
            ESTABLISHED · ESPERANZA
          </span>

          <h1>
            Banco<br />
            <span>Esperanza</span>
          </h1>

          <div className="gold-line" />

          <p>
            Tradição, confiança e segurança.
            Seu patrimônio em boas mãos.
          </p>
        </div>

        <div className="brand-footer">
          ESPERANZA · SERVIÇOS FINANCEIROS
        </div>
      </section>

      <section className="form-panel">
        <div className="form-container">
          <div className="mobile-brand">
            <Landmark size={32} />
            <span>ESPERANZA</span>
          </div>

          <div className="welcome-icon">
            <LockKeyhole size={22} />
          </div>

          <span className="form-overline">
            ACESSO AO INTERNET BANKING
          </span>

          <h2>Bem-vindo de volta.</h2>

          <p className="form-description">
            Entre com suas credenciais para acessar sua conta.
          </p>

          <form onSubmit={handleLogin}>
            <label htmlFor="email">E-mail</label>

            <input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="password-heading">
              <label htmlFor="password">Senha</label>
            </div>

            <div className="password-field">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="eye-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Mostrar ou ocultar senha"
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            {message && (
              <div className="error-message">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? 'Entrando...' : 'Acessar minha conta'}
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="security-note">
            <ShieldCheck size={19} />
            <span>Ambiente de acesso protegido</span>
          </div>

          <div className="form-bottom">
            <span>© 2026 Banco Esperanza</span>
            <span>ES · USD</span>
          </div>
        </div>
      </section>
    </main>
  );
}
