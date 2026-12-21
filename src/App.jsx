
function CitizensSection() {
  const STORAGE_KEY = 'esperanza_citizen_form';

  const [citizens, setCitizens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [form, setForm] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);

      return saved
        ? JSON.parse(saved)
        : {
            full_name: '',
            email: '',
            document_number: '',
            phone: '',
            address: '',
            city: 'Esperanza'
          };
    } catch {
      return {
        full_name: '',
        email: '',
        document_number: '',
        phone: '',
        address: '',
        city: 'Esperanza'
      };
    }
  });

  async function loadCitizens() {
    setLoading(true);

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
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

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

    const citizenName = form.full_name.trim();

    const { data, error } = await supabase
      .from('citizens')
      .insert([{
        character_name: citizenName,
        full_name: citizenName,
        email: form.email.trim() || null,
        document_number: form.document_number.trim() || null,
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        city: form.city.trim() || 'Esperanza',
        active: true
      }])
      .select('citizen_code')
      .single();

    if (error) {
      console.error('Erro ao cadastrar cidadão:', error);

      setMessage(
        error.code === '23505'
          ? 'Este documento ou código já está cadastrado.'
          : 'Erro ao cadastrar cidadão: ' + error.message
      );
    } else {
      setMessage(
        `Cidadão cadastrado! Código de acesso: ${data.citizen_code}`
      );

      const emptyForm = {
        full_name: '',
        email: '',
        document_number: '',
        phone: '',
        address: '',
        city: 'Esperanza'
      };

      setForm(emptyForm);
      sessionStorage.removeItem(STORAGE_KEY);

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

          <label>E-mail (opcional)</label>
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
                  {(citizen.full_name || citizen.character_name || '?')
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div className="citizen-details">
                  <strong>
                    {citizen.full_name || citizen.character_name}
                  </strong>

                  <span>
                    Código: {citizen.citizen_code || 'Ainda não gerado'}
                  </span>

                  <span>
                    {citizen.email || 'Sem e-mail informado'}
                  </span>

                  <small>
                    {citizen.document_number || 'Sem documento'} · {citizen.city || 'Esperanza'}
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
