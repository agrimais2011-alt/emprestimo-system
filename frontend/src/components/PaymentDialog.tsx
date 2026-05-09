import { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

interface Installment {
  id: number;
  sequence: number;
  due_date: string;
  expected_amount: number;
  interest_amount: number;
  client_name: string;
}

interface PaymentDialogProps {
  installment: Installment;
  onClose: () => void;
  onSuccess: () => void;
}

export function PaymentDialog({ installment, onClose, onSuccess }: PaymentDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paidAmount, setPaidAmount] = useState<string>(installment.expected_amount.toFixed(2));
  const today = new Date().toISOString().split('T')[0];

  const breakdown = useMemo(() => {
    const paid = parseFloat(paidAmount) || 0;
    const interest = Number(installment.interest_amount);
    if (paid <= 0) return null;
    const interestCovered = Math.min(paid, interest);
    const amortization = Math.max(0, paid - interest);
    return { interestCovered, amortization };
  }, [paidAmount, installment.interest_amount]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      payment_date: formData.get('payment_date') as string,
      paid_amount: parseFloat(paidAmount),
    };

    try {
      await api.post(`/api/installments/${installment.id}/pay`, data);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Erro ao registrar pagamento');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Registrar Pagamento</CardTitle>
          <button onClick={onClose} className="hover:bg-accent rounded p-1">
            <X className="w-5 h-5" />
          </button>
        </CardHeader>
        <CardContent>
          <div className="mb-6 p-4 bg-accent rounded-lg space-y-2">
            <p className="text-sm text-muted-foreground">Cliente</p>
            <p className="font-semibold">{installment.client_name}</p>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <p className="text-sm text-muted-foreground">Parcela</p>
                <p className="font-semibold">#{installment.sequence}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Valor da Parcela</p>
                <p className="font-semibold">{formatCurrency(installment.expected_amount)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Juros</p>
                <p className="font-semibold">{formatCurrency(installment.interest_amount)}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="payment_date">Data do Pagamento *</Label>
              <Input
                id="payment_date"
                name="payment_date"
                type="date"
                required
                defaultValue={today}
              />
              <p className="text-xs text-muted-foreground">
                Se pagar em atraso, multa e juros serão calculados automaticamente.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="paid_amount">Valor Pago *</Label>
              <Input
                id="paid_amount"
                name="paid_amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Valor maior que os juros amortiza o saldo devedor.
              </p>
            </div>

            {breakdown && (
              <div className="p-3 bg-accent/50 rounded-md text-sm space-y-1">
                <p className="font-medium text-foreground">Breakdown do pagamento:</p>
                <p className="text-muted-foreground">
                  Juros cobertos: <span className="text-foreground font-semibold">{formatCurrency(breakdown.interestCovered)}</span>
                </p>
                {breakdown.amortization > 0 && (
                  <p className="text-muted-foreground">
                    Amortização do principal:{' '}
                    <span className="text-green-500 font-semibold">{formatCurrency(breakdown.amortization)}</span>
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Processando...' : 'Confirmar Pagamento'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
