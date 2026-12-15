import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronRight,
  ClipboardList,
  Copy,
  Database,
  FileCode2,
  FolderTree,
  Layers,
  Lock,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  BUSINESS_DECISIONS,
  BUSINESS_RULES,
  DATABASE_TABLES,
  DIRECTORY_TREE,
  INTERFACES_MATRIX,
  PROJECT_MILESTONES,
  RBAC_ROLES,
  RISKS_LIST,
  type SectionId,
  type TableDomain,
} from './data/blueprintData';
import { getPublicSupabaseEnvironment } from './lib/supabaseConfig';
import { getValidSession, signOut, type AuthSession } from './lib/auth';
import { AuthPage } from './modules/auth/AuthPage';
import { OnboardingAdminPanel } from './modules/onboarding/OnboardingAdminPanel';
import { OnboardingPublicPage } from './modules/onboarding/OnboardingPublicPage';
import PublicHome from './pages/PublicHome';

const NAV_ITEMS: { id: SectionId; label: string; icon: typeof Layers }[] = [
  { id: 'overview', label: 'Visão Arquitetural', icon: Layers },
  { id: 'onboarding', label: 'Onboarding do Sebo', icon: ClipboardList },
  { id: 'database', label: 'Modelo de Dados (23)', icon: Database },
  { id: 'rules-security', label: 'Regras, RBAC e RLS', icon: Lock },
  { id: 'structure-migrations', label: 'Diretórios & Migrações', icon: FolderTree },
  { id: 'decisions-checklist', label: 'Riscos, Decisões & Marcos', icon: ShieldCheck },
];

function getPublicOnboardingRoute(): { isPublicOnboarding: boolean; token: string | null } {
  const pathname = window.location.pathname;
  if (/^\/onboarding\/?$/.test(pathname)) {
    return { isPublicOnboarding: true, token: null };
  }
  const match = pathname.match(/^\/onboarding\/([^/]+)\/?$/);
  if (match) {
    return { isPublicOnboarding: true, token: match[1] };
  }
  return { isPublicOnboarding: false, token: null };
}

const TABLE_DOMAINS: TableDomain[] = [
  'Todos',
  'Acervo & Exemplares',
  'Aquisição & Estoque',
  'Vendas & Financeiro',
  'Pessoas',
  'Identidade & RBAC',
  'Governança',
];

function WorkspaceApp() {
  const onboardingRoute = getPublicOnboardingRoute();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    if (onboardingRoute.isPublicOnboarding) return;
    let active = true;
    getValidSession().then(value => { if (active) setSession(value); })
      .finally(() => { if (active) setCheckingSession(false); });
    return () => { active = false; };
  }, [onboardingRoute.isPublicOnboarding]);

  if (onboardingRoute.isPublicOnboarding) {
    return <OnboardingPublicPage initialShareToken={onboardingRoute.token} />;
  }
  if (checkingSession) {
    return <div className="min-h-[100dvh] bg-slate-950 flex items-center justify-center px-4"><div className="text-sm text-slate-300">Validando acesso seguro...</div></div>;
  }
  if (!session) return <AuthPage onAuthenticated={setSession} />;

  async function handleSignOut() {
    await signOut();
    setSession(null);
  }
  return <AdminPortalApp onSignOut={handleSignOut} />;
}

