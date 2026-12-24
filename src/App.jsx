
import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  Landmark, LayoutDashboard, Users, Wallet, Banknote,
  ArrowLeftRight, History, Settings, LogOut, Menu, X,
  ShieldCheck, Eye, EyeOff, ArrowRight, LockKeyhole,
  Bell, ChevronRight, FileText, Store
} from 'lucide-react';


const menuItems = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'citizens', label: 'Cidadãos', icon: Users },
  { id: 'accounts', label: 'Contas bancárias', icon: Wallet },
  { id: 'businesses', label: 'Estabelecimentos', icon: Store },
  { id: 'salaries', label: 'Salários', icon: Banknote },
  { id: 'transfers', label: 'Transferências', icon: ArrowLeftRight },
  { id: 'bills', label: 'Boletos', icon: FileText },
  { id: 'history', label: 'Transações', icon: History },
  { id: 'settings', label: 'Configurações', icon: Settings }
];


// ========================================
// SEÇÃO DE CIDADÃOS
// ========================================


function CitizensSection() {
  const [citizens, setCitizens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [fullName, setFullName] = useState('');

  const [selectedCitizen, setSelectedCitizen] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [creatingAccess, setCreatingAccess] = useState(false);
  const [accessMessage, setAccessMessage] = useState('');

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileAccounts, setProfileAccounts] = useState([]);
  const [profileTransactions, setProfileTransactions] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
const [savingProfile, setSavingProfile] = useState(false);

const [profileForm, setProfileForm] = useState({
  full_name: '',
  character_name: '',
  email: '',
  phone: '',
  document_number: '',
  address: '',
  city: '',
  discord_id: ''
});

  async function loadCitizens() {
    setLoading(true);

    const { data, error } = await supabase
      .from('citizens')
      .select('id, character_name, full_name, citizen_code, auth_user_id, created_at, active, email, phone, address, city, document_number, discord_id')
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

  async function handleSubmit(event) {
    event.preventDefault();

    if (!fullName.trim()) {
      setMessage('Informe o nome completo.');
      return;
    }

    setSaving(true);
    setMessage('');

    const { data, error } = await supabase
      .from('citizens')
      .insert([{
        character_name: fullName.trim(),
        full_name: fullName.trim(),
        active: true
      }])
      .select('citizen_code')
      .single();

    if (error) {
      console.error('Erro ao cadastrar cidadão:', error);
      setMessage('Erro ao cadastrar cidadão: ' + error.message);
    } else {
      setMessage(`Cidadão cadastrado! Código: ${data.citizen_code}`);
      setFullName('');
      await loadCitizens();
    }

    setSaving(false);
  }

  async function handleCreateAccess(event) {
    event.preventDefault();
    setAccessMessage('');

    if (!selectedCitizen) {
      setAccessMessage('Selecione um cidadão.');
      return;
    }

    if (temporaryPassword.length < 10) {
      setAccessMessage('A senha precisa ter pelo menos 10 caracteres.');
      return;
    }

    setCreatingAccess(true);

    const { data, error } = await supabase.functions.invoke(
      'create-citizen-access',
      {
        body: {
          citizen_id: selectedCitizen,
          password: temporaryPassword
        }
      }
    );

    if (error) {
      console.error('Erro ao criar acesso:', error);
      setAccessMessage(error.message || 'Não foi possível criar o acesso.');
    } else if (data?.error) {
      setAccessMessage(data.error);
    } else {
      setAccessMessage(
        `Acesso criado! Código do cidadão: ${data.citizen_code}. Entregue a senha provisória ao cidadão.`
      );

      setSelectedCitizen('');
      setTemporaryPassword('');
      await loadCitizens();
    }

    setCreatingAccess(false);
  }

  async function openCitizenProfile(citizen) {
    setSelectedProfile(citizen);
    setProfileAccounts([]);
    setProfileTransactions([]);
    setProfileMessage('');
    setProfileLoading(true);

    const { data: accounts, error: accountsError } = await supabase
      .from('bank_accounts')
      .select('id, account_number, balance, currency, status, created_at, block_reason')
      .eq('citizen_id', citizen.id)
      .order('created_at', { ascending: false });

    if (accountsError) {
      console.error('Erro ao carregar contas:', accountsError);
      setProfileMessage('Não foi possível carregar as contas bancárias.');
      setProfileLoading(false);
      return;
    }

    setProfileAccounts(accounts || []);

    if (accounts && accounts.length > 0) {
      const accountIds = accounts.map(account => account.id);

      const { data: transactions, error: transactionsError } = await supabase
        .from('transactions')
        .select(`
          id,
          transaction_type,
          amount_cents,
          description,
          status,
          created_at,
          from_account:bank_accounts!transactions_from_account_id_fkey(account_number),
          to_account:bank_accounts!transactions_to_account_id_fkey(account_number)
        `)
        .or(
          `from_account_id.in.(${accountIds.join(',')}),to_account_id.in.(${accountIds.join(',')})`
        )
        .order('created_at', { ascending: false })
        .limit(50);

      if (transactionsError) {
        console.error('Erro ao carregar transações:', transactionsError);
        setProfileMessage('As contas foram carregadas, mas houve um erro ao buscar o histórico.');
      } else {
        setProfileTransactions(transactions || []);
      }
    }

    setProfileLoading(false);
  }

  function startEditingProfile() {
  setProfileForm({
    full_name: selectedProfile.full_name || '',
    character_name: selectedProfile.character_name || '',
    email: selectedProfile.email || '',
    phone: selectedProfile.phone || '',
    document_number: selectedProfile.document_number || '',
    address: selectedProfile.address || '',
    city: selectedProfile.city || '',
    discord_id: selectedProfile.discord_id || ''
  });

  setEditingProfile(true);
  setProfileMessage('');
}

async function handleSaveProfile(event) {
  event.preventDefault();

  if (!profileForm.full_name.trim()) {
    setProfileMessage('Informe o nome completo.');
    return;
  }

  if (!profileForm.character_name.trim()) {
    setProfileMessage('Informe o nome do personagem.');
    return;
  }

  setSavingProfile(true);
  setProfileMessage('');

  const { data, error } = await supabase
    .from('citizens')
    .update({
      full_name: profileForm.full_name.trim(),
      character_name: profileForm.character_name.trim(),
      email: profileForm.email.trim() || null,
      phone: profileForm.phone.trim() || null,
      document_number: profileForm.document_number.trim() || null,
      address: profileForm.address.trim() || null,
      city: profileForm.city.trim() || null,
      discord_id: profileForm.discord_id.trim() || null
    })
    .eq('id', selectedProfile.id)
    .select()
    .single();

  if (error) {
    console.error('Erro ao atualizar cidadão:', error);
    setProfileMessage('Erro ao salvar: ' + error.message);
  } else {
    setSelectedProfile(data);
    setEditingProfile(false);
    setProfileMessage('Dados atualizados com sucesso!');

    await loadCitizens();
  }

  setSavingProfile(false);
}

async function toggleCitizenStatus() {
  const newStatus = !selectedProfile.active;

  const confirmed = window.confirm(
    newStatus
      ? 'Deseja reativar este cidadão?'
      : 'Deseja desativar este cidadão?'
  );

  if (!confirmed) return;

  const { data, error } = await supabase
    .from('citizens')
    .update({ active: newStatus })
    .eq('id', selectedProfile.id)
    .select()
    .single();

  if (error) {
    setProfileMessage('Erro ao alterar situação: ' + error.message);
    return;
  }

  setSelectedProfile(data);
  setProfileMessage(
    newStatus
      ? 'Cidadão reativado com sucesso!'
      : 'Cidadão desativado com sucesso!'
  );

  await loadCitizens();
}

  
async function toggleAccountStatus(account) {
  if (account.status === 'closed') return;

  const isBlocking = account.status === 'active';

  let reason = '';

  if (isBlocking) {
    reason = window.prompt(
      `Informe o motivo do bloqueio da conta ${account.account_number}:`
    );

    if (reason === null) return;

    reason = reason.trim();

    if (!reason) {
      setProfileMessage('É necessário informar o motivo do bloqueio.');
      return;
    }
  } else {
    const confirmed = window.confirm(
      `Deseja desbloquear a conta ${account.account_number}?`
    );

    if (!confirmed) return;
  }

  const newStatus = isBlocking ? 'blocked' : 'active';

  const { data, error } = await supabase
    .from('bank_accounts')
    .update({
      status: newStatus,
      block_reason: isBlocking ? reason : null
    })
    .eq('id', account.id)
    .eq('citizen_id', selectedProfile.id)
    .select('id, account_number, balance, currency, status, created_at, block_reason')
    .single();

  if (error) {
    setProfileMessage('Erro ao alterar conta: ' + error.message);
    return;
  }

  setProfileAccounts(previous =>
    previous.map(item => item.id === account.id ? data : item)
  );

  setProfileMessage(
    isBlocking
      ? 'Conta bloqueada com sucesso!'
      : 'Conta desbloqueada com sucesso!'
  );
}  
  function formatMoney(value, currency = 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(Number(value || 0));
  }

  function formatDate(value) {
    return value
      ? new Date(value).toLocaleString('pt-BR')
      : 'Data indisponível';
  }

  const citizensWithoutAccess = citizens.filter(
    citizen => !citizen.auth_user_id && citizen.active
  );

  const totalBalance = profileAccounts.reduce(
    (total, account) => total + Number(account.balance || 0),
    0
  );

  // PERFIL INDIVIDUAL DO CIDADÃO
  if (selectedProfile) {
    return (
      <div className="citizens-section citizens-management">
        <section className="panel-card citizen-create-card">
          <div className="panel-heading">
            <div>
              <h3>Perfil do cidadão</h3>
              <p>Informações e movimentações bancárias.</p>
            </div>

            <button
              type="button"
              className="text-link"
              onClick={() => setSelectedProfile(null)}
            >
              Voltar à lista
            </button>
          </div>

          <div className="citizen-profile citizen-profile-layout">
            <h2>
              {selectedProfile.full_name || selectedProfile.character_name}
            </h2>

            <p>
              Código: <strong>{selectedProfile.citizen_code}</strong>
            </p>

            <p>
              Situação: {selectedProfile.active ? 'Ativo' : 'Inativo'}
            </p>

            <button
  type="button"
  className="text-link"
  onClick={toggleCitizenStatus}
>
  {selectedProfile.active
    ? 'Desativar cidadão'
    : 'Reativar cidadão'}
</button>

            <p>
              Acesso ao banco: {selectedProfile.auth_user_id ? 'Criado' : 'Não criado'}
            </p>

            <p>
              Cadastrado em: {formatDate(selectedProfile.created_at)}
            </p>

            <hr />

            
<div className="panel-heading citizen-data-heading">
  <div>
    <h3>Dados pessoais</h3>
    <p>Informações cadastrais do cidadão.</p>
  </div>

  {!editingProfile && (
    <button
      type="button"
      className="text-link"
      onClick={startEditingProfile}
    >
      Editar dados
    </button>
  )}
</div>

{editingProfile ? (
  <form className="citizen-form" onSubmit={handleSaveProfile}>
    <label>Nome completo *</label>
    <input
      value={profileForm.full_name}
      onChange={e => setProfileForm({
        ...profileForm,
        full_name: e.target.value
      })}
      required
    />

    <label>Nome do personagem *</label>
    <input
      value={profileForm.character_name}
      onChange={e => setProfileForm({
        ...profileForm,
        character_name: e.target.value
      })}
      required
    />

    <label>E-mail</label>
    <input
      type="email"
      value={profileForm.email}
      onChange={e => setProfileForm({
        ...profileForm,
        email: e.target.value
      })}
    />

    <label>Telefone</label>
    <input
      value={profileForm.phone}
      onChange={e => setProfileForm({
        ...profileForm,
        phone: e.target.value
      })}
    />

    <label>Documento</label>
    <input
      value={profileForm.document_number}
      onChange={e => setProfileForm({
        ...profileForm,
        document_number: e.target.value
      })}
    />

    <label>Endereço</label>
    <input
      value={profileForm.address}
      onChange={e => setProfileForm({
        ...profileForm,
        address: e.target.value
      })}
    />

    <label>Cidade</label>
    <input
      value={profileForm.city}
      onChange={e => setProfileForm({
        ...profileForm,
        city: e.target.value
      })}
    />

    <label>Discord ID</label>
    <input
      value={profileForm.discord_id}
      onChange={e => setProfileForm({
        ...profileForm,
        discord_id: e.target.value
      })}
    />

    {profileMessage && (
      <p className="citizen-message">{profileMessage}</p>
    )}

    <button
      type="submit"
      className="login-button citizen-submit"
      disabled={savingProfile}
    >
      {savingProfile ? 'Salvando...' : 'Salvar alterações'}
    </button>

    <button
      type="button"
      className="text-link"
      onClick={() => {
        setEditingProfile(false);
        setProfileMessage('');
      }}
      disabled={savingProfile}
    >
      Cancelar
    </button>
  </form>
) : (
  <>
    <p>Nome: {selectedProfile.full_name || 'Não informado'}</p>
    <p>Nome do personagem: {selectedProfile.character_name || 'Não informado'}</p>
    <p>E-mail: {selectedProfile.email || 'Não informado'}</p>
    <p>Telefone: {selectedProfile.phone || 'Não informado'}</p>
    <p>Documento: {selectedProfile.document_number || 'Não informado'}</p>
    <p>Endereço: {selectedProfile.address || 'Não informado'}</p>
    <p>Cidade: {selectedProfile.city || 'Não informada'}</p>
    <p>Discord: {selectedProfile.discord_id || 'Não informado'}</p>
  </>
)}

          </div>
        </section>

        <section className="panel-card citizen-accounts-card">
          <div className="panel-heading">
            <div>
              <h3>Contas bancárias</h3>
              <p>{profileAccounts.length} conta(s) cadastrada(s)</p>
            </div>
          </div>

          <h2>{formatMoney(totalBalance)}</h2>
          <p>Saldo total do cidadão</p>

          
{profileLoading ? (
  <div className="empty-state">Carregando contas...</div>
) : profileAccounts.length === 0 ? (
  <div className="empty-state">
    Nenhuma conta bancária encontrada.
  </div>
) : (
  <div className="citizens-list">
    {profileAccounts.map(account => (
      <div className="citizen-row" key={account.id}>
        <div className="citizen-avatar">
          <Wallet size={20} />
        </div>

        <div className="citizen-details">
          <strong>{account.account_number}</strong>

          <span>
            {formatMoney(account.balance, account.currency)}
          </span>

          <small>
            Situação: {
              account.status === 'active'
                ? 'Ativa'
                : account.status === 'blocked'
                  ? 'Bloqueada'
                  : 'Encerrada'
            }
          </small>

          {account.status === 'blocked' && account.block_reason && (
            <p>Motivo do bloqueio: {account.block_reason}</p>
          )}

          {account.status !== 'closed' && (
            <button
              type="button"
              className="text-link"
              onClick={() => toggleAccountStatus(account)}
            >
              {account.status === 'active'
                ? 'Bloquear conta'
                : 'Desbloquear conta'}
            </button>
          )}

          {account.status === 'closed' && (
            <small>Esta conta foi encerrada.</small>
          )}
        </div>
      </div>
    ))}
  </div>
)}

{profileMessage && (
  <p className="citizen-message">{profileMessage}</p>
)}

        </section>
      </div>
    );
  }

  return (
    <div className="citizens-section">

      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h3>Novo cidadão</h3>
            <p>Cadastre um cidadão no Banco Esperanza.</p>
          </div>
        </div>

        <form className="citizen-form" onSubmit={handleSubmit}>
          <label>Nome completo *</label>

          <input
            value={fullName}
            onChange={event => setFullName(event.target.value)}
            placeholder="Nome completo do cidadão"
            required
          />

          {message && (
            <p className="citizen-message">{message}</p>
          )}

          <button
            type="submit"
            className="login-button citizen-submit"
            disabled={saving}
          >
            {saving ? 'Cadastrando...' : 'Cadastrar cidadão'}
          </button>
        </form>
      </section>

      <section className="panel-card citizen-access-card">
  <div className="panel-heading">
    <div>
      <h3>Criar acesso ao internet banking</h3>
            <p>Defina uma senha provisória para um cidadão cadastrado.</p>
          </div>
        </div>

        <form className="citizen-form" onSubmit={handleCreateAccess}>
          <label htmlFor="access-citizen">Cidadão *</label>

          <select
            id="access-citizen"
            value={selectedCitizen}
            onChange={event => setSelectedCitizen(event.target.value)}
            required
          >
            <option value="">Selecione um cidadão</option>

            {citizensWithoutAccess.map(citizen => (
              <option key={citizen.id} value={citizen.id}>
                {citizen.full_name || citizen.character_name}
                {' · '}
                {citizen.citizen_code}
              </option>
            ))}
          </select>

          <label htmlFor="temporary-password">
            Senha provisória *
          </label>

          <input
            id="temporary-password"
            type="password"
            value={temporaryPassword}
            onChange={event => setTemporaryPassword(event.target.value)}
            placeholder="Mínimo de 10 caracteres"
            minLength={10}
            autoComplete="new-password"
            required
          />

          <small>
            O cidadão utilizará seu código ESP e esta senha para entrar.
          </small>

          {accessMessage && (
            <p className="citizen-message">{accessMessage}</p>
          )}

          <button
            type="submit"
            className="login-button citizen-submit"
            disabled={creatingAccess || citizensWithoutAccess.length === 0}
          >
            {creatingAccess ? 'Criando acesso...' : 'Criar acesso do cidadão'}
          </button>

          {citizensWithoutAccess.length === 0 && !loading && (
            <small>
              Todos os cidadãos ativos já possuem acesso ou ainda não há cadastros.
            </small>
          )}
        </form>
      </section>

      <section className="panel-card citizen-list-card">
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
    <span>Os cidadãos cadastrados aparecerão aqui.</span>
  </div>
) : (
  <div className="citizens-list">
    {citizens.map(citizen => (
      <div className="citizen-row" key={citizen.id}>
        <div className="citizen-avatar">
          <Users size={20} />
        </div>

        <div className="citizen-details">
          <strong>
            {citizen.full_name || citizen.character_name}
          </strong>

          <span>
            Código: {citizen.citizen_code || 'Não informado'}
          </span>

          <small>
            {citizen.active ? 'Cidadão ativo' : 'Cidadão inativo'}
          </small>

          <button
            type="button"
            className="text-link"
            onClick={() => openCitizenProfile(citizen)}
          >
            Ver perfil
          </button>
        </div>
      </div>
    ))}
  </div>
)}
      </section>
    </div>
  );
}
 // ========================================
