
import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  Landmark,
  LayoutDashboard,
  Users,
  Wallet,
  Banknote,
  ArrowLeftRight,
  History,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
  Bell,
  ChevronRight
} from 'lucide-react';

const menuItems = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'citizens', label: 'Cidadãos', icon: Users },
  { id: 'accounts', label: 'Contas bancárias', icon: Wallet },
  { id: 'salaries', label: 'Salários', icon: Banknote },
  { id: 'transfers', label: 'Transferências', icon: ArrowLeftRight },
  { id: 'history', label: 'Transações', icon: History },
  { id: 'settings', label: 'Configurações', icon: Settings }
];

// =========================================
// SEÇÃO DE CIDADÃOS
// =========================================

function CitizensSection() {
  const [citizens, setCitizens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    document_number: '',
    phone: '',
    address: '',
    city: 'Esperanza'
  });

  async function loadCitizens() {
    setLoading(true);
    setMessage('');

    const { data, error } = await supabase
      .from('citizens')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao carregar cidadãos:', error);
      setMessage('Não foi possível carregar os cidadãos.');
    } else {
      setCitizens(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCitizens();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    const { error } = await supabase
      .from('citizens')
      .insert([{
        full_name: form.full_name.trim(),
        email: form.email.trim() || null,
        document_number: form.document_number.trim() || null,
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        city: form.city.trim() || 'Esperanza'
      }]);

    if (error) {
      console.error('Erro ao cadastrar cidadão:', error);

      setMessage(
        error.code === '23505'
          ? 'Este documento já está cadastrado.'
          : 'Erro ao cadastrar cidadão: ' + error.message
      );
    } else {
      setMessage('Cidadão cadastrado com sucesso!');

      setForm({
        full_name: '',
        email: '',
        document_number: '',
        phone: '',
        address: '',
        city: 'Esperanza'
      });

      await loadCitizens();
    }

    setSaving(false);
  }

  return (
    <div className="citizens-section">

      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h3>Novo cidadão</h3>
            <p>Cadastre os dados pessoais do cidadão.</p>
          </div>
        </div>

        <form className="citizen-form" onSubmit={handleSubmit}>
          <label>Nome completo *</label>
          <input
            name="full_name"
            value={form.full_name}
            onChange={updateField}
            placeholder="Nome completo"
            required
          />

          <label>E-mail</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={updateField}
            placeholder="email@exemplo.com"
          />

          <label>Documento</label>
          <input
            name="document_number"
            value={form.document_number}
            onChange={updateField}
            placeholder="Número de identificação"
          />

          <label>Telefone</label>
          <input
            name="phone"
            value={form.phone}
            onChange={updateField}
            placeholder="Telefone"
          />

          <label>Endereço</label>
          <input
            name="address"
            value={form.address}
            onChange={updateField}
            placeholder="Rua, número e bairro"
          />

          <label>Cidade</label>
          <input
            name="city"
            value={form.city}
            onChange={updateField}
            placeholder="Cidade"
          />

          {message && (
            <p className="citizen-message">{message}</p>
          )}

          <button
            type="submit"
            className="login-button citizen-submit"
            disabled={saving}
          >
            {saving ? 'Salvando...' : 'Cadastrar cidadão'}
          </button>
        </form>
      </section>

      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h3>Cidadãos cadastrados</h3>
            <p>{citizens.length} registro(s) encontrado(s)</p>
          </div>

          <button
            type="button"
            className="text-link"
            onClick={loadCitizens}
            disabled={loading}
          >
            Atualizar
          </button>
        </div>

        {loading ? (
          <div className="empty-state">
            Carregando cidadãos...
          </div>
        ) : citizens.length === 0 ? (
          <div className="empty-state">
            <Users size={28} />
            <strong>Nenhum cidadão cadastrado</strong>
            <span>Os novos cadastros aparecerão aqui.</span>
          </div>
        ) : (
          <div className="citizens-list">
            {citizens.map(citizen => (
              <div className="citizen-row" key={citizen.id}>
                <div className="citizen-avatar">
                  {citizen.full_name.charAt(0).toUpperCase()}
                </div>

                <div className="citizen-details">
                  <strong>{citizen.full_name}</strong>
                  <span>
                    {citizen.email || 'Sem e-mail informado'}
                  </span>
                  <small>
                    {citizen.document_number || 'Sem documento'} · {citizen.city}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// =========================================
// APLICAÇÃO PRINCIPAL
// =========================================

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [activePage, setActivePage] = useState('overview');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Verificar sessão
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

  // Tela de carregamento
  if (user && checkingAdmin) {
    return (
      <div className="loading-screen">
        <Landmark size={38} />
        <p>Verificando acesso ao Banco Esperanza...</p>
      </div>
    );
  }

  // =========================================
  // PAINEL ADMINISTRATIVO
  // =========================================

  if (user && !checkingAdmin && isAdmin) {
    const currentPage = menuItems.find(
      item => item.id === activePage
    );

    return (
      <main className="dashboard">

        <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
          <div className="sidebar-brand">
            <div className="sidebar-logo">
              <Landmark size={28} />
            </div>

            <div>
              <strong>ESPERANZA</strong>
              <span>BANCO · ESPAÑA</span>
            </div>

            <button
              className="mobile-close"
              onClick={() => setMobileMenu(false)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="sidebar-label">
            MENU PRINCIPAL
          </div>

          <nav className="sidebar-nav">
            {menuItems.map(item => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenu(false);
                  }}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>

                  {activePage === item.id && (
                    <ChevronRight size={16} />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="sidebar-bottom">
            <div className="admin-profile">
              <div className="admin-avatar">A</div>

              <div className="admin-info">
                <strong>Administrador</strong>
                <span>{user.email}</span>
              </div>
            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              Sair da conta
            </button>
          </div>
        </aside>

        {mobileMenu && (
          <div
            className="sidebar-overlay"
            onClick={() => setMobileMenu(false)}
          />
        )}

        <section className="dashboard-main">

          <header className="dashboard-header">
            <div className="header-left">
              <button
                className="mobile-menu-button"
                onClick={() => setMobileMenu(true)}
              >
                <Menu size={22} />
              </button>

              <div>
                <span className="header-overline">
                  BANCO ESPERANZA
                </span>
                <h1>
                  {currentPage?.label || 'Painel administrativo'}
                </h1>
              </div>
            </div>

            <div className="header-right">
              <div className="header-date">
                <ShieldCheck size={17} />
                <span>Acesso administrativo</span>
              </div>

              <button
                className="notification-button"
                aria-label="Notificações"
              >
                <Bell size={19} />
              </button>
            </div>
          </header>

          <div className="dashboard-content">

            {/* VISÃO GERAL */}
            {activePage === 'overview' && (
              <>
                <div className="welcome-section">
                  <div>
                    <span className="section-overline">
                      ÁREA ADMINISTRATIVA
                    </span>
                    <h2>Bem-vindo ao Esperanza.</h2>
                    <p>
                      Gerencie as atividades bancárias da cidade.
                    </p>
                  </div>

                  <div className="welcome-emblem">
                    <Landmark size={43} />
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon blue">
                      <Users size={21} />
                    </div>
                    <span>Cidadãos cadastrados</span>
                    <strong>--</strong>
                    <small>Aguardando conexão com o banco</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon gold">
                      <Wallet size={21} />
                    </div>
                    <span>Contas bancárias</span>
                    <strong>--</strong>
                    <small>Aguardando conexão com o banco</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon green">
                      <Banknote size={21} />
                    </div>
                    <span>Movimentações</span>
                    <strong>--</strong>
                    <small>Aguardando conexão com o banco</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon purple">
                      <ArrowLeftRight size={21} />
                    </div>
                    <span>Transferências</span>
                    <strong>--</strong>
                    <small>Aguardando conexão com o banco</small>
                  </div>
                </div>

                <div className="dashboard-panels">

                  <section className="panel-card">
                    <div className="panel-heading">
                      <div>
                        <h3>Acesso rápido</h3>
                        <p>Principais ferramentas administrativas</p>
                      </div>
                    </div>

                    <div className="quick-actions">
                      {[
                        {
                          id: 'citizens',
                          icon: Users,
                          title: 'Gerenciar cidadãos',
                          desc: 'Cadastro e administração'
                        },
                        {
                          id: 'accounts',
                          icon: Wallet,
                          title: 'Contas bancárias',
                          desc: 'Consultar e gerenciar contas'
                        },
                        {
                          id: 'salaries',
                          icon: Banknote,
                          title: 'Administrar salários',
                          desc: 'Gerenciar pagamentos'
                        },
                        {
                          id: 'transfers',
                          icon: ArrowLeftRight,
                          title: 'Transferências',
                          desc: 'Movimentações bancárias'
                        }
                      ].map(action => {
                        const Icon = action.icon;

                        return (
                          <button
                            key={action.id}
                            className="quick-action"
                            onClick={() => setActivePage(action.id)}
                          >
                            <div className="quick-icon">
                              <Icon size={20} />
                            </div>

                            <div>
                              <strong>{action.title}</strong>
                              <span>{action.desc}</span>
                            </div>

                            <ChevronRight size={17} />
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="panel-card system-card">
                    <div className="panel-heading">
                      <div>
                        <h3>Informações do sistema</h3>
                        <p>Dados institucionais</p>
                      </div>
                    </div>

                    <div className="system-info">
                      <div>
                        <span>Instituição</span>
                        <strong>Banco Esperanza</strong>
                      </div>

                      <div>
                        <span>País</span>
                        <strong>España</strong>
                      </div>

                      <div>
                        <span>Moeda</span>
                        <strong>USD · Dólar</strong>
                      </div>

                      <div>
                        <span>Seu acesso</span>
                        <strong className="admin-status">
                          Administrador
                        </strong>
                      </div>
                    </div>
                  </section>
                </div>

                <section className="panel-card activity-card">
                  <div className="panel-heading">
                    <div>
                      <h3>Atividade recente</h3>
                      <p>Movimentações bancárias</p>
                    </div>

                    <button
                      onClick={() => setActivePage('history')}
                      className="text-link"
                    >
                      Ver histórico <ArrowRight size={15} />
                    </button>
                  </div>

                  <div className="empty-state">
                    <History size={28} />
                    <strong>Nenhuma movimentação disponível</strong>
                    <span>
                      O histórico aparecerá aqui quando conectarmos as transações.
                    </span>
                  </div>
                </section>
              </>
            )}

            {/* CIDADÃOS */}
            {activePage === 'citizens' && (
              <CitizensSection />
            )}

            {/* OUTRAS SEÇÕES */}
            {activePage !== 'overview' &&
              activePage !== 'citizens' && (
                <section className="panel-card section-placeholder">
                  <div className="placeholder-icon">
                    {currentPage && <currentPage.icon size={30} />}
                  </div>

                  <span className="section-overline">
                    BANCO ESPERANZA
                  </span>

                  <h2>{currentPage?.label}</h2>

                  <p>
                    Esta seção já está criada na estrutura do painel.
                    As funções serão conectadas ao banco de dados na próxima etapa.
                  </p>

                  <div className="placeholder-note">
                    <ShieldCheck size={18} />
                    Área administrativa protegida.
                  </div>

                  <button
                    className="back-dashboard"
                    onClick={() => setActivePage('overview')}
                  >
                    Voltar à visão geral <ArrowRight size={17} />
                  </button>
                </section>
              )}

            <footer className="dashboard-footer">
              <span>© 2026 Banco Esperanza</span>
              <span>ES · USD · Sistema administrativo</span>
            </footer>

          </div>
        </section>
      </main>
    );
  }

  // =========================================
  // ÁREA DO CIDADÃO
  // =========================================

  if (user && !isAdmin) {
    return (
      <main className="logged-page">
        <div className="logged-card">
          <Landmark size={42} />
          <h1>Bem-vindo ao Esperanza</h1>
          <p>Sua sessão está autenticada.</p>
          <p className="user-email">{user.email}</p>
          <h2>Cidadão</h2>
          <p>Você está acessando como cidadão.</p>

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

  // =========================================
  // TELA DE LOGIN
  // =========================================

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
            Tradição, confiança e segurança. Seu patrimônio em boas mãos.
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
              onChange={e => setEmail(e.target.value)}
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
                onChange={e => setPassword(e.target.value)}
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
