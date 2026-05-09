import { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

interface LoanRequest {
  id: number;
  client_name: string;
  client_email: string;
  amount_requested: number;
  reason: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

interface ApproveFormState {
  monthly_interest_rate: string;
  installments_count: string;
  start_date: string;
  admin_notes: string;
}

export function AdminLoanRequestsPage() {
  const [requests, setRequests] = useState<LoanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [approveForm, setApproveForm] = useState<ApproveFormState>({
    monthly_interest_rate: '',
    installments_count: '',
    start_date: new Date().toISOString().split('T')[0],
    admin_notes: '',
  });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await api.get<LoanRequest[]>('/api/loan-requests');
      setRequests(data);
    } catch (err) {
      console.error('Erro ao carregar solicitações:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    setError('');
    setProcessing(true);
    try {
      await api.put(`/api/loan-requests/${id}/approve`, {
        monthly_interest_rate: parseFloat(approveForm.monthly_interest_rate),
        installments_count: parseInt(approveForm.installments_count),
        start_date: approveForm.start_date,
        admin_notes: approveForm.admin_notes || undefined,
      });
      setApprovingId(null);
      await loadRequests();
    } catch (err: any) {
      setError(err.message || 'Erro ao aprovar');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (id: number) => {
    if (!confirm('Confirmar rejeição desta solicitação?')) return;
    try {
      await api.put(`/api/loan-requests/${id}/reject`, {});
      await loadRequests();
    } catch (err) {
      console.error('Erro ao rejeitar:', err);
    }
  };

  const statusConfig: Record<string, { label: string; variant: 'default' | 'success' | 'destructive' }> = {
    pending: { label: 'Pendente', variant: 'default' },
    approved: { label: 'Aprovado', variant: 'success' },
    rejected: { label: 'Recusado', variant: 'destructive' },
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Solicitações de Empréstimo</h1>

      {loading ? (
        <div className="text-center py-12">Carregando...</div>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma solicitação recebida
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const st = statusConfig[req.status] ?? statusConfig.pending;
            return (
              <Card key={req.id}>
                <CardContent className="py-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold">{req.client_name}</p>
                      <p className="text-sm text-muted-foreground">{req.client_email}</p>
                      <p className="text-lg font-bold mt-1">{formatCurrency(req.amount_requested)}</p>
                      {req.reason && <p className="text-sm text-muted-foreground mt-1">{req.reason}</p>}
                      <p className="text-xs text-muted-foreground mt-1">{formatDate(req.created_at)}</p>
                    </div>
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </div>

                  {req.status === 'pending' && approvingId !== req.id && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => { setApprovingId(req.id); setError(''); }}>
                        <Check className="w-4 h-4 mr-1" /> Aprovar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleReject(req.id)}>
                        <X className="w-4 h-4 mr-1" /> Rejeitar
                      </Button>
                    </div>
                  )}

                  {req.status === 'pending' && approvingId === req.id && (
                    <div className="border border-border rounded-lg p-4 space-y-3 bg-accent/30">
                      <p className="font-medium text-sm">Definir condições do empréstimo</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Taxa de Juros (% ao mês) *</Label>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="ex: 5"
                            value={approveForm.monthly_interest_rate}
                            onChange={(e) => setApproveForm({ ...approveForm, monthly_interest_rate: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Número de Parcelas *</Label>
                          <Input
                            type="number"
                            min="1"
                            placeholder="ex: 12"
                            value={approveForm.installments_count}
                            onChange={(e) => setApproveForm({ ...approveForm, installments_count: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Data de Início *</Label>
                          <Input
                            type="date"
                            value={approveForm.start_date}
                            onChange={(e) => setApproveForm({ ...approveForm, start_date: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Observações</Label>
                        <Input
                          type="text"
                          placeholder="Opcional"
                          value={approveForm.admin_notes}
                          onChange={(e) => setApproveForm({ ...approveForm, admin_notes: e.target.value })}
                        />
                      </div>
                      {error && (
                        <div className="text-sm text-destructive bg-destructive/10 p-2 rounded">{error}</div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApprove(req.id)}
                          disabled={processing || !approveForm.monthly_interest_rate || !approveForm.installments_count}
                        >
                          {processing ? 'Processando...' : 'Confirmar Aprovação'}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setApprovingId(null)}>
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