// SEÇÃO DE BOLETOS
// ========================================


function BillsSection() {
  const [citizens, setCitizens] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [bills, setBills] = useState([]);

  const [payerId, setPayerId] = useState('');
  const [beneficiaryAccountId, setBeneficiaryAccountId] = useState('');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [message, setMessage] = useState('');

  async function loadData() {
    setLoading(true);

    const [citizensResult, accountsResult, billsResult] =
      await Promise.all([
        supabase
          .from('citizens')
          .select('id, full_name, character_name, citizen_code, active')
          .eq('active', true)
          .order('full_name'),

        supabase
          .from('bank_accounts')
          .select(`
            id,
            account_number,
            status,
            citizens (
              full_name,
              character_name,
              citizen_code
            )
          `)
          .eq('status', 'active')
          .order('account_number'),

        supabase
          .from('bank_bills')
          .select(`
            *,
            citizens:payer_citizen_id (
              full_name,
              character_name,
              citizen_code
            )
          `)
          .order('created_at', { ascending: false })
      ]);

    if (citizensResult.error) {
      setMessage('Erro ao carregar cidadãos: ' + citizensResult.error.message);
    } else {
      setCitizens(citizensResult.data || []);
    }

    if (accountsResult.error) {
      setMessage('Erro ao carregar contas: ' + accountsResult.error.message);
    } else {
      setAccounts(accountsResult.data || []);
    }

    if (billsResult.error) {
      setMessage('Erro ao carregar boletos: ' + billsResult.error.message);
    } else {
      setBills(billsResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');

    if (!payerId || !beneficiaryAccountId) {
      setMessage('Selecione o pagador e a conta beneficiária.');
      return;
    }

    if (!beneficiaryName.trim() || !description.trim()) {
      setMessage('Preencha o beneficiário e a descrição.');
      return;
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setMessage('Informe um valor válido.');
      return;
    }

    if (!dueDate) {
      setMessage('Informe a data de vencimento.');
      return;
    }

    setSaving(true);

    const { error } = await supabase.rpc('create_bank_bill', {
      p_payer_citizen_id: payerId,
      p_beneficiary_name: beneficiaryName.trim(),
      p_beneficiary_account_id: beneficiaryAccountId,
      p_description: description.trim(),
      p_amount: numericAmount,
      p_due_date: dueDate
    });

    if (error) {
      console.error('Erro ao emitir boleto:', error);
      setMessage('Erro ao emitir boleto: ' + error.message);
    } else {
      setMessage('Boleto emitido com sucesso!');
      setPayerId('');
      setBeneficiaryAccountId('');
      setBeneficiaryName('');
      setDescription('');
      setAmount('');
      setDueDate('');
      await loadData();
    }

    setSaving(false);
  }

  async function handleCancelBill(bill) {
    const confirmed = window.confirm(
      `Deseja realmente cancelar este boleto?\n\n` +
      `Número: ${bill.bill_number}\n` +
      `Beneficiário: ${bill.beneficiary_name}\n\n` +
      `Essa operação não poderá ser desfeita.`
    );

    if (!confirmed) return;

    setMessage('');
    setCancellingId(bill.id);

    const { error } = await supabase.rpc('cancel_bank_bill', {
      p_bill_id: bill.id
    });

    if (error) {
      console.error('Erro ao cancelar boleto:', error);
      setMessage('Erro ao cancelar boleto: ' + error.message);
    } else {
      setMessage('Boleto cancelado com sucesso!');
      await loadData();
    }

    setCancellingId(null);
  }

  function formatMoney(value) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(value || 0) / 100);
  }

  return (
  <div className="citizens-section bills-management">
      <section className="panel-card bill-form-card">
        <div className="panel-heading">
          <div>
            <h3>Emitir boleto</h3>
            <p>Crie uma cobrança para um cidadão de Esperanza.</p>
          </div>
        </div>

        <form className="citizen-form" onSubmit={handleSubmit}>
          <label>Pagador *</label>

          <select
            value={payerId}
            onChange={event => setPayerId(event.target.value)}
            required
          >
            <option value="">Selecione o cidadão</option>
            {citizens.map(citizen => (
              <option key={citizen.id} value={citizen.id}>
                {citizen.full_name || citizen.character_name}
                {' · '}
                {citizen.citizen_code}
              </option>
            ))}
          </select>

          <label>Nome do beneficiário *</label>

          <input
            value={beneficiaryName}
            onChange={event => setBeneficiaryName(event.target.value)}
            placeholder="Nome da empresa ou pessoa"
            required
          />

          <label>Conta que receberá o pagamento *</label>

          <select
            value={beneficiaryAccountId}
            onChange={event => setBeneficiaryAccountId(event.target.value)}
            required
          >
            <option value="">Selecione a conta beneficiária</option>
            {accounts.map(account => (
              <option key={account.id} value={account.id}>
                {account.citizens?.full_name ||
                  account.citizens?.character_name ||
                  'Titular não identificado'}
                {' · Conta '}
                {account.account_number}
              </option>
            ))}
          </select>

          <label>Descrição *</label>

          <input
            value={description}
            onChange={event => setDescription(event.target.value)}
            placeholder="Ex.: Conta de energia, aluguel..."
            required
          />

          <label>Valor (USD) *</label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={event => setAmount(event.target.value)}
            placeholder="0.00"
            required
          />

          <label>Data de vencimento *</label>

          <input
            type="date"
            min={new Date().toLocaleDateString('en-CA')}
            value={dueDate}
            onChange={event => setDueDate(event.target.value)}
            required
          />

          {message && (
            <p className="citizen-message">{message}</p>
          )}

          <button
            type="submit"
            className="login-button citizen-submit"
            disabled={saving || loading || cancellingId !== null}
          >
            {saving ? 'Emitindo boleto...' : 'Emitir boleto'}
          </button>
        </form>
      </section>

      <section className="panel-card bill-list-card">
        <div className="panel-heading">
          <div>
            <h3>Boletos emitidos</h3>
            <p>{bills.length} boleto(s) registrado(s)</p>
          </div>

          <button
            type="button"
            className="text-link"
            onClick={loadData}
            disabled={loading || cancellingId !== null}
          >
            Atualizar
          </button>
        </div>

        {loading ? (
          <div className="empty-state">Carregando boletos...</div>
        ) : bills.length === 0 ? (
          <div className="empty-state">
            Nenhum boleto emitido até o momento.
          </div>
        ) : (
          <div className="citizens-list">
            {bills.map(bill => (
              <div className="citizen-row" key={bill.id}>
                <div className="citizen-avatar">
                  <FileText size={20} />
                </div>

                <div className="citizen-details">
                  <strong>{bill.beneficiary_name}</strong>

                  <span>{bill.bill_number}</span>

                  <small>
                    Pagador: {bill.citizens?.full_name ||
                      bill.citizens?.character_name ||
                      'Não identificado'}
                  </small>

                  <small>{bill.description}</small>

                  <strong>{formatMoney(bill.amount_cents)}</strong>

                  <small>
                    Vencimento: {new Date(
                      bill.due_date + 'T12:00:00'
                    ).toLocaleDateString('pt-BR')}
                  </small>

                  <small>
                    Situação: {
                      bill.status === 'paid'
                        ? 'Pago'
                        : bill.status === 'overdue'
                          ? 'Vencido'
                          : bill.status === 'cancelled'
                            ? 'Cancelado'
                            : 'Pendente'
                    }
                  </small>

                  {(bill.status === 'pending' ||
                    bill.status === 'overdue') && (
                    <button
                      type="button"
                      className="text-link"
                      disabled={cancellingId !== null}
                      onClick={() => handleCancelBill(bill)}
                    >
                      {cancellingId === bill.id
                        ? 'Cancelando...'
                        : 'Cancelar boleto'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ========================================
// SEÇÃO DE CONTAS BANCÁRIAS
// ========================================


function AccountsSection() {
  const [citizens, setCitizens] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [citizenId, setCitizenId] = useState('');
  const [initialBalance, setInitialBalance] = useState('0');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadData() {
    setLoading(true);
    setMessage('');

    const [
      citizensResult,
      accountsResult,
      businessesResult
    ] = await Promise.all([
      supabase
        .from('citizens')
        .select('id, full_name, character_name, citizen_code, active')
        .eq('active', true)
        .order('full_name', { ascending: true }),

      supabase
        .from('bank_accounts')
        .select(`
          id,
          citizen_id,
          business_id,
          account_number,
          balance,
          currency,
          status,
          created_at
        `)
        .order('created_at', { ascending: false }),

      supabase
        .from('businesses')
        .select('id, name, business_type, owner_citizen_id, status')
    ]);

    if (citizensResult.error) {
      setMessage(
        'Erro ao carregar cidadãos: ' + citizensResult.error.message
      );
    }

    if (accountsResult.error) {
      setMessage(
        'Erro ao carregar contas: ' + accountsResult.error.message
      );
    }

    if (businessesResult.error) {
      setMessage(
        'Erro ao carregar estabelecimentos: ' +
        businessesResult.error.message
      );
    }

    const citizenList = citizensResult.data || [];
    const accountList = accountsResult.data || [];
    const businessList = businessesResult.data || [];

    const citizenMap = {};
    citizenList.forEach(citizen => {
      citizenMap[citizen.id] = citizen;
    });

    const businessMap = {};
    businessList.forEach(business => {
      businessMap[business.id] = business;
    });

    setCitizens(citizenList);

    setAccounts(
      accountList.map(account => ({
        ...account,
        citizens: citizenMap[account.citizen_id] || null,
        business: businessMap[account.business_id] || null
      }))
    );

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');

    if (!citizenId) {
      setMessage('Selecione um cidadão.');
      return;
    }

    const balance = Number(initialBalance);

    if (!Number.isFinite(balance) || balance < 0) {
      setMessage('Informe um saldo inicial válido.');
      return;
    }

    setSaving(true);

    const { data, error } = await supabase
      .from('bank_accounts')
      .insert([{
        citizen_id: citizenId,
        business_id: null,
        balance,
        currency: 'USD',
        status: 'active'
      }])
      .select('account_number')
      .single();

    if (error) {
      setMessage('Erro ao criar conta: ' + error.message);
    } else {
      setMessage(
        `Conta criada com sucesso! Número: ${data.account_number}`
      );

      setCitizenId('');
      setInitialBalance('0');
      await loadData();
    }

    setSaving(false);
  }

  function formatMoney(value) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(value || 0));
  }

  return (
    <div className="accounts-section accounts-management">
      <section className="panel-card account-create-card">
        <div className="panel-heading">
          <div>
            <h3>Abrir conta bancária</h3>
            <p>Crie uma conta pessoal para um cidadão cadastrado.</p>
          </div>
        </div>

        {citizens.length === 0 && !loading ? (
          <div className="empty-state">
            <Users size={28} />
            <strong>Nenhum cidadão disponível</strong>
            <span>Cadastre um cidadão antes de abrir uma conta.</span>
          </div>
        ) : (
          <form className="citizen-form" onSubmit={handleSubmit}>
            <label htmlFor="account-citizen">
              Titular da conta *
            </label>

            <select
              id="account-citizen"
              value={citizenId}
              onChange={event => setCitizenId(event.target.value)}
              required
            >
              <option value="">Selecione um cidadão</option>

              {citizens.map(citizen => (
                <option key={citizen.id} value={citizen.id}>
                  {citizen.full_name || citizen.character_name}
                  {' · '}
                  {citizen.citizen_code || 'Sem código'}
                </option>
              ))}
            </select>

            <label htmlFor="initial-balance">
              Depósito inicial (USD)
            </label>

            <input
              id="initial-balance"
              type="number"
              min="0"
              step="0.01"
              value={initialBalance}
              onChange={event => setInitialBalance(event.target.value)}
            />

            {message && (
              <p className="citizen-message">{message}</p>
            )}

            <button
              type="submit"
              className="login-button citizen-submit"
              disabled={saving || loading || citizens.length === 0}
            >
              {saving ? 'Criando conta...' : 'Abrir conta bancária'}
            </button>
          </form>
        )}
      </section>

      <section className="panel-card account-list-card">
        <div className="panel-heading">
          <div>
            <h3>Contas bancárias</h3>
            <p>{accounts.length} conta(s) encontrada(s)</p>
          </div>

          <button
            type="button"
            className="text-link"
            onClick={loadData}
            disabled={loading}
          >
            Atualizar
          </button>
        </div>

        {message && (
          <p className="citizen-message">{message}</p>
        )}

        {loading ? (
          <div className="empty-state">
            Carregando contas bancárias...
          </div>
        ) : accounts.length === 0 ? (
          <div className="empty-state">
            <Wallet size={28} />
            <strong>Nenhuma conta bancária</strong>
            <span>As contas abertas aparecerão aqui.</span>
          </div>
        ) : (
          <div className="citizens-list">
            {accounts.map(account => {
              const holder = account.citizens;
              const business = account.business;

              const holderName = business
                ? business.name
                : holder?.full_name ||
                  holder?.character_name ||
                  'Titular não identificado';

              return (
                <div className="citizen-row account-row" key={account.id}>
                  <div className="citizen-avatar account-avatar">
                    <Wallet size={20} />
                  </div>

                  <div className="citizen-details account-details">
                    <strong>{holderName}</strong>

                    <span>
                      {business
                        ? `Conta comercial · ${business.business_type}`
                        : 'Conta pessoal'}
                    </span>

                    <span>Conta: {account.account_number}</span>

                    {business ? (
                      <span>
                        Proprietário: {
                          citizens.find(
                            citizen =>
                              citizen.id === business.owner_citizen_id
                          )?.character_name || 'Não identificado'
                        }
                      </span>
                    ) : (
                      <span>
                        Código: {holder?.citizen_code || 'Não informado'}
                      </span>
                    )}

                    <strong>{formatMoney(account.balance)}</strong>

                    <small>
                      {account.status === 'active'
                        ? 'Conta ativa'
                        : account.status === 'blocked'
                          ? 'Conta bloqueada'
                          : 'Conta encerrada'}
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function FinancialOperationsSection({ salaryOnly = false }) {
  const [accounts, setAccounts] = useState([]);
  const [transactionType, setTransactionType] = useState(
    salaryOnly ? 'salary' : 'transfer'
  );
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState(false);
  const [receipt, setReceipt] = useState(null);

  async function loadAccounts() {
    setLoading(true);

    const { data, error } = await supabase
      .from('bank_accounts')
      .select(`
        id,
        account_number,
        balance,
        currency,
        status,
        citizens (
          full_name,
          character_name,
          citizen_code
        )
      `)
      .eq('status', 'active')
      .order('account_number');

    if (error) {
  setMessage('Erro ao carregar contas: ' + error.message);
  setMessageError(true);
} else {
  setAccounts(data || []);
}

    setLoading(false);
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  const needsOrigin = (
    transactionType === 'transfer' ||
    transactionType === 'withdrawal'
  );

  const needsDestination = (
    transactionType === 'transfer' ||
    transactionType === 'deposit' ||
    transactionType === 'salary'
  );

  function formatMoney(value) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(value || 0));
  }

  function getAccountLabel(account) {
    const holder = account.citizens;
    const name = holder?.full_name ||
      holder?.character_name ||
      'Titular não identificado';

    return `${account.account_number} · ${name} · ${formatMoney(account.balance)}`;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage('');
    setMessageError(false);

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setMessage('Informe um valor válido.');
      setMessageError(true);
      return;
    }

    if (Math.round(numericAmount * 100) !== numericAmount * 100) {
      setMessage('Utilize no máximo duas casas decimais.');
      setMessageError(true);
      return;
    }

    if (needsOrigin && !fromAccountId) {
      setMessage('Selecione a conta de origem.');
      setMessageError(true);
      return;
    }

    if (needsDestination && !toAccountId) {
      setMessage('Selecione a conta de destino.');
      setMessageError(true);
      return;
    }

    if (
      transactionType === 'transfer' &&
      fromAccountId === toAccountId
    ) {
      setMessage('As contas de origem e destino devem ser diferentes.');
      setMessageError(true);
      return;
    }

    const origin = accounts.find(
      account => account.id === fromAccountId
    );

    if (
      needsOrigin &&
      origin &&
      numericAmount > Number(origin.balance)
    ) {
      setMessage('Saldo insuficiente na conta de origem.');
      setMessageError(true);
      return;
    }

    setSaving(true);

    const { data, error } = await supabase.rpc(
      'execute_transaction',
      {
        p_transaction_type: transactionType,
        p_from_account_id: needsOrigin ? fromAccountId : null,
        p_to_account_id: needsDestination ? toAccountId : null,
        p_amount: numericAmount,
        p_description: description.trim() || null
      }
    );

    if (error) {
      console.error('Erro na movimentação:', error);
      setMessage(
        'Não foi possível realizar a operação: ' + error.message
      );
      setMessageError(true);
    } else {
  const { data: transactionData, error: receiptError } =
    await supabase
      .from('transactions')
      .select(`
        id,
        transaction_type,
        amount_cents,
        description,
        status,
        created_at,
        from_account_id,
        to_account_id
      `)
      .eq('id', data)
      .single();

  if (receiptError) {
    console.error('Erro ao carregar comprovante:', receiptError);

    setMessage(
      `Operação realizada! Código: ${data}. Não foi possível carregar o comprovante.`
    );
    setMessageError(false);
  } else {
    setReceipt({
      ...transactionData,
      origin: accounts.find(
        account => account.id === transactionData.from_account_id
      ),
      destination: accounts.find(
        account => account.id === transactionData.to_account_id
      )
    });

    setMessage('Operação realizada com sucesso!');
    setMessageError(false);
  }

  setFromAccountId('');
  setToAccountId('');
  setAmount('');
  setDescription('');

  await loadAccounts();
}

    setSaving(false);
  }

  const title = salaryOnly
    ? 'Pagamento de salários'
    : 'Movimentações bancárias';

  return (
    <div className="accounts-section financial-operations-section">
  <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h3>{title}</h3>
            <p>
              {salaryOnly
                ? 'Credite salários diretamente nas contas dos cidadãos.'
                : 'Realize depósitos, saques e transferências.'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            Carregando contas bancárias...
          </div>
        ) : accounts.length === 0 ? (
          <div className="empty-state">
            <Wallet size={28} />
            <strong>Nenhuma conta ativa disponível</strong>
            <span>Cadastre uma conta antes de realizar operações.</span>
          </div>
        ) : (
          <form className="citizen-form" onSubmit={handleSubmit}>
            {!salaryOnly && (
              <>
                <label htmlFor="transaction-type">
                  Tipo de movimentação *
                </label>

                <select
                  id="transaction-type"
                  value={transactionType}
                  onChange={event => {
                    setTransactionType(event.target.value);
                    setFromAccountId('');
                    setToAccountId('');
                    setMessage('');
                  }}
                >
                  <option value="transfer">Transferência</option>
                  <option value="deposit">Depósito</option>
                  <option value="withdrawal">Saque</option>
                </select>
              </>
            )}

            {salaryOnly && (
              <>
                <label>Tipo de movimentação</label>
                <input value="Pagamento de salário" disabled />
              </>
            )}

            {needsOrigin && (
              <>
                <label htmlFor="origin-account">
                  Conta de origem *
                </label>

                <select
                  id="origin-account"
                  value={fromAccountId}
                  onChange={event => setFromAccountId(event.target.value)}
                  required
                >
                  <option value="">Selecione a conta de origem</option>

                  {accounts.map(account => (
                    <option key={account.id} value={account.id}>
                      {getAccountLabel(account)}
                    </option>
                  ))}
                </select>
              </>
            )}

            {needsDestination && (
              <>
                <label htmlFor="destination-account">
                  Conta de destino *
                </label>

                <select
                  id="destination-account"
                  value={toAccountId}
                  onChange={event => setToAccountId(event.target.value)}
                  required
                >
                  <option value="">Selecione a conta de destino</option>

                  {accounts
                    .filter(account =>
                      transactionType !== 'transfer' ||
                      account.id !== fromAccountId
                    )
                    .map(account => (
                      <option key={account.id} value={account.id}>
                        {getAccountLabel(account)}
                      </option>
                    ))}
                </select>
              </>
            )}

            <label htmlFor="transaction-amount">
              Valor (USD) *
            </label>

            <input
              id="transaction-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={event => setAmount(event.target.value)}
              placeholder="0.00"
              required
            />

            <label htmlFor="transaction-description">
              Descrição
            </label>

            <input
              id="transaction-description"
              type="text"
              maxLength={200}
              value={description}
              onChange={event => setDescription(event.target.value)}
              placeholder={
                salaryOnly
                  ? 'Ex.: Salário mensal'
                  : 'Ex.: Transferência entre contas'
              }
            />

            {message && (
              <p
                className="citizen-message"
                style={{
                  color: messageError ? '#b42318' : '#16804a'
                }}
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              className="login-button citizen-submit"
              disabled={saving || loading}
            >
              {saving
                ? 'Processando...'
                : salaryOnly
                  ? 'Pagar salário'
                  : 'Confirmar movimentação'}
            </button>
          </form>
        )}
        
{receipt && (
  <>
    <div className="transaction-receipt">
      <div className="receipt-header">
        <Wallet size={28} />
        <h3>BANCO ESPERANZA</h3>
        <span>COMPROVANTE DE OPERAÇÃO</span>
      </div>

      <div className="receipt-divider" />

      <p>
        <strong>Código da operação:</strong>
        <br />
        {receipt.id}
      </p>

      <p>
        <strong>Tipo:</strong>
        <br />
        {{
          deposit: 'Depósito',
          withdrawal: 'Saque',
          transfer: 'Transferência',
          salary: 'Pagamento de salário'
        }[receipt.transaction_type]}
      </p>

      <p>
        <strong>Valor:</strong>
        <br />
        {formatMoney(receipt.amount_cents / 100)}
      </p>

      {receipt.origin && (
        <p>
          <strong>Conta de origem:</strong>
          <br />
          {receipt.origin.account_number} · {
            receipt.origin.citizens?.full_name ||
            receipt.origin.citizens?.character_name
          }
        </p>
      )}

      {receipt.destination && (
        <p>
          <strong>Conta de destino:</strong>
          <br />
          {receipt.destination.account_number} · {
            receipt.destination.citizens?.full_name ||
            receipt.destination.citizens?.character_name
          }
        </p>
      )}

      <p>
        <strong>Descrição:</strong>
        <br />
        {receipt.description || 'Não informada'}
      </p>

      <p>
        <strong>Data:</strong>
        <br />
        {new Date(receipt.created_at).toLocaleString('pt-BR')}
      </p>

      <p>
        <strong>Status:</strong> {receipt.status}
      </p>

      <div className="receipt-divider" />

      <strong>Banco Esperanza · ES · USD</strong>
    </div>

    <div className="receipt-actions">
      <button
        type="button"
        onClick={() => window.print()}
      >
        Baixar PDF
      </button>

      <button
        type="button"
        onClick={async () => {
          const element = document.querySelector('.transaction-receipt');

          if (!element || !window.html2canvas) {
            alert('Não foi possível gerar a imagem.');
            return;
          }

          const canvas = await window.html2canvas(element, {
            scale: 2,
            backgroundColor: '#ffffff'
          });

          const link = document.createElement('a');
          link.download = `comprovante-esperanza-${receipt.id}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
        }}
      >
        Baixar PNG
      </button>
    </div>
  </>
)}

      </section>

      <section className="panel-card">
  <div className="panel-heading">
    <div>
      <h3>Contas bancárias</h3>
            <p>{accounts.length} conta(s) ativa(s)</p>
          </div>

          <button
            type="button"
            className="text-link"
            onClick={loadAccounts}
            disabled={loading}
          >
            Atualizar
          </button>
        </div>

        <div className="citizens-list">
          {accounts.map(account => (
            <div className="citizen-row account-row" key={account.id}>
              <div className="citizen-avatar account-avatar">
  <Wallet size={20} />
</div>

              <div className="citizen-details account-details">
                <strong>
                  {account.citizens?.full_name ||
                    account.citizens?.character_name ||
                    'Titular não identificado'}
                </strong>

                <span>{account.account_number}</span>

                <span>
                  Código: {account.citizens?.citizen_code || 'Não informado'}
                </span>

                <strong>{formatMoney(account.balance)}</strong>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ========================================
// HISTÓRICO DE TRANSAÇÕES
// ========================================


function TransactionHistorySection() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  async function loadTransactions() {
    setLoading(true);
    setMessage('');

    const { data, error } = await supabase
      .from('transactions')
      .select(`
        id,
        transaction_type,
        amount_cents,
        description,
        status,
        created_at,
        from_account:bank_accounts!transactions_from_account_id_fkey (
          account_number,
          citizens (
            full_name,
            character_name,
            citizen_code
          )
        ),
        to_account:bank_accounts!transactions_to_account_id_fkey (
          account_number,
          citizens (
            full_name,
            character_name,
            citizen_code
          )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Erro ao carregar transações:', error);
      setMessage('Erro ao carregar histórico: ' + error.message);
    } else {
      setTransactions(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  function formatMoney(cents) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(cents || 0) / 100);
  }

  function formatDate(value) {
    return new Date(value).toLocaleString('pt-BR');
  }

  function accountDescription(account) {
    if (!account) return 'Conta externa';

    const holder = account.citizens;
    const name = holder?.full_name ||
      holder?.character_name ||
      'Titular não identificado';

    return `${account.account_number} · ${name}`;
  }

  function transactionLabel(type) {
    const labels = {
      deposit: 'Depósito',
      withdrawal: 'Saque',
      transfer: 'Transferência',
      salary: 'Salário',
      adjustment: 'Ajuste'
    };

    return labels[type] || type;
  }

  const filteredTransactions = transactions.filter(transaction => {
    const origin = transaction.from_account;
    const destination = transaction.to_account;

    const searchText = [
      transaction.description,
      origin?.account_number,
      destination?.account_number,
      origin?.citizens?.full_name,
      origin?.citizens?.character_name,
      origin?.citizens?.citizen_code,
      destination?.citizens?.full_name,
      destination?.citizens?.character_name,
      destination?.citizens?.citizen_code
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesType =
      typeFilter === 'all' ||
      transaction.transaction_type === typeFilter;

    const matchesStatus =
      statusFilter === 'all' ||
      transaction.status === statusFilter;

    const transactionDate = transaction.created_at.slice(0, 10);

    const matchesStartDate =
      !startDate || transactionDate >= startDate;

    const matchesEndDate =
      !endDate || transactionDate <= endDate;

    return (
      matchesSearch &&
      matchesType &&
      matchesStatus &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  function clearFilters() {
    setSearch('');
    setTypeFilter('all');
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
  }

  return (
  <section className="panel-card transaction-history-panel">
      <div className="panel-heading">
        <div>
          <h3>Histórico de transações</h3>
          <p>
            {filteredTransactions.length} de {transactions.length}
            {' '}movimentação(ões) exibida(s).
          </p>
        </div>

        <button
          type="button"
          className="text-link"
          onClick={loadTransactions}
          disabled={loading}
        >
          Atualizar
        </button>
      </div>

      <div className="citizen-form transaction-filters">
        <label htmlFor="transaction-search">
          Buscar cidadão ou conta
        </label>

        <input
          id="transaction-search"
          type="text"
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Nome, código, conta ou descrição..."
        />

        <label htmlFor="history-type">
          Tipo de movimentação
        </label>

        <select
          id="history-type"
          value={typeFilter}
          onChange={event => setTypeFilter(event.target.value)}
        >
          <option value="all">Todas as movimentações</option>
          <option value="deposit">Depósitos</option>
          <option value="withdrawal">Saques</option>
          <option value="transfer">Transferências</option>
          <option value="salary">Salários</option>
          <option value="adjustment">Ajustes</option>
        </select>

        <label htmlFor="history-status">
          Status
        </label>

        <select
          id="history-status"
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
        >
          <option value="all">Todos os status</option>
          <option value="completed">Concluídas</option>
          <option value="pending">Pendentes</option>
          <option value="failed">Falharam</option>
          <option value="cancelled">Canceladas</option>
        </select>

        <label htmlFor="history-start">
          Data inicial
        </label>

        <input
          id="history-start"
          type="date"
          value={startDate}
          max={endDate || undefined}
          onChange={event => setStartDate(event.target.value)}
        />

        <label htmlFor="history-end">
          Data final
        </label>

        <input
          id="history-end"
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={event => setEndDate(event.target.value)}
        />

        <button
          type="button"
          className="text-link"
          onClick={clearFilters}
        >
          Limpar filtros
        </button>
      </div>

      {loading ? (
        <div className="empty-state">
          Carregando histórico...
        </div>
      ) : message ? (
        <div className="empty-state">{message}</div>
      ) : filteredTransactions.length === 0 ? (
        <div className="empty-state">
          <History size={28} />
          <strong>Nenhuma movimentação encontrada</strong>
          <span>Experimente alterar os filtros.</span>
        </div>
      ) : (
        <div className="citizens-list transaction-list">
          {filteredTransactions.map(transaction => (
            <div className="citizen-row transaction-row" key={transaction.id}>
              <div className="citizen-avatar transaction-avatar">
  <History size={20} />
</div>

              <div className="citizen-details transaction-details">
                <strong>
                  {transactionLabel(transaction.transaction_type)}
                </strong>

                <span>
                  Origem: {accountDescription(transaction.from_account)}
                </span>

                <span>
                  Destino: {accountDescription(transaction.to_account)}
                </span>

                <strong>
                  {formatMoney(transaction.amount_cents)}
                </strong>

                <small>
                  {transaction.description || 'Sem descrição'}
                  {' · '}
                  {formatDate(transaction.created_at)}
                </small>

                <small>
                  Status: {transaction.status === 'completed'
                    ? 'Concluída'
                    : transaction.status}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ========================================
// PAINEL DO CIDADÃO
// ========================================


function CitizenBillsSection({ citizen, accounts, onPaymentSuccess }) {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [selectedAccounts, setSelectedAccounts] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [receiptLoadingId, setReceiptLoadingId] = useState(null);

  const activeAccounts = accounts.filter(
    account => account.status === 'active'
  );

  async function loadBills() {
    if (!citizen) return;

    setLoading(true);

    const { data, error: billsError } = await supabase
      .from('bank_bills')
      .select('*')
      .eq('payer_citizen_id', citizen.id)
      .order('created_at', { ascending: false });

    if (billsError) {
      console.error('Erro ao carregar boletos:', billsError);
      setError('Não foi possível carregar seus boletos.');
    } else {
      setBills(data || []);
      setError('');
    }

    setLoading(false);
  }

  useEffect(() => {
    loadBills();
  }, [citizen.id]);

  function formatMoney(cents) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(cents || 0) / 100);
  }

  function formatDate(value) {
    if (!value) return 'Não disponível';

    return new Date(value + 'T12:00:00').toLocaleDateString('pt-BR');
  }

  async function handlePayment(bill) {
    setMessage('');
    setError('');

    const fromAccountId = selectedAccounts[bill.id];

    if (!fromAccountId) {
      setError('Selecione a conta que será utilizada para pagar.');
      return;
    }

    const confirmed = window.confirm(
      `Confirma o pagamento de ${formatMoney(bill.amount_cents)}?\n\n` +
      `Beneficiário: ${bill.beneficiary_name}\n` +
      `Boleto: ${bill.bill_number}`
    );

    if (!confirmed) return;

    setProcessingId(bill.id);

    const { data, error: paymentError } = await supabase.rpc(
      'pay_bank_bill',
      {
        p_bill_id: bill.id,
        p_from_account_id: fromAccountId
      }
    );

    if (paymentError) {
      console.error('Erro ao pagar boleto:', paymentError);
      setError('Não foi possível pagar o boleto: ' + paymentError.message);
      setProcessingId(null);
      return;
    }

    setMessage('Boleto pago com sucesso! Operação: ' + data);

    await loadBills();
    await onPaymentSuccess();

    setProcessingId(null);
  }

  async function handleViewReceipt(bill) {
    setError('');
    setReceipt(null);
    setReceiptLoadingId(bill.id);

    if (!bill.transaction_id) {
      setError('Não foi possível localizar a transação deste boleto.');
      setReceiptLoadingId(null);
      return;
    }

    const { data, error: transactionError } = await supabase
      .from('transactions')
      .select(`
        id,
        transaction_type,
        amount_cents,
        description,
        status,
        created_at,
        from_account:bank_accounts!transactions_from_account_id_fkey (
          account_number
        ),
        to_account:bank_accounts!transactions_to_account_id_fkey (
          account_number
        )
      `)
      .eq('id', bill.transaction_id)
      .single();

    if (transactionError || !data) {
      console.error('Erro ao carregar comprovante:', transactionError);
      setError('Não foi possível carregar os dados do comprovante.');
      setReceiptLoadingId(null);
      return;
    }

    setReceipt({
      ...data,
      bill_number: bill.bill_number,
      beneficiary_name: bill.beneficiary_name,
      payer_name: citizen.full_name || citizen.character_name,
      due_date: bill.due_date,
      paid_at: bill.paid_at
    });

    setReceiptLoadingId(null);
  }

  function printReceipt() {
    window.print();
  }

  return (
    <section className="panel-card">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          .bill-receipt-print,
          .bill-receipt-print * {
            visibility: visible !important;
          }

          .bill-receipt-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 30px !important;
            background: white !important;
            color: #111 !important;
            box-shadow: none !important;
            border: none !important;
          }

          .bill-receipt-actions {
            display: none !important;
          }
        }
      `}</style>

      <div className="panel-heading">
        <div>
          <h3>Meus boletos</h3>
          <p>Consulte e pague suas cobranças.</p>
        </div>

        <button
          type="button"
          className="text-link"
          onClick={loadBills}
          disabled={loading}
        >
          Atualizar
        </button>
      </div>

      {message && (
        <p className="citizen-message">{message}</p>
      )}

      {error && (
        <p className="citizen-message">{error}</p>
      )}

      {loading ? (
        <div className="empty-state">
          Carregando seus boletos...
        </div>
      ) : bills.length === 0 ? (
        <div className="empty-state">
          Nenhum boleto encontrado.
        </div>
      ) : (
        <div className="citizens-list">
          {bills.map(bill => {
            const isOverdue =
              bill.status === 'pending' &&
              bill.due_date < new Date().toLocaleDateString('en-CA');

            const canPay =
              bill.status === 'pending' ||
              bill.status === 'overdue';

            return (
              <div className="citizen-row" key={bill.id}>
                <div className="citizen-avatar">
                  <FileText size={20} />
                </div>

                <div className="citizen-details">
                  <strong>{bill.beneficiary_name}</strong>

                  <small>{bill.bill_number}</small>

                  <small>{bill.description}</small>

                  <strong>
                    {formatMoney(bill.amount_cents)}
                  </strong>

                  <small>
                    Vencimento: {formatDate(bill.due_date)}
                  </small>

                  <small>
                    Situação: {
                      bill.status === 'paid'
                        ? 'Pago'
                        : bill.status === 'cancelled'
                          ? 'Cancelado'
                          : bill.status === 'overdue' || isOverdue
                            ? 'Vencido'
                            : 'Pendente'
                    }
                  </small>

                  {canPay && (
                    <>
                      <label>Conta para pagamento</label>

                      <select
                        value={selectedAccounts[bill.id] || ''}
                        onChange={event =>
                          setSelectedAccounts(previous => ({
                            ...previous,
                            [bill.id]: event.target.value
                          }))
                        }
                      >
                        <option value="">
                          Selecione sua conta
                        </option>

                        {activeAccounts.map(account => (
                          <option
                            key={account.id}
                            value={account.id}
                          >
                            {account.account_number}
                            {' · '}
                            {formatMoney(
                              Math.round(Number(account.balance) * 100)
                            )}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="login-button"
                        disabled={
                          processingId !== null ||
                          activeAccounts.length === 0
                        }
                        onClick={() => handlePayment(bill)}
                      >
                        {processingId === bill.id
                          ? 'Processando pagamento...'
                          : 'Pagar boleto'}
                      </button>
                    </>
                  )}

                  {bill.status === 'paid' && (
                    <>
                      <small>
                        Pago em: {bill.paid_at
                          ? new Date(bill.paid_at).toLocaleString('pt-BR')
                          : 'Data não disponível'}
                      </small>

                      <button
                        type="button"
                        className="login-button"
                        disabled={receiptLoadingId !== null}
                        onClick={() => handleViewReceipt(bill)}
                      >
                        {receiptLoadingId === bill.id
                          ? 'Carregando comprovante...'
                          : 'Ver comprovante'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {receipt && (
        <>
          <div className="transaction-receipt bill-receipt-print">
            <div className="receipt-header">
              <Landmark size={32} />
              <h3>BANCO ESPERANZA</h3>
              <span>COMPROVANTE DE PAGAMENTO DE BOLETO</span>
            </div>

            <div className="receipt-divider" />

            <p>
              <strong>Número do boleto:</strong>
              <br />
              {receipt.bill_number}
            </p>

            <p>
              <strong>Código da transação:</strong>
              <br />
              {receipt.id}
            </p>

            <div className="receipt-divider" />

            <p>
              <strong>Pagador:</strong>
              <br />
              {receipt.payer_name}
            </p>

            <p>
              <strong>Beneficiário:</strong>
              <br />
              {receipt.beneficiary_name}
            </p>

            <p>
              <strong>Valor pago:</strong>
              <br />
              {formatMoney(receipt.amount_cents)}
            </p>

            <p>
              <strong>Conta de origem:</strong>
              <br />
              {receipt.from_account?.account_number || 'Não disponível'}
            </p>

            <p>
              <strong>Conta de destino:</strong>
              <br />
              {receipt.to_account?.account_number || 'Não disponível'}
            </p>

            <p>
              <strong>Vencimento:</strong>
              <br />
              {formatDate(receipt.due_date)}
            </p>

            <p>
              <strong>Data e horário do pagamento:</strong>
              <br />
              {receipt.paid_at
                ? new Date(receipt.paid_at).toLocaleString('pt-BR')
                : new Date(receipt.created_at).toLocaleString('pt-BR')}
            </p>

            <p>
              <strong>Descrição:</strong>
              <br />
              {receipt.description || 'Pagamento de boleto'}
            </p>

            <p>
              <strong>Status:</strong>
              <br />
              {receipt.status === 'completed' ? 'Concluído' : receipt.status}
            </p>

            <div className="receipt-divider" />

            <strong>Banco Esperanza · ES · USD</strong>

            <small>
              Comprovante eletrônico de operação bancária fictícia.
            </small>
          </div>

          <div className="receipt-actions bill-receipt-actions">
            <button
              type="button"
              onClick={printReceipt}
            >
              <FileText size={16} />
              Imprimir / Salvar PDF
            </button>

            <button
              type="button"
              onClick={() => setReceipt(null)}
            >
              Fechar comprovante
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function CitizenDashboard({ user, onLogout }) {
  const [citizen, setCitizen] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadCitizenData() {
      setLoading(true);

      const { data: citizenData, error: citizenError } = await supabase
        .from('citizens')
        .select('id, full_name, character_name, citizen_code, active')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      if (!mounted) return;

      if (citizenError || !citizenData) {
        setMessage('Não foi possível localizar seu cadastro de cidadão.');
        setLoading(false);
        return;
      }

      if (!citizenData.active) {
        setMessage('Seu cadastro está inativo. Entre em contato com o banco.');
        setLoading(false);
        return;
      }

      setCitizen(citizenData);

      const { data: accountData, error: accountError } = await supabase
        .from('bank_accounts')
        .select('id, account_number, balance, currency, status, created_at, block_reason')
        .eq('citizen_id', citizenData.id)
        .order('created_at', { ascending: false });

      if (!mounted) return;

      if (accountError) {
        setMessage('Não foi possível carregar suas contas bancárias.');
      } else {
        setAccounts(accountData || []);
      }

      setLoading(false);
    }

    loadCitizenData();

    return () => {
      mounted = false;
    };
  }, [user.id]);

  async function reloadAccounts() {
    if (!citizen) return;

    const { data, error } = await supabase
      .from('bank_accounts')
      .select('id, account_number, balance, currency, status, created_at, block_reason')
      .eq('citizen_id', citizen.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao atualizar contas:', error);
      setMessage('Não foi possível atualizar seus saldos.');
      return;
    }

    setAccounts(data || []);
    setHistoryRefresh(previous => previous + 1);
  }
  
  function formatMoney(value) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(value || 0));
  }

  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.balance || 0),
    0
  );

  return (
    <main className="logged-page">
      <div className="logged-card citizen-dashboard-card">
        <Landmark size={42} />

        <span className="form-overline">BANCO ESPERANZA</span>
        <h1>Bem-vindo ao Esperanza.</h1>

        {loading ? (
          <p>Carregando seus dados bancários...</p>
        ) : (
          <>
            {message && <p className="citizen-message">{message}</p>}

            {citizen && (
              <>
                <p>
                  Olá, <strong>{citizen.full_name || citizen.character_name}</strong>.
                </p>

                <p className="user-email">
                  Código: {citizen.citizen_code}
                </p>

                <section className="panel-card">
                  <span>Saldo total</span>
                  <h2>{formatMoney(totalBalance)}</h2>
                  <small>{accounts.length} conta(s) bancária(s)</small>
                </section>

                
<section className="panel-card">
  <h3>Minhas contas</h3>

  {accounts.length === 0 ? (
    <p>Nenhuma conta bancária vinculada ao seu cadastro.</p>
  ) : (
    <div className="citizens-list">
      {accounts.map(account => (
        <div className="citizen-row" key={account.id}>
          <div className="citizen-avatar">
            <Wallet size={20} />
          </div>

          <div className="citizen-row-info">
            <strong>{account.account_number}</strong>

            <span>
              {account.status === 'blocked'
                ? 'Conta bloqueada'
                : account.status === 'closed'
                  ? 'Conta encerrada'
                  : 'Conta ativa'}
            </span>

            {account.status === 'blocked' &&
              account.block_reason && (
                <small>
                  Motivo do bloqueio: {account.block_reason}
                </small>
              )}
          </div>

          <div className="citizen-row-value">
            <strong>{formatMoney(account.balance)}</strong>
          </div>
        </div>
      ))}
    </div>
  )}
</section>
                
                <CitizenBillsSection
  citizen={citizen}
  accounts={accounts}
  onPaymentSuccess={reloadAccounts}
/>
                <CitizenTransferSection
  accounts={accounts}
  onTransferSuccess={reloadAccounts}
/>
<CitizenTransactionHistory
  accounts={accounts}
  refreshKey={historyRefresh}
/>
              </>
            )}
          </>
        )}

        {!loading && citizen && (
          <ChangePasswordSection />
        )}
        
        <button onClick={onLogout} className="login-button">
          <LogOut size={18} />
          Sair da conta
        </button>
      </div>
    </main>
  );
}


function CitizenTransferSection({ accounts, onTransferSuccess }) {
  const [fromAccountId, setFromAccountId] = useState('');
  const [destinationAccountNumber, setDestinationAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const activeAccounts = accounts.filter(
    (account) => account.status === 'active'
  );

  async function handleTransfer(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    const numericAmount = Number(amount.replace(',', '.'));

    if (!fromAccountId) {
      setError('Selecione a conta de origem.');
      return;
    }

    if (!destinationAccountNumber.trim()) {
      setError('Informe o número da conta de destino.');
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Informe um valor válido.');
      return;
    }

    setLoading(true);

    const { data, error: transferError } = await supabase.rpc(
      'execute_transfer_by_number',
      {
        p_from_account_id: fromAccountId,
        p_destination_account_number: destinationAccountNumber.trim().toUpperCase(),
        p_amount: numericAmount,
        p_description: description.trim() || null
      }
    );

    if (transferError) {
      setError(transferError.message);
      setLoading(false);
      return;
    }

    
const { data: transactionData, error: receiptError } =
  await supabase
    .from('transactions')
    .select(`
      id,
      transaction_type,
      amount_cents,
      description,
      status,
      created_at
    `)
    .eq('id', data)
    .single();

if (receiptError) {
  console.error('Erro ao carregar comprovante:', receiptError);
  setMessage('Transferência realizada, mas não foi possível carregar o comprovante.');
} else {
  setReceipt({
    ...transactionData,
    origin: accounts.find(
      account => account.id === fromAccountId
    ),
    destinationAccountNumber: destinationAccountNumber.trim().toUpperCase()
  });

  setMessage('Transferência realizada com sucesso!');
}

setDestinationAccountNumber('');
setAmount('');
setDescription('');

await onTransferSuccess();

setLoading(false);
  }

  return (
    <section className="citizen-transfer-section">
      <h2>Transferência bancária</h2>
      <p>Envie dinheiro para outra conta do Banco Esperanza.</p>

      <form onSubmit={handleTransfer} className="citizen-transfer-form">
        <label>Conta de origem</label>
        <select
          value={fromAccountId}
          onChange={(e) => setFromAccountId(e.target.value)}
          required
        >
          <option value="">Selecione uma conta</option>
          {activeAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.account_number} - ${Number(account.balance).toFixed(2)}
            </option>
          ))}
        </select>

        <label>Número da conta de destino</label>
        <input
          type="text"
          value={destinationAccountNumber}
          onChange={(e) =>
            setDestinationAccountNumber(e.target.value.toUpperCase())
          }
          placeholder="ES-00000001"
          maxLength={11}
          required
        />

        <label>Valor da transferência (USD)</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
        />

        <label>Descrição (opcional)</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Motivo da transferência"
          maxLength={200}
        />

        {error && <p style={{ color: 'red' }}>{error}</p>}
        {message && <p style={{ color: 'green' }}>{message}</p>}

        <button type="submit" disabled={loading || activeAccounts.length === 0}>
          {loading ? 'Processando...' : 'Realizar transferência'}
        </button>
      
      </form>

      {receipt && (
        <>
          <div className="transaction-receipt">
            <div className="receipt-header">
              <Wallet size={28} />
              <h3>BANCO ESPERANZA</h3>
              <span>COMPROVANTE DE TRANSFERÊNCIA</span>
            </div>

            <div className="receipt-divider" />

            <p>
              <strong>Código da operação:</strong>
              <br />
              {receipt.id}
            </p>

            <p>
              <strong>Tipo:</strong>
              <br />
              Transferência
            </p>

            <p>
              <strong>Valor:</strong>
              <br />
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD'
              }).format(receipt.amount_cents / 100)}
            </p>

            <p>
              <strong>Conta de origem:</strong>
              <br />
              {receipt.origin?.account_number || 'Não informada'}
            </p>

            <p>
              <strong>Conta de destino:</strong>
              <br />
              {receipt.destinationAccountNumber}
            </p>

            <p>
              <strong>Descrição:</strong>
              <br />
              {receipt.description || 'Não informada'}
            </p>

            <p>
              <strong>Data:</strong>
              <br />
              {new Date(receipt.created_at).toLocaleString('pt-BR')}
            </p>

            <p>
              <strong>Status:</strong> {receipt.status}
            </p>

            <div className="receipt-divider" />

            <strong>Banco Esperanza · ES · USD</strong>
          </div>

          <div className="receipt-actions">
            <button
              type="button"
              onClick={() => window.print()}
            >
              Baixar PDF
            </button>

            <button
              type="button"
              onClick={async () => {
                const element = document.querySelector('.transaction-receipt');

                if (!element || !window.html2canvas) {
                  alert('Não foi possível gerar a imagem.');
                  return;
                }

                const canvas = await window.html2canvas(element, {
                  scale: 2,
                  backgroundColor: '#ffffff'
                });

                const link = document.createElement('a');
                link.download = `comprovante-esperanza-${receipt.id}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
              }}
            >
              Baixar PNG
            </button>
          </div>
        </>
      )}
    </section>
  );
}


function CitizenTransactionHistory({ accounts, refreshKey }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  async function loadTransactions() {
    setLoading(true);
    setMessage('');

    const accountIds = accounts.map(account => account.id);

    if (accountIds.length === 0) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    const accountFilter = accountIds.join(',');

    const { data, error } = await supabase
      .from('transactions')
      .select(`
        id,
        transaction_type,
        from_account_id,
        to_account_id,
        amount_cents,
        description,
        status,
        created_at,
        from_account:bank_accounts!transactions_from_account_id_fkey (
          account_number
        ),
        to_account:bank_accounts!transactions_to_account_id_fkey (
          account_number
        )
      `)
      .or(
        `from_account_id.in.(${accountFilter}),to_account_id.in.(${accountFilter})`
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Erro ao carregar histórico:', error);
      setMessage('Não foi possível carregar seu histórico.');
    } else {
      setTransactions(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadTransactions();
  }, [accounts, refreshKey]);

  useEffect(() => {
    const handleFocus = () => {
      loadTransactions();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [accounts]);

  function formatMoney(cents) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(cents || 0) / 100);
  }

  function formatDate(value) {
    return new Date(value).toLocaleString('pt-BR');
  }

  function transactionLabel(type) {
    const labels = {
      deposit: 'Depósito',
      withdrawal: 'Saque',
      transfer: 'Transferência',
      salary: 'Salário',
      adjustment: 'Ajuste'
    };

    return labels[type] || type;
  }

  function transactionDirection(transaction) {
    const isOutgoing = accounts.some(
      account => account.id === transaction.from_account_id
    );

    const isIncoming = accounts.some(
      account => account.id === transaction.to_account_id
    );

    if (transaction.transaction_type === 'transfer') {
      return isOutgoing ? 'Enviada' : 'Recebida';
    }

    if (transaction.transaction_type === 'withdrawal') {
      return 'Saída';
    }

    if (
      transaction.transaction_type === 'deposit' ||
      transaction.transaction_type === 'salary'
    ) {
      return 'Entrada';
    }

    return isIncoming ? 'Entrada' : 'Saída';
  }

  return (
    <section className="panel-card citizen-history-section">
      <div className="panel-heading citizen-history-heading">
        <div>
          <h3>Meu histórico</h3>
          <p>Suas últimas 100 movimentações bancárias.</p>
        </div>

        <button
          type="button"
          className="text-link"
          onClick={loadTransactions}
          disabled={loading}
        >
          Atualizar
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Carregando histórico...</div>
      ) : message ? (
        <div className="empty-state">{message}</div>
      ) : transactions.length === 0 ? (
        <div className="empty-state">
          <History size={28} />
          <strong>Nenhuma movimentação encontrada</strong>
          <span>Suas operações aparecerão aqui.</span>
        </div>
      ) : (
        <div className="citizens-list citizen-history-list">
          {transactions.map(transaction => (
            <div className="citizen-row citizen-history-row" key={transaction.id}>
              <div className="citizen-avatar citizen-history-avatar">
                <History size={20} />
              </div>

              <div className="citizen-details citizen-history-details">
                <strong className="history-transaction-title">
  {transactionLabel(transaction.transaction_type)}
  {' · '}
  {transactionDirection(transaction)}
</strong>

                {transaction.from_account && (
                  <span>
                    Origem: {transaction.from_account.account_number}
                  </span>
                )}

                {transaction.to_account && (
                  <span>
                    Destino: {transaction.to_account.account_number}
                  </span>
                )}

                <strong className="history-transaction-amount">
  {formatMoney(transaction.amount_cents)}
</strong>

                <small>
                  {transaction.description || 'Sem descrição'}
                  {' · '}
                  {formatDate(transaction.created_at)}
                </small>

                <small>
                  Status: {transaction.status === 'completed'
                    ? 'Concluída'
                    : transaction.status}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ========================================
// APLICATIVO PRINCIPAL
// ========================================

function ChangePasswordSection() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function handlePasswordChange(e) {
    e.preventDefault();
    setMessage('');

    if (password.length < 10) {
      setMessage('A senha precisa ter pelo menos 10 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('As senhas não coincidem.');
      return;
    }

    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      password: password
    });

    setSaving(false);

    if (error) {
      setMessage('Erro ao alterar a senha: ' + error.message);
      return;
    }

    setMessage('Senha alterada com sucesso!');
    setPassword('');
    setConfirmPassword('');
  }

  return (
    <section>
      <h2>Segurança da conta</h2>
      <p>Altere sua senha de acesso ao Banco Esperanza.</p>

      <form onSubmit={handlePasswordChange}>
        <div>
          <label>Nova senha</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Digite sua nova senha"
            minLength={10}
            required
          />
        </div>

        <div>
          <label>Confirmar nova senha</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Digite novamente"
            minLength={10}
            required
          />
        </div>

        <button type="submit" disabled={saving}>
          {saving ? 'Salvando...' : 'Alterar senha'}
        </button>
      </form>

      {message && <p>{message}</p>}
    </section>
  );
}

function AdminsSection() {
  const [admins, setAdmins] = useState([]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  async function loadAdmins() {
    setLoading(true);
    setMessage('');

    const { data, error } = await supabase.rpc('list_admins');

    if (error) {
      setMessage(error.message);
      setMessageType('error');
    } else {
      setAdmins(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  async function handleAddAdmin(e) {
    e.preventDefault();

    if (!email.trim()) {
      setMessage('Informe um e-mail.');
      setMessageType('error');
      return;
    }

    setSaving(true);
    setMessage('');

    const { error } = await supabase.rpc('add_admin_by_email', {
      p_email: email.trim()
    });

    if (error) {
      setMessage(error.message);
      setMessageType('error');
    } else {
      setMessage('Administrador adicionado com sucesso!');
      setMessageType('success');
      setEmail('');
      await loadAdmins();
    }

    setSaving(false);
  }

  async function handleRemoveAdmin(adminId) {
    const confirmed = window.confirm(
      'Tem certeza que deseja remover este administrador?'
    );

    if (!confirmed) return;

    setSaving(true);
    setMessage('');

    const { error } = await supabase.rpc('remove_admin', {
      p_user_id: adminId
    });

    if (error) {
      setMessage(error.message);
      setMessageType('error');
    } else {
      setMessage('Administrador removido com sucesso!');
      setMessageType('success');
      await loadAdmins();
    }

    setSaving(false);
  }

  return (
    <section className="panel-card admins-management">
      <span className="section-overline">BANCO ESPERANZA</span>
      <h2>Administradores</h2>

      <p>
        Gerencie os usuários que possuem acesso administrativo ao banco.
      </p>

      <form onSubmit={handleAddAdmin} className="admin-form">
        <label>E-mail da conta existente</label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="usuario@email.com"
          required
        />

        <button type="submit" disabled={saving}>
          {saving ? 'Processando...' : 'Adicionar administrador'}
        </button>
      </form>

      {message && (
        <div className={`form-message ${messageType}`}>
          {message}
        </div>
      )}

      <div className="admin-list-header admin-list-heading">
        <h3>Administradores cadastrados</h3>

        <button
          type="button"
          onClick={loadAdmins}
          disabled={loading || saving}
        >
          Atualizar lista
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Carregando administradores...</div>
      ) : admins.length === 0 ? (
        <div className="empty-state">
          Nenhum administrador encontrado.
        </div>
      ) : (
        
        <div className="admin-list">
          {admins.map((admin) => (
            <div className="admin-list-item admin-entry" key={admin.user_id}>
              <div>
                <strong>{admin.email || 'E-mail indisponível'}</strong>
                <small>
                  Desde {admin.created_at
                    ? new Date(admin.created_at).toLocaleDateString('pt-BR')
                    : 'data indisponível'}
                </small>
              </div>

              <button
                type="button"
                onClick={() => handleRemoveAdmin(admin.user_id)}
                disabled={saving}
              >
                Remover
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function BusinessesSection() {
  const [businesses, setBusinesses] = useState([]);
  const [citizens, setCitizens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [ownerCitizenId, setOwnerCitizenId] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');

  async function loadData() {
    setLoading(true);
    setMessage('');

    const [
      { data: businessData, error: businessError },
      { data: citizenData, error: citizenError }
    ] = await Promise.all([
      supabase
        .from('businesses')
        .select('*')
        .order('created_at', { ascending: false }),

      supabase
        .from('citizens')
        .select('id, character_name, citizen_code')
        .eq('active', true)
        .order('character_name')
    ]);

    if (businessError || citizenError) {
      setMessage(
        businessError?.message ||
        citizenError?.message ||
        'Erro ao carregar dados.'
      );
      setMessageType('error');
      setLoading(false);
      return;
    }

    const businessList = businessData || [];
    const citizenList = citizenData || [];

    let accounts = [];

    if (businessList.length > 0) {
      const businessIds = businessList.map(item => item.id);

      const { data: accountData, error: accountError } = await supabase
        .from('bank_accounts')
        .select('id, business_id, account_number, balance, currency, status')
        .in('business_id', businessIds);

      if (accountError) {
        setMessage(accountError.message);
        setMessageType('error');
      } else {
        accounts = accountData || [];
      }
    }

    const accountMap = {};
    accounts.forEach(account => {
      accountMap[account.business_id] = account;
    });

    const citizenMap = {};
    citizenList.forEach(citizen => {
      citizenMap[citizen.id] = citizen;
    });

    setBusinesses(
      businessList.map(business => ({
        ...business,
        owner: citizenMap[business.owner_citizen_id],
        account: accountMap[business.id]
      }))
    );

    setCitizens(citizenList);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateBusiness(event) {
    event.preventDefault();

    if (!name.trim() || !businessType.trim() || !ownerCitizenId) {
      setMessage('Preencha o nome, a categoria e o proprietário.');
      setMessageType('error');
      return;
    }

    setSaving(true);
    setMessage('');

    const { data, error } = await supabase.rpc(
      'create_business_with_account',
      {
        p_name: name.trim(),
        p_business_type: businessType.trim(),
        p_owner_citizen_id: ownerCitizenId,
        p_description: description.trim() || null,
        p_address: address.trim() || null
      }
    );

    if (error) {
      setMessage(error.message);
      setMessageType('error');
    } else {
      setMessage(
        'Estabelecimento e conta comercial criados com sucesso!'
      );
      setMessageType('success');

      setName('');
      setBusinessType('');
      setOwnerCitizenId('');
      setDescription('');
      setAddress('');

      await loadData();
    }

    setSaving(false);
  }

  const formatMoney = (value, currency = 'USD') =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency
    }).format(Number(value || 0));

  return (
    <section className="panel-card businesses-management">
      <span className="section-overline">BANCO ESPERANZA</span>
      <h2>Estabelecimentos</h2>

      <p>
        Cadastre os estabelecimentos da cidade e gerencie suas
        respectivas contas comerciais.
      </p>

      <form onSubmit={handleCreateBusiness} className="admin-form">
        <label>Nome do estabelecimento</label>
        <input
          value={name}
          onChange={event => setName(event.target.value)}
          placeholder="Ex.: Mercado Central"
          required
        />

        <label>Categoria</label>
        <input
          value={businessType}
          onChange={event => setBusinessType(event.target.value)}
          placeholder="Ex.: Comércio, Restaurante, Serviço"
          required
        />

        <label>Proprietário</label>
        <select
          value={ownerCitizenId}
          onChange={event => setOwnerCitizenId(event.target.value)}
          required
        >
          <option value="">Selecione um cidadão</option>
          {citizens.map(citizen => (
            <option key={citizen.id} value={citizen.id}>
              {citizen.character_name} · {citizen.citizen_code}
            </option>
          ))}
        </select>

        <label>Endereço</label>
        <input
          value={address}
          onChange={event => setAddress(event.target.value)}
          placeholder="Endereço do estabelecimento"
        />

        <label>Descrição</label>
        <textarea
          value={description}
          onChange={event => setDescription(event.target.value)}
          placeholder="Informações sobre o estabelecimento"
          rows={3}
        />

        <button type="submit" disabled={saving}>
          {saving ? 'Cadastrando...' : 'Cadastrar estabelecimento'}
        </button>
      </form>

      {message && (
        <div className={`form-message ${messageType}`}>
          {message}
        </div>
      )}

      <div className="admin-list-header admin-list-heading">
        <h3>Estabelecimentos cadastrados</h3>

        <button
          type="button"
          onClick={loadData}
          disabled={loading || saving}
        >
          Atualizar lista
        </button>
      </div>

      {loading ? (
        <div className="empty-state">
          Carregando estabelecimentos...
        </div>
      ) : businesses.length === 0 ? (
        <div className="empty-state">
          Nenhum estabelecimento cadastrado.
        </div>
      ) : (
        <div className="admin-list">
          {businesses.map(business => (
            <div className="admin-list-item" key={business.id}>
              <div>
                <strong>{business.name}</strong>

                <small>
                  {business.business_type}
                  {' · '}
                  Proprietário: {business.owner?.character_name || 'Não identificado'}
                </small>

                <small>
                  Conta: {business.account?.account_number || 'Não encontrada'}
                </small>

                <small>
                  Saldo: {formatMoney(
                    business.account?.balance,
                    business.account?.currency || 'USD'
                  )}
                </small>

                <small>
                  Situação: {business.status === 'active' ? 'Ativo' : business.status}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function App() {
  const [loginType, setLoginType] = useState('admin');

  const [email, setEmail] = useState('');
  const [citizenCode, setCitizenCode] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');

  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [activePage, setActivePage] = useState('overview');
  const [mobileMenu, setMobileMenu] = useState(false);

// ESTATÍSTICAS DO PAINEL
const [dashboardStats, setDashboardStats] = useState({
  citizens: 0,
  accounts: 0,
  transactions: 0,
  transfers: 0
});

const [dashboardLoading, setDashboardLoading] = useState(true);
  const [recentTransactions, setRecentTransactions] = useState([]);
const [recentTransactionsLoading, setRecentTransactionsLoading] = useState(true);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Erro ao recuperar sessão:', error);
      setUser(data?.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadDashboardStats() {
  setDashboardLoading(true);

  const [
    { count: citizensCount, error: citizensError },
    { count: accountsCount, error: accountsError },
    { count: transactionsCount, error: transactionsError },
    { count: transfersCount, error: transfersError }
  ] = await Promise.all([
    supabase
      .from('citizens')
      .select('*', { count: 'exact', head: true }),

    supabase
      .from('bank_accounts')
      .select('*', { count: 'exact', head: true }),

    supabase
      .from('transactions')
      .select('*', { count: 'exact', head: true }),

    supabase
      .from('transactions')
      .select('*', { count: 'exact', head: true })
      .eq('transaction_type', 'transfer')
  ]);

  if (
    citizensError ||
    accountsError ||
    transactionsError ||
    transfersError
  ) {
    console.error('Erro ao carregar estatísticas:', {
      citizensError,
      accountsError,
      transactionsError,
      transfersError
    });

    setDashboardLoading(false);
    return;
  }

  setDashboardStats({
    citizens: citizensCount || 0,
    accounts: accountsCount || 0,
    transactions: transactionsCount || 0,
    transfers: transfersCount || 0
  });

  setDashboardLoading(false);
}
  
async function loadRecentTransactions() {
  setRecentTransactionsLoading(true);

  const { data, error } = await supabase
    .from('transactions')
    .select(`
      id,
      transaction_type,
      amount_cents,
      description,
      status,
      created_at,
      from_account:bank_accounts!transactions_from_account_id_fkey (
        account_number,
        citizens (
          full_name,
          character_name
        )
      ),
      to_account:bank_accounts!transactions_to_account_id_fkey (
        account_number,
        citizens (
          full_name,
          character_name
        )
      )
    `)
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    console.error('Erro ao carregar atividade recente:', error);
    setRecentTransactions([]);
  } else {
    setRecentTransactions(data || []);
  }

  setRecentTransactionsLoading(false);
}
  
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

  useEffect(() => {
  if (user && isAdmin) {
    loadDashboardStats();
    loadRecentTransactions();
  }
}, [user, isAdmin]);

  async function handleLogin(event) {
    event.preventDefault();
    setMessage('');

    if (!supabase) {
      setMessage('A conexão com o banco ainda não foi configurada.');
      return;
    }

    setLoading(true);

    try {
      if (loginType === 'admin') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) {
          setMessage('E-mail ou senha incorretos.');
        }
      } else {
        const { data, error } = await supabase.functions.invoke(
          'citizen-login',
          {
            body: {
              citizen_code: citizenCode.trim().toUpperCase(),
              password
            }
          }
        );

        if (error) {
          setMessage('Não foi possível entrar. Confira seu código e senha.');
        } else if (data?.error) {
          setMessage(data.error);
        } else if (data?.access_token && data?.refresh_token) {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token
          });

          if (sessionError) {
            setMessage('Não foi possível iniciar sua sessão.');
          }
        } else {
          setMessage('Resposta inválida do serviço de autenticação.');
        }
      }
    } catch (error) {
      console.error('Erro no login:', error);
      setMessage('Ocorreu um erro ao tentar entrar.');
    }

    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();

    setUser(null);
    setIsAdmin(false);
    setActivePage('overview');
    setEmail('');
    setCitizenCode('');
    setPassword('');
    setMessage('');
  }

  if (user && checkingAdmin) {
    return (
      <div className="loading-screen">
        <Landmark size={38} />
        <p>Verificando acesso ao Banco Esperanza...</p>
      </div>
    );
  }

  // ========================================
  // PAINEL ADMINISTRATIVO
  // ========================================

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

          <div className="sidebar-label">MENU PRINCIPAL</div>

          <nav className="sidebar-nav">
            {menuItems.map(item => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={`nav-item ${
                    activePage === item.id ? 'active' : ''
                  }`}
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

            <button className="logout-button" onClick={handleLogout}>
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
                <span className="header-overline">BANCO ESPERANZA</span>
                <h1>{currentPage?.label || 'Painel administrativo'}</h1>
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

            <div
              style={{
                display: activePage === 'overview' ? 'block' : 'none'
              }}
            >
              <div className="welcome-section">
                <div>
                  <span className="section-overline">
                    ÁREA ADMINISTRATIVA
                  </span>
                  <h2>Bem-vindo ao Esperanza.</h2>
                  <p>Gerencie as atividades bancárias da cidade.</p>
                </div>

                <div className="welcome-emblem">
                  <Landmark size={43} />
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue"><Users size={21} /></div>
                  <span>Cidadãos cadastrados</span>
                  <strong>
  {dashboardLoading ? '...' : dashboardStats.citizens}
</strong>
<small>Cidadãos registrados no banco</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon gold"><Wallet size={21} /></div>
                  <span>Contas bancárias</span>
                  <strong>
  {dashboardLoading ? '...' : dashboardStats.accounts}
</strong>
<small>Contas cadastradas no banco</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green"><Banknote size={21} /></div>
                  <span>Movimentações</span>
                  <strong>
  {dashboardLoading ? '...' : dashboardStats.transactions}
</strong>
<small>Movimentações registradas</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple"><ArrowLeftRight size={21} /></div>
                  <span>Transferências</span>
                  <strong>
  {dashboardLoading ? '...' : dashboardStats.transfers}
</strong>
<small>Transferências realizadas</small>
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
                      { id: 'citizens', icon: Users, title: 'Gerenciar cidadãos', desc: 'Cadastro e administração' },
                      { id: 'accounts', icon: Wallet, title: 'Contas bancárias', desc: 'Consultar e gerenciar contas' },
                      { id: 'salaries', icon: Banknote, title: 'Administrar salários', desc: 'Gerenciar pagamentos' },
                      { id: 'transfers', icon: ArrowLeftRight, title: 'Transferências', desc: 'Movimentações bancárias' }
                    ].map(action => {
                      const Icon = action.icon;

                      return (
                        <button
                          key={action.id}
                          className="quick-action"
                          onClick={() => setActivePage(action.id)}
                        >
                          <div className="quick-icon"><Icon size={20} /></div>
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
                    <div><span>Instituição</span><strong>Banco Esperanza</strong></div>
                    <div><span>País</span><strong>España</strong></div>
                    <div><span>Moeda</span><strong>USD · Dólar</strong></div>
                    <div><span>Seu acesso</span><strong className="admin-status">Administrador</strong></div>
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

                {recentTransactionsLoading ? (
  <div className="empty-state">
    Carregando movimentações...
  </div>
) : recentTransactions.length === 0 ? (
  <div className="empty-state">
    <History size={28} />
    <strong>Nenhuma movimentação disponível</strong>
    <span>As movimentações aparecerão aqui quando forem realizadas.</span>
  </div>
) : (
  <div className="citizens-list">
    {recentTransactions.map(transaction => {
      const origin = transaction.from_account;
      const destination = transaction.to_account;

      const originName =
        origin?.citizens?.full_name ||
        origin?.citizens?.character_name ||
        'Conta externa';

      const destinationName =
        destination?.citizens?.full_name ||
        destination?.citizens?.character_name ||
        'Conta externa';

      const labels = {
        deposit: 'Depósito',
        withdrawal: 'Saque',
        transfer: 'Transferência',
        salary: 'Salário',
        adjustment: 'Ajuste'
      };

      return (
        <div className="citizen-row" key={transaction.id}>
          <div className="citizen-avatar">
            <History size={20} />
          </div>

          <div className="citizen-details">
            <strong>
              {labels[transaction.transaction_type] ||
                transaction.transaction_type}
            </strong>

            <span>
              {originName} → {destinationName}
            </span>

            <strong>
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD'
              }).format(Number(transaction.amount_cents || 0) / 100)}
            </strong>

            <small>
              {transaction.description || 'Sem descrição'}
              {' · '}
              {new Date(transaction.created_at).toLocaleString('pt-BR')}
            </small>
          </div>
        </div>
      );
    })}
    </div>
)}
                </section>
            </div>

            {/* CIDADÃOS */}

            <div
              style={{
                display: activePage === 'citizens' ? 'block' : 'none'
              }}
            >
              <CitizensSection />
            </div>

            {/* CONTAS */}

            <div
              style={{
                display: activePage === 'accounts' ? 'block' : 'none'
              }}
            >
              <AccountsSection />
            </div>
            
{/* ESTABELECIMENTOS */}

<div
  style={{
    display: activePage === 'businesses' ? 'block' : 'none'
  }}
>
  <BusinessesSection />
</div>
            
            {/* BOLETOS */}

<div
  style={{
    display: activePage === 'bills' ? 'block' : 'none'
  }}
>
  <BillsSection />
</div>

            {/* DEMAIS SEÇÕES */}

            
{/* SALÁRIOS */}

<div
  style={{
    display: activePage === 'salaries' ? 'block' : 'none'
  }}
>
  <FinancialOperationsSection salaryOnly />
</div>

{/* TRANSFERÊNCIAS E MOVIMENTAÇÕES */}

<div
  style={{
    display: activePage === 'transfers' ? 'block' : 'none'
  }}
>
  <FinancialOperationsSection />
</div>

{/* HISTÓRICO */}

<div
  style={{
    display: activePage === 'history' ? 'block' : 'none'
  }}
>
  <TransactionHistorySection />
</div>

{/* CONFIGURAÇÕES */}


<div
  style={{
    display: activePage === 'settings' ? 'block' : 'none'
  }}
>
  <AdminsSection />
</div>

                        <footer className="dashboard-footer">
              <span>© 2026 Banco Esperanza</span>
              <span>ES · USD · Sistema administrativo</span>
            </footer>
          </div>
        </section>
      </main>
    );
  }

  // ========================================
  // ÁREA DO CIDADÃO
  // ========================================

  if (user && !isAdmin) {
    return (
      <CitizenDashboard
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  // ========================================
  // TELA DE LOGIN
  // ========================================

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

          <div className="login-type-switch">
            <button
              type="button"
              className={loginType === 'admin' ? 'active' : ''}
              onClick={() => {
                setLoginType('admin');
                setMessage('');
                setPassword('');
              }}
            >
              Administrador
            </button>

            <button
              type="button"
              className={loginType === 'citizen' ? 'active' : ''}
              onClick={() => {
                setLoginType('citizen');
                setMessage('');
                setPassword('');
              }}
            >
              Cidadão
            </button>
          </div>

          <form onSubmit={handleLogin}>
            {loginType === 'admin' ? (
              <>
                <label htmlFor="email">E-mail administrativo</label>

                <input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  autoComplete="username"
                  required
                />
              </>
            ) : (
              <>
                <label htmlFor="citizen-code">Código do cidadão</label>

                <input
                  id="citizen-code"
                  type="text"
                  placeholder="ESP-0001"
                  value={citizenCode}
                  onChange={event => setCitizenCode(event.target.value.toUpperCase())}
                  autoComplete="username"
                  required
                />
              </>
            )}

            <div className="password-heading">
              <label htmlFor="password">Senha</label>
            </div>

            <div className="password-field">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Digite sua senha"
                value={password}
                onChange={event => setPassword(event.target.value)}
                autoComplete="current-password"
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
                  : <Eye size={19} />
                }
              </button>
            </div>

            {message && (
              <div className="error-message">{message}</div>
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
