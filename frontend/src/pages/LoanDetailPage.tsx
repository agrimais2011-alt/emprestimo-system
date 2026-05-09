import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, AlertCircle, Pencil, Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { PaymentDialog } from '@/components/PaymentDialog';
import { useAuthStore } from '@/stores/auth';

interface Installment {
  id: number;
  loan_id: number;
  sequence: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  expected_amount: number;
  paid_amount: number;
  payment_date: string | null;
  interest_paid_amount: number;
  amortization_amount: number;
  late_fee_amount: number;
  status: string;
  client_name: string;
}

interface LoanDetails {
  id: number;
  client_id: number;
  client_name: string;
  principal_amount: number;
  monthly_interest_rate: number;
  installments_count: number;
  start_date: string;
  end_date: string;
  status: string;
  total_expected_amount: number;
  total_interest: number;
  total_paid: number;
  amortized_amount: number;
  current_balance: number;
  installments: Installment[];
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'success' | 'destructive' }> = {
  pending: { label: 'Pendente', variant: 'default' },
  paid: { label: 'Paga', variant: 'success' },
  overdue: { label: 'Atrasada', variant: 'destructive' },
};

const loanStatusConfig: Record<string, { label: string; variant: 'default' | 'success' | 'destructive' }> = {
  active: { label: 'Ativo', variant: 'default' },
  paid: { label: 'Quitado', variant: 'success' },
  overdue: { label: 'Inadimplente', variant: 'destructive' },
};

// ---- Modal helpers ----
function ModalOverlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-card border border-border rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

