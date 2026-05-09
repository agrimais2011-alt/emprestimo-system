import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { api } from '@/lib/api';

interface Client {
  id: number;
  name: string;
}

interface LoanFormProps {
  onClose: () => void;
}

export function LoanForm({ onClose }: LoanFormProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const data = await api.get<Client[]>('/api/clients');
      setClients(data);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      client_id: parseInt(formData.get('client_id') as string),
      principal_amount: parseFloat(formData.get('principal_amount') as string),
      monthly_interest_rate: parseFloat(formData.get('monthly_interest_rate') as string),
      installments_count: parseInt(formData.get('installments_count') as string),
      start_date: formData.get('start_date') as string,
    };

    try {
      await api.post('/api/loans', data);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao criar empréstimo');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-2xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Novo Empréstimo</CardTitle>
          <button onClick={onClose} className="hover:bg-accent rounded p-1">
            <X className="w-5 h-5" />
          </button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client_id">Cliente *</Label>
              <select
                id="client_id"
                name="client_id"
                required
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Selecione um cliente</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="principal_amount">Valor Principal (R$) *</Label>
                <Input
                  id="principal_amount"
                  name="principal_amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="1000.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="monthly_interest_rate">Taxa de Juros (% ao mês) *</Label>
                <Input
                  id="monthly_interest_rate"
                  name="monthly_interest_rate"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="5.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="installments_count">Número de Parcelas *</Label>
                <Input
                  id="installments_count"
                  name="installments_count"
                  type="number"
                  min="1"
                  required
                  placeholder="12"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="start_date">Data de Início *</Label>
                <Input
                  id="start_date"
                  name="start_date"
                  type="date"
                  required
                  defaultValue={today}
                />
              </div>
            </div>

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
                {loading ? 'Criando...' : 'Criar Empréstimo'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
