import { useEffect, useState } from 'react';
import { Plus, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { LoanForm } from '@/components/LoanForm';
import { useAuthStore } from '@/stores/auth';

interface Loan {
  id: number;
  client_id: number;
  client_name: string;
  principal_amount: number;
  monthly_interest_rate: number;
  installments_count: number;
  start_date: string;
  total_expected_amount: number;
  status: string;
}

export function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    loadLoans();
  }, []);

  const loadLoans = async () => {
    try {
      const data = await api.get<Loan[]>('/api/loans');
      setLoans(data);
    } catch (error) {
      console.error('Erro ao carregar empréstimos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    loadLoans();
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      active: { variant: 'default' as const, label: 'Ativo' },
      paid: { variant: 'success' as const, label: 'Quitado' },
      overdue: { variant: 'destructive' as const, label: 'Inadimplente' },
    };
    const config = variants[status as keyof typeof variants] || variants.active;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">
          {isAdmin ? 'Empréstimos' : 'Meus Empréstimos'}
        </h1>
        {isAdmin && (
          <Button onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Empréstimo
          </Button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12">Carregando...</div>
      ) : loans.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-muted-foreground">
            Nenhum empréstimo cadastrado
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {loans.map((loan) => (
            <Card key={loan.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl">{loan.client_name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Empréstimo #{loan.id} • {formatDate(loan.start_date)}
                    </p>
                  </div>
                  {getStatusBadge(loan.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Valor Principal</p>
                    <p className="text-lg font-semibold">{formatCurrency(loan.principal_amount)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Taxa de Juros</p>
                    <p className="text-lg font-semibold">{loan.monthly_interest_rate}% / mês</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Parcelas</p>
                    <p className="text-lg font-semibold">{loan.installments_count}x</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Previsto</p>
                    <p className="text-lg font-semibold text-success">
                      {formatCurrency(loan.total_expected_amount)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/emprestimos/${loan.id}`)}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Ver Detalhes
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showForm && <LoanForm onClose={handleCloseForm} />}
    </div>
  );
}