// ---- Edit Loan Modal ----
function EditLoanModal({
  loan,
  onClose,
  onSaved,
}: {
  loan: LoanDetails;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    principal_amount: String(loan.principal_amount),
    monthly_interest_rate: String(loan.monthly_interest_rate),
    installments_count: String(loan.installments_count),
    start_date: loan.start_date,
    status: loan.status,
    current_balance: String(loan.current_balance),
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.put(`/api/loans/${loan.id}`, {
        principal_amount: parseFloat(form.principal_amount),
        monthly_interest_rate: parseFloat(form.monthly_interest_rate),
        installments_count: parseInt(form.installments_count),
        start_date: form.start_date,
        status: form.status,
        current_balance: parseFloat(form.current_balance),
      });
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6">
        <h2 className="text-lg font-semibold mb-4">Editar Empréstimo #{loan.id}</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="principal_amount">Valor Principal</Label>
              <Input name="principal_amount" type="number" step="0.01" value={form.principal_amount} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="monthly_interest_rate">Taxa Mensal (%)</Label>
              <Input name="monthly_interest_rate" type="number" step="0.01" value={form.monthly_interest_rate} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="installments_count">Nº de Parcelas</Label>
              <Input name="installments_count" type="number" min="1" value={form.installments_count} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="start_date">Data Início</Label>
              <Input name="start_date" type="date" value={form.start_date} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="current_balance">Saldo Devedor</Label>
              <Input name="current_balance" type="number" step="0.01" min="0" value={form.current_balance} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="status">Status</Label>
              <select name="status" value={form.status} onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="active">Ativo</option>
                <option value="paid">Quitado</option>
                <option value="overdue">Inadimplente</option>
              </select>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

// ---- Edit Installment Modal ----
function EditInstallmentModal({
  installment,
  onClose,
  onSaved,
}: {
  installment: Installment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    due_date: installment.due_date,
    principal_amount: String(installment.principal_amount),
    interest_amount: String(installment.interest_amount),
    expected_amount: String(installment.expected_amount),
    paid_amount: String(installment.paid_amount ?? 0),
    payment_date: installment.payment_date ?? '',
    status: installment.status,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.put(`/api/installments/${installment.id}`, {
        due_date: form.due_date,
        principal_amount: parseFloat(form.principal_amount),
        interest_amount: parseFloat(form.interest_amount),
        expected_amount: parseFloat(form.expected_amount),
        paid_amount: parseFloat(form.paid_amount),
        payment_date: form.payment_date || null,
        status: form.status,
      });
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6">
        <h2 className="text-lg font-semibold mb-4">Editar Parcela #{installment.sequence}</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Vencimento</Label>
              <Input name="due_date" type="date" value={form.due_date} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <select name="status" value={form.status} onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="pending">Pendente</option>
                <option value="paid">Paga</option>
                <option value="overdue">Atrasada</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Principal</Label>
              <Input name="principal_amount" type="number" step="0.01" min="0" value={form.principal_amount} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label>Juros</Label>
              <Input name="interest_amount" type="number" step="0.01" min="0" value={form.interest_amount} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label>Total Esperado</Label>
              <Input name="expected_amount" type="number" step="0.01" min="0" value={form.expected_amount} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label>Valor Pago</Label>
              <Input name="paid_amount" type="number" step="0.01" min="0" value={form.paid_amount} onChange={handleChange} />
            </div>
            <div className="space-y-1 col-span-2">
              <Label>Data de Pagamento</Label>
              <Input name="payment_date" type="date" value={form.payment_date} onChange={handleChange} />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

// ---- Add Installment Modal ----
function AddInstallmentModal({
  loanId,
  onClose,
  onSaved,
}: {
  loanId: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    due_date: '',
    principal_amount: '',
    interest_amount: '',
    expected_amount: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post(`/api/loans/${loanId}/installments`, {
        due_date: form.due_date,
        principal_amount: parseFloat(form.principal_amount),
        interest_amount: parseFloat(form.interest_amount),
        expected_amount: parseFloat(form.expected_amount),
      });
      onSaved();
    } catch (err: any) {
      setError(err.message || 'Erro ao adicionar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6">
        <h2 className="text-lg font-semibold mb-4">Adicionar Parcela</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1 col-span-2">
              <Label>Vencimento</Label>
              <Input name="due_date" type="date" value={form.due_date} onChange={handleChange} required />
            </div>
            <div className="space-y-1">
              <Label>Principal</Label>
              <Input name="principal_amount" type="number" step="0.01" min="0" value={form.principal_amount} onChange={handleChange} required placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <Label>Juros</Label>
              <Input name="interest_amount" type="number" step="0.01" min="0" value={form.interest_amount} onChange={handleChange} required placeholder="0.00" />
            </div>
            <div className="space-y-1 col-span-2">
              <Label>Total Esperado</Label>
              <Input name="expected_amount" type="number" step="0.01" min="0" value={form.expected_amount} onChange={handleChange} required placeholder="0.00" />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={saving}>{saving ? 'Adicionando...' : 'Adicionar'}</Button>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

// ---- Confirm Delete Modal ----
function ConfirmDeleteModal({
  title,
  message,
  onConfirm,
  onClose,
  loading,
}: {
  title: string;
  message: string;
  onConfirm: () => void;
  onClose: () => void;
  loading?: boolean;
}) {
  return (
    <ModalOverlay onClose={onClose}>
      <div className="p-6">
        <h2 className="text-lg font-semibold mb-2">{title}</h2>
        <p className="text-sm text-muted-foreground mb-6">{message}</p>
        <div className="flex gap-2">
          <Button variant="destructive" onClick={onConfirm} disabled={loading}>
            {loading ? 'Excluindo...' : 'Excluir'}
          </Button>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
        </div>
      </div>
    </ModalOverlay>
  );
}

// ---- Main Component ----
export function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const [details, setDetails] = useState<LoanDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [payingInstallment, setPayingInstallment] = useState<Installment | null>(null);

  // Admin modal states
  const [editingLoan, setEditingLoan] = useState(false);
  const [deletingLoan, setDeletingLoan] = useState(false);
  const [deletingLoanLoading, setDeletingLoanLoading] = useState(false);
  const [editingInstallment, setEditingInstallment] = useState<Installment | null>(null);
  const [deletingInstallment, setDeletingInstallment] = useState<Installment | null>(null);
  const [deletingInstallmentLoading, setDeletingInstallmentLoading] = useState(false);
  const [addingInstallment, setAddingInstallment] = useState(false);

  useEffect(() => {
    loadDetails();
  }, [id]);

  const loadDetails = async () => {
    try {
      const data = await api.get<LoanDetails>(`/api/loans/${id}/details`);
      setDetails(data);
    } catch (err) {
      console.error('Erro ao carregar detalhes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentComplete = () => {
    setPayingInstallment(null);
    loadDetails();
  };

  const handleDeleteLoan = async () => {
    setDeletingLoanLoading(true);
    try {
      await api.delete(`/api/loans/${id}`);
      navigate('/emprestimos');
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir empréstimo');
      setDeletingLoanLoading(false);
      setDeletingLoan(false);
    }
  };

  const handleDeleteInstallment = async () => {
    if (!deletingInstallment) return;
    setDeletingInstallmentLoading(true);
    try {
      await api.delete(`/api/installments/${deletingInstallment.id}`);
      setDeletingInstallment(null);
      loadDetails();
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir parcela');
    } finally {
      setDeletingInstallmentLoading(false);
    }
  };

  if (loading) return <div className="text-center py-12">Carregando...</div>;
  if (!details) return <div className="text-center py-12 text-muted-foreground">Empréstimo não encontrado.</div>;

  const loanSt = loanStatusConfig[details.status] ?? loanStatusConfig.active;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 flex-wrap">
        <Button variant="outline" size="sm" onClick={() => navigate('/emprestimos')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Empréstimo #{details.id}</h1>
          <p className="text-sm text-muted-foreground">{details.client_name}</p>
        </div>
        <Badge variant={loanSt.variant} className="ml-auto">{loanSt.label}</Badge>
        {isAdmin && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditingLoan(true)}>
              <Pencil className="w-3 h-3 mr-1" />
              Editar
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setDeletingLoan(true)}>
              <Trash2 className="w-3 h-3 mr-1" />
              Excluir
            </Button>
          </div>
        )}
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Valor Principal</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{formatCurrency(details.principal_amount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Taxa de Juros</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{details.monthly_interest_rate}% / mês</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Total de Juros</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{formatCurrency(details.total_interest)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Valor Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{formatCurrency(details.total_expected_amount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Data do Empréstimo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{formatDate(details.start_date)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Data Final Prevista</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{details.end_date ? formatDate(details.end_date) : '—'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Valor Abatido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-green-500">{formatCurrency(details.amortized_amount)}</p>
          </CardContent>
        </Card>
        <Card className="border-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-normal">Saldo Devedor</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-yellow-400">{formatCurrency(details.current_balance)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Parcelas */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Parcelas</CardTitle>
          {isAdmin && (
            <Button size="sm" onClick={() => setAddingInstallment(true)}>
              <Plus className="w-3 h-3 mr-1" />
              Adicionar Parcela
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-accent/30">
                  <th className="text-left p-3 font-medium">Nº</th>
                  <th className="text-left p-3 font-medium">Vencimento</th>
                  <th className="text-right p-3 font-medium">Principal</th>
                  <th className="text-right p-3 font-medium">Juros</th>
                  <th className="text-right p-3 font-medium">Total</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-left p-3 font-medium">Pago em</th>
                  <th className="text-right p-3 font-medium">Valor Pago</th>
                  <th className="text-right p-3 font-medium">Amortização</th>
                  <th className="text-right p-3 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {details.installments.map((inst) => {
                  const st = statusConfig[inst.status] ?? statusConfig.pending;
                  return (
                    <tr key={inst.id} className="border-b border-border hover:bg-accent/20">
                      <td className="p-3 font-medium">#{inst.sequence}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1">
                          {inst.status === 'overdue' && <AlertCircle className="w-3 h-3 text-destructive" />}
                          {formatDate(inst.due_date)}
                        </div>
                      </td>
                      <td className="p-3 text-right">{formatCurrency(inst.principal_amount)}</td>
                      <td className="p-3 text-right">{formatCurrency(inst.interest_amount)}</td>
                      <td className="p-3 text-right font-semibold">{formatCurrency(inst.expected_amount)}</td>
                      <td className="p-3"><Badge variant={st.variant}>{st.label}</Badge></td>
                      <td className="p-3 text-muted-foreground">
                        {inst.payment_date ? formatDate(inst.payment_date) : '—'}
                      </td>
                      <td className="p-3 text-right">
                        {inst.status === 'paid' ? formatCurrency(inst.paid_amount) : '—'}
                      </td>
                      <td className="p-3 text-right">
                        {inst.status === 'paid' && inst.amortization_amount > 0
                          ? <span className="text-green-500">{formatCurrency(inst.amortization_amount)}</span>
                          : '—'}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex justify-end gap-1">
                          {inst.status !== 'paid' && (
                            <Button size="sm" onClick={() => setPayingInstallment(inst)}>
                              <Check className="w-3 h-3 mr-1" />
                              Pagar
                            </Button>
                          )}
                          {isAdmin && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => setEditingInstallment(inst)}>
                                <Pencil className="w-3 h-3" />
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => setDeletingInstallment(inst)}>
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      {payingInstallment && (
        <PaymentDialog
          installment={payingInstallment}
          onClose={() => setPayingInstallment(null)}
          onSuccess={handlePaymentComplete}
        />
      )}

      {isAdmin && editingLoan && (
        <EditLoanModal
          loan={details}
          onClose={() => setEditingLoan(false)}
          onSaved={() => { setEditingLoan(false); loadDetails(); }}
        />
      )}

      {isAdmin && deletingLoan && (
        <ConfirmDeleteModal
          title="Excluir Empréstimo"
          message={`Tem certeza que deseja excluir o empréstimo #${details.id} de ${details.client_name}? Todas as parcelas serão removidas. Esta ação não pode ser desfeita.`}
          onConfirm={handleDeleteLoan}
          onClose={() => setDeletingLoan(false)}
          loading={deletingLoanLoading}
        />
      )}

      {isAdmin && editingInstallment && (
        <EditInstallmentModal
          installment={editingInstallment}
          onClose={() => setEditingInstallment(null)}
          onSaved={() => { setEditingInstallment(null); loadDetails(); }}
        />
      )}

      {isAdmin && deletingInstallment && (
        <ConfirmDeleteModal
          title="Excluir Parcela"
          message={`Tem certeza que deseja excluir a parcela #${deletingInstallment.sequence} (vencimento: ${formatDate(deletingInstallment.due_date)})? Esta ação não pode ser desfeita.`}
          onConfirm={handleDeleteInstallment}
          onClose={() => setDeletingInstallment(null)}
          loading={deletingInstallmentLoading}
        />
      )}

      {isAdmin && addingInstallment && (
        <AddInstallmentModal
          loanId={details.id}
          onClose={() => setAddingInstallment(false)}
          onSaved={() => { setAddingInstallment(false); loadDetails(); }}
        />
      )}
    </div>
  );
}
