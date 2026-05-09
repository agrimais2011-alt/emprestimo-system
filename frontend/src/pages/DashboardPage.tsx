import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { TrendingUp, AlertCircle, DollarSign, Users, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuthStore } from '@/stores/auth';

interface DashboardData {
  total_lent: number;
  total_to_receive: number;
  total_overdue: number;
  active_loans: number;
  active_clients: number;
  upcoming_installments: any[];
  clients_detail?: any[];
}

interface ClientDetail {
  id: number;
  name: string;
  cpf: string;
  phone: string;
  loans_count: number;
  total_borrowed: number;
  total_pending: number;
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [clients, setClients] = useState<ClientDetail[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);

  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const dashboardData = await api.get<DashboardData>('/api/reports/dashboard');
      setData(dashboardData);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleCard = async (cardId: string) => {
    if (!isAdmin) return;
    if (expandedCard === cardId) {
      setExpandedCard(null);
      return;
    }
    setExpandedCard(cardId);

    if (cardId === 'clients' && clients.length === 0) {
      setLoadingClients(true);
      try {
        const clientsList = await api.get<any[]>('/api/clients');
        // Para cada cliente, buscar info de empréstimos
        const detailed: ClientDetail[] = [];
        for (const c of clientsList) {
          const loans = await api.get<any[]>(`/api/loans?client_id=${c.id}`);
          const totalBorrowed = loans.reduce((sum: number, l: any) => sum + Number(l.principal_amount), 0);
          const totalPending = loans.filter((l: any) => l.status !== 'paid')
            .reduce((sum: number, l: any) => sum + Number(l.current_balance ?? l.principal_amount), 0);
          detailed.push({
            id: c.id,
            name: c.name,
            cpf: c.cpf,
            phone: c.phone,
            loans_count: loans.length,
            total_borrowed: totalBorrowed,
            total_pending: totalPending,
          });
        }
        setClients(detailed);
      } catch (err) {
        console.error('Erro ao carregar clientes:', err);
      } finally {
        setLoadingClients(false);
      }
    }
  };

  if (loading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  if (!data) {
    return <div className="text-center py-12">Erro ao carregar dados</div>;
  }

  // Dashboard do CLIENT
  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Bem-vindo, {user?.name}</h1>
        <p className="text-muted-foreground">
          Acesse o menu lateral para ver seus empréstimos, parcelas ou solicitar um novo empréstimo.
        </p>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Próximos Vencimentos
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.upcoming_installments.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Nenhuma parcela pendente</p>
            ) : (
              <div className="space-y-3">
                {data.upcoming_installments.map((installment: any) => (
                  <div
                    key={installment.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-accent/50"
                  >
                    <div>
                      <p className="font-medium">Parcela {installment.sequence}</p>
                      <p className="text-sm text-muted-foreground">{formatDate(installment.due_date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatCurrency(installment.expected_amount)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Dashboard do ADMIN
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card
          className="cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
          onClick={() => toggleCard('total_lent')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Emprestado</CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(data.total_lent)}</div>
            <p className="text-xs text-muted-foreground mt-1">Clique para ver detalhes</p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
          onClick={() => toggleCard('to_receive')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total a Receber</CardTitle>
            <TrendingUp className="w-4 h-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{formatCurrency(data.total_to_receive)}</div>
            <p className="text-xs text-muted-foreground mt-1">Clique para ver detalhes</p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
          onClick={() => toggleCard('overdue')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Valor em Atraso</CardTitle>
            <AlertCircle className="w-4 h-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{formatCurrency(data.total_overdue)}</div>
            <p className="text-xs text-muted-foreground mt-1">Clique para ver detalhes</p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
          onClick={() => navigate('/emprestimos')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Empréstimos Ativos</CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.active_loans}</div>
            <p className="text-xs text-muted-foreground mt-1">Clique para ver todos</p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
          onClick={() => toggleCard('clients')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">{data.active_clients}</div>
              {expandedCard === 'clients' ? (
                <ChevronUp className="w-5 h-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Clique para expandir e ver todos os clientes</p>
          </CardContent>
        </Card>
      </div>

      {/* Expansão: Clientes */}
      {expandedCard === 'clients' && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Todos os Clientes ({clients.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingClients ? (
              <p className="text-center py-4 text-muted-foreground">Carregando clientes...</p>
            ) : clients.length === 0 ? (
              <p className="text-center py-4 text-muted-foreground">Nenhum cliente cadastrado</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 font-medium">Nome</th>
                      <th className="text-left p-3 font-medium">CPF</th>
                      <th className="text-left p-3 font-medium">Telefone</th>
                      <th className="text-right p-3 font-medium">Empréstimos</th>
                      <th className="text-right p-3 font-medium">Total Emprestado</th>
                      <th className="text-right p-3 font-medium">Saldo Devedor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map((client) => (
                      <tr
                        key={client.id}
                        className="border-b border-border hover:bg-accent/30 cursor-pointer"
                        onClick={() => navigate(`/emprestimos?client_id=${client.id}`)}
                      >
                        <td className="p-3 font-medium">{client.name}</td>
                        <td className="p-3 text-muted-foreground">{client.cpf}</td>
                        <td className="p-3 text-muted-foreground">{client.phone}</td>
                        <td className="p-3 text-right">{client.loans_count}</td>
                        <td className="p-3 text-right">{formatCurrency(client.total_borrowed)}</td>
                        <td className="p-3 text-right font-semibold text-yellow-400">
                          {formatCurrency(client.total_pending)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Expansão: Total Emprestado / A Receber / Em Atraso → vai pra empréstimos */}
      {(expandedCard === 'total_lent' || expandedCard === 'to_receive' || expandedCard === 'overdue') && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle>
              {expandedCard === 'total_lent' && 'Detalhes - Total Emprestado'}
              {expandedCard === 'to_receive' && 'Detalhes - A Receber'}
              {expandedCard === 'overdue' && 'Detalhes - Parcelas em Atraso'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {expandedCard === 'total_lent' && `Soma de todos os valores principais emprestados: ${formatCurrency(data.total_lent)}`}
              {expandedCard === 'to_receive' && `Total ainda pendente de recebimento (parcelas não pagas): ${formatCurrency(data.total_to_receive)}`}
              {expandedCard === 'overdue' && `Total de parcelas vencidas e não pagas: ${formatCurrency(data.total_overdue)}`}
            </p>
            <button
              className="text-sm text-primary hover:underline"
              onClick={() => {
                if (expandedCard === 'overdue') navigate('/parcelas');
                else navigate('/emprestimos');
              }}
            >
              Ver todos os detalhes →
            </button>
          </CardContent>
        </Card>
      )}

      {/* Próximos vencimentos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Próximos Vencimentos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.upcoming_installments.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">Nenhuma parcela pendente</p>
          ) : (
            <div className="space-y-3">
              {data.upcoming_installments.map((installment: any) => (
                <div
                  key={installment.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-accent/50"
                >
                  <div>
                    <p className="font-medium">{installment.client_name}</p>
                    <p className="text-sm text-muted-foreground">
                      Parcela {installment.sequence}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(installment.expected_amount)}</p>
                    <p className="text-sm text-muted-foreground">{formatDate(installment.due_date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
