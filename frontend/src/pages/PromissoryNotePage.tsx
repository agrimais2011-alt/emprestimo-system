import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SignaturePad } from '@/components/SignaturePad';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';
import { generatePromissoryPDF } from '@/lib/promissory-pdf';

interface PromissoryNote {
  id: number;
  loan_id: number;
  client_name: string;
  client_cpf: string;
  principal_amount: number;
  total_amount: number;
  monthly_interest_rate: number;
  installments_count: number;
  start_date: string;
  client_signature: string | null;
  admin_signature: string | null;
  status: string;
  signed_by_client_at: string | null;
  signed_by_admin_at: string | null;
  created_at: string;
}

const statusLabels: Record<string, { label: string; variant: 'default' | 'success' | 'destructive' }> = {
  pending_client_signature: { label: 'Aguardando assinatura do cliente', variant: 'default' },
  pending_admin_signature: { label: 'Aguardando assinatura do credor', variant: 'default' },
  fully_signed: { label: 'Totalmente assinada', variant: 'success' },
};

export function PromissoryNotePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const [note, setNote] = useState<PromissoryNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadNote();
  }, [id]);

  const loadNote = async () => {
    try {
      const data = await api.get<PromissoryNote>(`/api/promissory-notes/${id}`);
      setNote(data);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar nota promissória');
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async (signature: string) => {
    if (!note) return;
    setSigning(true);
    setError('');
    try {
      const endpoint = isAdmin
        ? `/api/promissory-notes/${note.id}/sign-admin`
        : `/api/promissory-notes/${note.id}/sign-client`;
      await api.put(endpoint, { signature });
      await loadNote();
    } catch (err: any) {
      setError(err.message || 'Erro ao assinar');
    } finally {
      setSigning(false);
    }
  };

  const handleDownloadPDF = () => {
    if (!note) return;
    generatePromissoryPDF(note);
  };

  if (loading) return <div className="text-center py-12">Carregando...</div>;
  if (!note) return <div className="text-center py-12 text-muted-foreground">Nota não encontrada</div>;

  const st = statusLabels[note.status] ?? statusLabels.pending_client_signature;
  const canClientSign = !isAdmin && !note.client_signature;
  const canAdminSign = isAdmin && !note.admin_signature;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Nota Promissória</h1>
          <p className="text-sm text-muted-foreground">Empréstimo #{note.loan_id}</p>
        </div>
        <Badge variant={st.variant} className="ml-auto">{st.label}</Badge>
      </div>

      {/* Dados da nota */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Dados da Nota Promissória
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Devedor</p>
              <p className="font-semibold">{note.client_name}</p>
            </div>
            <div>
              <p className="text-muted-foreground">CPF</p>
              <p className="font-semibold">{note.client_cpf}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Valor Principal</p>
              <p className="font-semibold">{formatCurrency(note.principal_amount)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Valor Total</p>
              <p className="font-semibold">{formatCurrency(note.total_amount)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Taxa de Juros</p>
              <p className="font-semibold">{note.monthly_interest_rate}% ao mês</p>
            </div>
            <div>
              <p className="text-muted-foreground">Parcelas</p>
              <p className="font-semibold">{note.installments_count}x</p>
            </div>
            <div>
              <p className="text-muted-foreground">Data de Emissão</p>
              <p className="font-semibold">{formatDate(note.start_date)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Criada em</p>
              <p className="font-semibold">{formatDate(note.created_at)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assinaturas */}
      <Card>
        <CardHeader>
          <CardTitle>Assinaturas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Assinatura do cliente */}
          <div className="space-y-2">
            <p className="text-sm font-medium">Assinatura do Devedor (Cliente)</p>
            {note.client_signature ? (
              <div className="border border-border rounded-lg p-2 bg-accent/30">
                <img src={note.client_signature} alt="Assinatura do cliente" className="max-h-32 mx-auto" />
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Assinado em: {note.signed_by_client_at ? formatDate(note.signed_by_client_at) : '—'}
                </p>
              </div>
            ) : canClientSign ? (
              <SignaturePad onSave={handleSign} disabled={signing} />
            ) : (
              <div className="border border-dashed border-border rounded-lg p-8 text-center text-muted-foreground">
                Aguardando assinatura do cliente
              </div>
            )}
          </div>

          {/* Assinatura do admin */}
          <div className="space-y-2">
            <p className="text-sm font-medium">Assinatura do Credor (Admin)</p>
            {note.admin_signature ? (
              <div className="border border-border rounded-lg p-2 bg-accent/30">
                <img src={note.admin_signature} alt="Assinatura do admin" className="max-h-32 mx-auto" />
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Assinado em: {note.signed_by_admin_at ? formatDate(note.signed_by_admin_at) : '—'}
                </p>
              </div>
            ) : canAdminSign ? (
              <SignaturePad onSave={handleSign} disabled={signing} />
            ) : (
              <div className="border border-dashed border-border rounded-lg p-8 text-center text-muted-foreground">
                Aguardando assinatura do credor
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
      )}

      {/* Botão de download PDF */}
      {note.status === 'fully_signed' && (
        <Card>
          <CardContent className="py-4 flex items-center justify-between">
            <p className="text-sm font-medium">Nota completamente assinada. Pronta para download.</p>
            <Button onClick={handleDownloadPDF}>
              <Download className="w-4 h-4 mr-2" />
              Baixar PDF
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