function AdminPortalApp({ onSignOut }: { onSignOut: () => void }) {
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Database explorer state
  const [domainFilter, setDomainFilter] = useState<TableDomain>('Todos');
  const [tableSearch, setTableSearch] = useState('');
  const [selectedTableName, setSelectedTableName] = useState<string>('book_copies');

  // Decisions & checklist state (client-side planning helper, no fake backend claims)
  const [selectedDecisions, setSelectedDecisions] = useState<Record<string, string>>({});
  const [completedMilestones, setCompletedMilestones] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const m of PROJECT_MILESTONES) {
      initial[m.id] = m.completedByFoundation;
    }
    return initial;
  });
  const [copiedSummary, setCopiedSummary] = useState(false);

  const supabaseEnv = getPublicSupabaseEnvironment();

  const filteredTables = useMemo(() => {
    const query = tableSearch.trim().toLowerCase();
    return DATABASE_TABLES.filter((table) => {
      const matchesDomain = domainFilter === 'Todos' || table.domain === domainFilter;
      const matchesQuery =
        !query ||
        table.name.toLowerCase().includes(query) ||
        table.purpose.toLowerCase().includes(query) ||
        table.columns.some((col) => col.name.toLowerCase().includes(query));
      return matchesDomain && matchesQuery;
    });
  }, [domainFilter, tableSearch]);

  const activeTable = useMemo(() => {
    return (
      filteredTables.find((t) => t.name === selectedTableName) ??
      filteredTables[0] ??
      DATABASE_TABLES[0]
    );
  }, [filteredTables, selectedTableName]);

  const completedCount = useMemo(() => {
    return Object.values(completedMilestones).filter(Boolean).length;
  }, [completedMilestones]);

  const activeNavLabel =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label ?? 'Visão Arquitetural';

  function handleSelectSection(section: SectionId) {
    setActiveSection(section);
    setMobileMenuOpen(false);
  }

  function handleToggleMilestone(id: string) {
    setCompletedMilestones((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  async function handleCopyDecisionsSummary() {
    const lines = BUSINESS_DECISIONS.map((item) => {
      const answer = selectedDecisions[item.id] ?? 'Pendente de definição';
      return `${item.number}. ${item.topic}: ${answer}`;
    });
    const text = [
      'Decisões de Negócio — Plataforma Sebo Omnichannel',
      `Supabase conectado: ${supabaseEnv.isConfigured ? 'Sim' : 'Aguardando criação do projeto'}`,
      ...lines,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setCopiedSummary(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Mobile overlay backdrop */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-teal-700 shrink-0" />
            <span className="font-semibold text-base tracking-tight text-slate-900 truncate">
              Sebo Omnichannel
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 lg:hidden"
            aria-label="Fechar navegação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Documentação arquitetural">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span>Etapa atual</span>
            <span className="font-medium text-slate-900">1 de 8 · Fundação</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Progresso inicial</span>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {completedCount}/{PROJECT_MILESTONES.length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Supabase</span>
            <span className="font-medium text-slate-900">
              {supabaseEnv.isConfigured ? 'Configurado' : 'Pendente'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 rounded-md text-slate-600 hover:text-slate-900 lg:hidden"
              aria-label="Abrir navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">Fundação Técnica</span>
              <ChevronRight className="w-4 h-4 hidden sm:inline shrink-0 text-slate-400" />
              <span className="font-medium text-slate-900 truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectSection('onboarding')}
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Onboarding
            </button>
            <button type="button" onClick={onSignOut} className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg bg-white whitespace-nowrap">Sair</button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-6xl w-full mx-auto space-y-10">
          {activeSection === 'onboarding' && <OnboardingAdminPanel />}

          {activeSection === 'overview' && (
            <div className="space-y-10">
              <section className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>Etapa 1: Preparação e Arquitetura</span>
                  <span aria-hidden="true">·</span>
                  <span>Monólito Modular</span>
                  <span aria-hidden="true">·</span>
                  <span>React + Node.js + Supabase PostgreSQL</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 max-w-3xl text-balance">
                  Fundação arquitetural da plataforma omnichannel para gestão do sebo
                </h1>
                <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
                  Documentação técnica, modelagem de banco de dados, regras transacionais e
                  estrutura de diretórios consolidadas antes da geração dos módulos operacionais.
                  Nenhuma credencial externa ou dado simulado foi inventado nesta etapa.
                </p>
              </section>

              {/* Quantitative Architecture Summary Row */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Entidades modeladas</div>
                  <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                    {DATABASE_TABLES.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">100% protegidas por RLS</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Perfis operacionais</div>
                  <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                    {RBAC_ROLES.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">Controle RBAC multi-papel</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Regras críticas</div>
                  <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                    {BUSINESS_RULES.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">Validadas no servidor/DB</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Decisões pendentes</div>
                  <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                    {BUSINESS_DECISIONS.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">Pré-requisito para Etapa 2</div>
                </div>
              </section>

              {/* Architectural Analysis */}
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-slate-900">
                    01. Análise da arquitetura recomendada
                  </h2>
                  <p className="text-sm text-slate-600">
                    Por que o monólito modular com núcleo único no PostgreSQL/Supabase atende melhor a operação física e digital.
                  </p>
                </div>

                <div className="grid md:grid-cols-3 gap-6 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Consistência de exemplar único
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      PDV físico, pedido online e reserva competem pelo mesmo exemplar físico
                      (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">book_copies</code>).
                      Transações ACID no PostgreSQL evitam venda duplicada sem complexidade distribuída.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Fronteira estrita de segurança
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      O navegador utiliza apenas a chave pública com RLS. Regras financeiras,
                      cálculos de desconto e baixas de venda ocorrem no backend Node.js ou via RPC transacional.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Governança de código e dados
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      O GitHub permanece como fonte oficial do código e migrações; o Supabase
                      hospeda dados, Auth e Storage em ambientes separados de Dev, Homologação e Produção.
                    </p>
                  </div>
                </div>
              </section>

              {/* 3 Operational Interfaces */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-200">
                  <h2 className="text-lg font-semibold text-slate-900">
                    02. Três experiências operacionais sobre o mesmo núcleo
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Mesmo banco relacional, interfaces e permissões adaptadas ao contexto de uso.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <th className="py-3 px-6">Interface</th>
                        <th className="py-3 px-6">Público</th>
                        <th className="py-3 px-6">Objetivo Principal</th>
                        <th className="py-3 px-6">Dispositivos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {INTERFACES_MATRIX.map((row) => (
                        <tr key={row.name} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-6 font-medium text-slate-900 whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="py-3.5 px-6 text-slate-600 whitespace-nowrap">
                            {row.audience}
                          </td>
                          <td className="py-3.5 px-6 text-slate-600">{row.objective}</td>
                          <td className="py-3.5 px-6 text-slate-600 whitespace-nowrap">
                            {row.devices}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'database' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Modelo de dados e dicionário de entidades
                </h1>
                <p className="text-sm text-slate-600 max-w-3xl">
                  Separação explícita entre obra bibliográfica (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">books</code>)
                  e exemplar físico comercializável (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">book_copies</code>),
                  com valores monetários inteiros em centavos e logs imutáveis.
                </p>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                  {TABLE_DOMAINS.map((domain) => (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => setDomainFilter(domain)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        domainFilter === domain
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {domain}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-72 shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Buscar tabela ou coluna..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              {/* Master-Detail Explorer */}
              {filteredTables.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    Nenhuma entidade encontrada para o filtro atual.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDomainFilter('Todos');
                      setTableSearch('');
                    }}
                    className="px-4 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : (
                <div className="grid lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                    {filteredTables.map((table) => {
                      const isSelected = activeTable.name === table.name;
                      return (
                        <button
                          key={table.name}
                          type="button"
                          onClick={() => setSelectedTableName(table.name)}
                          className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                            isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-sm font-medium text-slate-900 truncate">
                              {table.name}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {table.domain} · {table.columns.length} campos principais
                            </div>
                          </div>
                          <ChevronRight
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? 'text-teal-700' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                    <div className="space-y-2 border-b border-slate-100 pb-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{activeTable.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span>PostgreSQL / public.{activeTable.name}</span>
                      </div>
                      <h2 className="text-xl font-bold font-mono text-slate-900">
                        {activeTable.name}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {activeTable.purpose}
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div className="space-y-1">
                        <div className="text-xs font-medium text-slate-500">
                          Política RLS prevista
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {activeTable.rlsPolicySummary}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs font-medium text-slate-500">
                          Integridade e índices
                        </div>
                        <ul className="space-y-1 text-slate-700">
                          {activeTable.keyConstraints.map((constraint) => (
                            <li key={constraint}>{constraint}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                            <th className="py-2.5 px-4">Coluna</th>
                            <th className="py-2.5 px-4">Tipo</th>
                            <th className="py-2.5 px-4">Restrição</th>
                            <th className="py-2.5 px-4">Descrição</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                          {activeTable.columns.map((col) => (
                            <tr key={col.name}>
                              <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">
                                {col.name}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                                {col.type}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                                {col.constraint ?? '—'}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600">{col.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSection === 'rules-security' && (
            <div className="space-y-8">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Regras de negócio, RBAC e Row Level Security
                </h1>
                <p className="text-sm text-slate-600 max-w-3xl">
                  Invariantes garantidas no banco PostgreSQL e no servidor Node.js, combinadas com
                  controle de acesso por perfil e RLS em 100% das tabelas.
                </p>
              </div>

              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-200">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Regras de negócio inegociáveis
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {BUSINESS_RULES.map((rule) => (
                    <div key={rule.code} className="p-6 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-teal-800">{rule.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rule.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>Garantia: {rule.enforcement}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">{rule.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{rule.description}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-200">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Matriz inicial de perfis (RBAC)
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Um colaborador pode acumular múltiplos papéis via <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">user_roles</code>.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <th className="py-3 px-6">Perfil</th>
                        <th className="py-3 px-6">Escopo</th>
                        <th className="py-3 px-6 text-right">Teto Desconto</th>
                        <th className="py-3 px-6">Responsabilidades</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {RBAC_ROLES.map((role) => (
                        <tr key={role.slug} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-6 whitespace-nowrap">
                            <div className="font-medium text-slate-900">{role.title}</div>
                            <div className="font-mono text-xs text-slate-500">{role.slug}</div>
                          </td>
                          <td className="py-3.5 px-6 text-slate-600 whitespace-nowrap">
                            {role.scope}
                          </td>
                          <td className="py-3.5 px-6 font-mono tabular-nums text-right text-slate-900 whitespace-nowrap">
                            {role.discountCap}
                          </td>
                          <td className="py-3.5 px-6 text-slate-600">{role.permissions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'structure-migrations' && (
            <div className="space-y-8">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Estrutura de diretórios, migrações e padrões
                </h1>
                <p className="text-sm text-slate-600 max-w-3xl">
                  Arquivos técnicos iniciais já estruturados no workspace, prontos para versionamento
                  no GitHub e execução sequencial via Supabase CLI.
                </p>
              </div>

              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-teal-700" />
                    <h2 className="text-base font-semibold text-slate-900">
                      Árvore modular criada
                    </h2>
                  </div>
                  <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs leading-relaxed overflow-x-auto font-mono">
                    {DIRECTORY_TREE}
                  </pre>
                </section>

                <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-base font-semibold text-slate-900">
                      Estratégia de migrações e ambientes
                    </h2>
                    <p className="text-sm text-slate-600">
                      Nenhuma alteração direta no banco de produção sem script SQL revisado.
                    </p>
                  </div>

                  <div className="space-y-4 text-sm border-t border-slate-100 pt-4">
                    <div>
                      <div className="font-mono text-xs font-medium text-slate-900">
                        0001_initial_schema.sql
                      </div>
                      <p className="text-slate-600 mt-0.5">
                        Cria os 12 enums de domínio, 23 tabelas relacionais, sequências para códigos
                        únicos (<code className="font-mono text-xs">SB-</code>, <code className="font-mono text-xs">AQ-</code>, <code className="font-mono text-xs">VD-</code>, <code className="font-mono text-xs">PD-</code>) e índices parciais anti-duplicidade.
                      </p>
                    </div>
                    <div>
                      <div className="font-mono text-xs font-medium text-slate-900">
                        0002_rls_policies.sql
                      </div>
                      <p className="text-slate-600 mt-0.5">
                        Habilita RLS em todas as tabelas, cria <code className="font-mono text-xs">has_role()</code>, <code className="font-mono text-xs">is_staff()</code> e a visão pública <code className="font-mono text-xs">catalog_available_copies</code>.
                      </p>
                    </div>
                    <div>
                      <div className="font-mono text-xs font-medium text-slate-900">
                        seed.sql
                      </div>
                      <p className="text-slate-600 mt-0.5">
                        Popula de forma idempotente os 6 perfis RBAC, canais iniciais, categorias literárias base e parâmetros operacionais.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeSection === 'decisions-checklist' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Riscos, 4 decisões pendentes e marcos iniciais
                  </h1>
                  <p className="text-sm text-slate-600 max-w-3xl">
                    Registre abaixo as escolhas operacionais do sebo antes de iniciarmos a Etapa 2
                    (aplicação do banco no Supabase) e a Etapa 5 (módulo Acervo).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyDecisionsSummary}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-4 h-4 text-teal-700" />
                      <span>Resumo copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-500" />
                      <span>Copiar decisões</span>
                    </>
                  )}
                </button>
              </div>

              {/* 4 Business Decisions */}
              <section className="grid md:grid-cols-2 gap-5">
                {BUSINESS_DECISIONS.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-teal-800 font-medium">
                        Decisão {item.number} · {item.topic}
                      </div>
                      <h2 className="text-base font-semibold text-slate-900">{item.question}</h2>
                      <p className="text-xs text-slate-500 leading-relaxed">{item.schemaImpact}</p>
                    </div>

                    <div className="space-y-2">
                      {item.options.map((opt) => {
                        const isChosen = selectedDecisions[item.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setSelectedDecisions((prev) => ({ ...prev, [item.id]: opt }))
                            }
                            className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                              isChosen
                                ? 'border-teal-700 bg-teal-50 text-teal-900 font-medium'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </section>

              {/* Risks Table */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-200">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Riscos técnicos e operacionais mapeados
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <th className="py-3 px-6">Risco</th>
                        <th className="py-3 px-6">Impacto</th>
                        <th className="py-3 px-6">Probabilidade</th>
                        <th className="py-3 px-6">Mitigação definida</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {RISKS_LIST.map((risk) => (
                        <tr key={risk.title} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-6 font-medium text-slate-900">{risk.title}</td>
                          <td className="py-3.5 px-6 text-slate-700 whitespace-nowrap">
                            {risk.impact}
                          </td>
                          <td className="py-3.5 px-6 text-slate-700 whitespace-nowrap">
                            {risk.probability}
                          </td>
                          <td className="py-3.5 px-6 text-slate-600">{risk.mitigation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Interactive Preparation Checklist */}
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      Checklist de preparação da fundação
                    </h2>
                    <p className="text-sm text-slate-600">
                      Marcos necessários antes de expandir para todos os módulos comerciais.
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 whitespace-nowrap">
                    {completedCount} / {PROJECT_MILESTONES.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {PROJECT_MILESTONES.map((milestone) => {
                    const checked = Boolean(completedMilestones[milestone.id]);
                    return (
                      <label
                        key={milestone.id}
                        className="py-3 flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleMilestone(milestone.id)}
                            className="w-4 h-4 accent-teal-700 rounded shrink-0"
                          />
                          <span
                            className={`text-sm ${
                              checked ? 'text-slate-500 line-through' : 'text-slate-800'
                            }`}
                          >
                            {milestone.label}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                          {milestone.stage}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}


export default function App() {
  if (window.location.pathname === '/') return <PublicHome />;
  return <WorkspaceApp />;
}
