import { useEffect, useState } from 'react';
import { Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { PaymentDialog } from '@/components/PaymentDialog';

interface Installment {
  id: number;
  loan_id: number;
  sequence: number;
  due_date: string;
  expected_amount: number;
  interest_amount: number;
  paid_amount?: number;
  payment_date?: string;
  status: string;
  client_name: string;
  late_fee_amount?: number;
  late_interest_amount?: number;
}

export function InstallmentsPage() {
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [payingInstallment, setPayingInstallment] = useState<Installment | null>(null);

  useEffect(() => {
    loadInstallments();
  }, [filter]);

  const loadInstallments = async () => {
    try {
      await api.post('/api/installments/update-statuses');
      const query = filter !== 'all' ? `?status=${filter}` : '';
      const data = await api.get<Installment[]>(`/api/installments${query}`);
      setInstallments(data);
    } catch (error) {
      console.error('Erro ao carregar parcelas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentComplete = () => {
    setPayingInstallment(null);
    loadInstallments();
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: { variant: 'default' as const, label: 'Pendente' },
      paid: { variant: 'success' as const, label: 'Paga' },
      overdue: { variant: 'destructive' as const, label: 'Atrasada' },
    };
    const config = variants[status as keyof typeof variants] || variants.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Parcelas</h1>
      </div>

      <div className="flex gap-2">
        {['all', 'pending', 'overdue', 'paid'].map((status) => (
          <Button
            key={status}
            variant={filter === status ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(status)}
          >
            {status === 'all' && 'Todas'}
            {status === 'pending' && 'Pendentes'}
            {status === 'overdue' && 'Atrasadas'}
            {status === 'paid' && 'Pagas'}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12">Carregando...</div>
          ) : installments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              Nenhuma parcela encontrada
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-4 font-medium">Cliente</th>
                    <th className="text-left p-4 font-medium">Parcela</th>
                    <th className="text-left p-4 font-medium">Vencimento</th>
                    <th className="text-left p-4 font-medium">Valor</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-right p-4 font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {installments.map((installment) => (
                    <tr
                      key={installment.id}
                      className="border-b border-border hover:bg-accent/50"
                    >
                      <td className="p-4">{installment.client_name}</td>
                      <td className="p-4">#{installment.sequence}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {installment.status === 'overdue' && (
                            <AlertCircle className="w-4 h-4 text-destructive" />
                          )}
                          {formatDate(installment.due_date)}
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="font-semibold">{formatCurrency(installment.expected_amount)}</p>
                          {installment.status === 'paid' && installment.paid_amount && (
                            <p className="text-sm text-muted-foreground">
                              Pago: {formatCurrency(installment.paid_amount)}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="p-4">{getStatusBadge(installment.status)}</td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-2">
                          {installment.status !== 'paid' && (
                            <Button
                              size="sm"
                              onClick={() => setPayingInstallment(installment)}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Pagar
                            </Button>
                          )}
                          {installment.status === 'paid' && (
                            <span className="text-sm text-muted-foreground">
                              {formatDate(installment.payment_date!)}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {payingInstallment && (
        <PaymentDialog
          installment={payingInstallment}
          onClose={() => setPayingInstallment(null)}
          onSuccess={handlePaymentComplete}
        />
      )}
    </div>
  );
}
