import { useState, useEffect } from 'react';
import { PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

interface LoanRequest {
  id: number;
  amount_requested: number;
  reason: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

export function LoanRequestPage() {
  const [requests, setRequests] = useState<LoanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await api.get<LoanRequest[]>('/api/loan-requests/my');
      setRequests(data);
    } catch (err) {
      console.error('Erro ao carregar solicitações:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    try {
      await api.post('/api/loan-requests', {
        amount_requested: parseFloat(formData.get('amount_requested') as string),
        reason: formData.get('reason') as string,
      });
      setShowForm(false);
      await loadRequests();
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar solicitação');
    } finally {
      setSubmitting(false);
    }
  };

  const statusConfig: Record<string, { label: string; variant: 'default' | 'success' | 'destructive' }> = {
    pending: { label: 'Aguardando', variant: 'default' },
    approved: { label: 'Aprovado', variant: 'success' },
    rejected: { label: 'Recusado', variant: 'destructive' },
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Solicitar Empréstimo</h1>
        {!showForm && (
          <Button onClick={() => setShowForm(true)}>
            <PlusCircle className="w-4 h-4 mr-2" />
            Nova Solicitação
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Nova Solicitação</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="amount_requested">Valor desejado *</Label>
                <Input
                  id="amount_requested"
                  name="amount_requested"
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  placeholder="R$ 0,00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Motivo</Label>
                <textarea
                  id="reason"
                  name="reason"
                  rows={3}
                  placeholder="Descreva brevemente o motivo do empréstimo..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              {error && (
                <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
              )}
              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Enviando...' : 'Enviar Solicitação'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="text-center py-12">Carregando...</div>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma solicitação ainda. Clique em "Nova Solicitação" para começar.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const st = statusConfig[req.status] ?? statusConfig.pending;
            return (
              <Card key={req.id}>
                <CardContent className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-lg font-semibold">{formatCurrency(req.amount_requested)}</p>
                      {req.reason && <p className="text-sm text-muted-foreground mt-1">{req.reason}</p>}
                      {req.admin_notes && (
                        <p className="text-sm mt-2 italic text-muted-foreground">
                          Observação: {req.admin_notes}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">{formatDate(req.created_at)}</p>
                    </div>
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
