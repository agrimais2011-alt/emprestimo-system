import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

interface PromissoryNote {
  id: number;
  loan_id: number;
  client_name: string;
  principal_amount: number;
  total_amount: number;
  status: string;
  created_at: string;
}

const statusLabels: Record<string, { label: string; variant: 'default' | 'success' | 'destructive' }> = {
  pending_client_signature: { label: 'Aguardando cliente', variant: 'default' },
  pending_admin_signature: { label: 'Aguardando credor', variant: 'default' },
  fully_signed: { label: 'Assinada', variant: 'success' },
};

export function PromissoryNotesListPage() {
  const [notes, setNotes] = useState<PromissoryNote[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get<PromissoryNote[]>('/api/promissory-notes')
      .then(setNotes)
      .catch((err) => console.error('Erro ao carregar notas:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FileText className="w-7 h-7" />
        <h1 className="text-3xl font-bold">Notas Promissórias</h1>
      </div>

      {loading ? (
        <div className="text-center py-12">Carregando...</div>
      ) : notes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma nota promissória ainda
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => {
            const st = statusLabels[note.status] ?? statusLabels.pending_client_signature;
            return (
              <Card key={note.id}>
                <CardContent className="py-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">{note.client_name}</p>
                      <p className="text-sm text-muted-foreground">
                        Empréstimo #{note.loan_id} · {formatCurrency(note.total_amount)} · {formatDate(note.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={st.variant}>{st.label}</Badge>
                      <Button size="sm" variant="outline" onClick={() => navigate(`/notas-promissorias/${note.id}`)}>
                        <Eye className="w-4 h-4 mr-1" />
                        {note.status === 'fully_signed' ? 'Ver / PDF' : 'Assinar'}
                      </Button>
                    </div>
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
