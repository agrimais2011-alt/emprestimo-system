import { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface OverdueInstallment {
  id: number;
  sequence: number;
  due_date: string;
  expected_amount: number;
  client_name: string;
  client_phone: string;
  days_overdue: number;
}

interface LoanExport {
  id: number;
  client_name: string;
  client_cpf: string;
  client_phone: string;
  principal_amount: number;
  monthly_interest_rate: number;
  total_expected_amount: number;
  total_interest: number;
  total_paid: number;
  total_pending: number;
  current_balance: number;
  status: string;
  start_date: string;
  installments_count: number;
  installments_paid: number;
  installments_pending: number;
}

const statusLabel: Record<string, string> = {
  active: 'Ativo',
  paid: 'Quitado',
  overdue: 'Inadimplente',
};

export function ReportsPage() {
  const [overdueData, setOverdueData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

  useEffect(() => {
    loadOverdueReport();
  }, []);

  const loadOverdueReport = async () => {
    try {
      const data = await api.get('/api/reports/overdue');
      setOverdueData(data);
    } catch (error) {
      console.error('Erro ao carregar relatório:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchExportData = async (): Promise<LoanExport[]> => {
    return api.get<LoanExport[]>('/api/reports/export-data');
  };

  const handleExportPDF = async () => {
    setExporting('pdf');
    try {
      const loans = await fetchExportData();

      const doc = new jsPDF({ orientation: 'landscape' });
      const now = new Date().toLocaleString('pt-BR');

      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('CRED - Relatório de Empréstimos', 14, 16);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Gerado em: ${now}  |  Total: ${loans.length} empréstimos`, 14, 23);

      const rows = loans.map((l) => [
        `#${l.id}`,
        l.client_name,
        l.client_cpf || '—',
        formatCurrency(l.principal_amount),
        `${l.monthly_interest_rate}%`,
        formatCurrency(l.current_balance),
        formatCurrency(l.total_paid),
        statusLabel[l.status] ?? l.status,
        formatDate(l.start_date),
        `${l.installments_paid}/${l.installments_count}`,
      ]);

      autoTable(doc, {
        head: [['ID', 'Cliente', 'CPF', 'Principal', 'Taxa/mês', 'Saldo Dev.', 'Total Pago', 'Status', 'Início', 'Parcelas Pagas']],
        body: rows,
        startY: 28,
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 247, 250] },
      });

      doc.save(`relatorio-emprestimos-${Date.now()}.pdf`);
    } catch (err: any) {
      alert('Erro ao gerar PDF: ' + (err.message || 'Erro desconhecido'));
    } finally {
      setExporting(null);
    }
  };

  const handleExportExcel = async () => {
    setExporting('excel');
    try {
      const loans = await fetchExportData();

      const wsData = [
        ['ID', 'Cliente', 'CPF', 'Telefone', 'Principal (R$)', 'Taxa Mensal (%)', 'Total Esperado (R$)', 'Total Juros (R$)', 'Total Pago (R$)', 'Total Pendente (R$)', 'Saldo Devedor (R$)', 'Status', 'Data Início', 'Nº Parcelas', 'Parcelas Pagas', 'Parcelas Pendentes'],
        ...loans.map((l) => [
          l.id,
          l.client_name,
          l.client_cpf || '',
          l.client_phone || '',
          l.principal_amount,
          l.monthly_interest_rate,
          l.total_expected_amount,
          l.total_interest,
          l.total_paid,
          l.total_pending,
          l.current_balance,
          statusLabel[l.status] ?? l.status,
          l.start_date,
          l.installments_count,
          l.installments_paid,
          l.installments_pending,
        ]),
      ];

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Column widths
      ws['!cols'] = [
        { wch: 6 }, { wch: 25 }, { wch: 16 }, { wch: 16 },
        { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 },
        { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 12 },
        { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 16 },
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'Empréstimos');
      XLSX.writeFile(wb, `relatorio-emprestimos-${Date.now()}.xlsx`);
    } catch (err: any) {
      alert('Erro ao gerar Excel: ' + (err.message || 'Erro desconhecido'));
    } finally {
      setExporting(null);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl font-bold">Relatórios</h1>
        <div className="flex gap-2">
          <Button
            onClick={handleExportPDF}
            disabled={exporting !== null}
            variant="outline"
            size="sm"
          >
            <FileText className="w-4 h-4 mr-2" />
            {exporting === 'pdf' ? 'Gerando PDF...' : 'Exportar PDF'}
          </Button>
          <Button
            onClick={handleExportExcel}
            disabled={exporting !== null}
            variant="outline"
            size="sm"
          >
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            {exporting === 'excel' ? 'Gerando Excel...' : 'Exportar Excel'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Parcelas em Atraso</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total de Parcelas</span>
                <span className="font-semibold">{overdueData?.summary?.count || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor Total</span>
                <span className="font-semibold text-destructive">
                  {formatCurrency(overdueData?.summary?.total_amount || 0)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileDown className="w-5 h-5" />
              Exportar Dados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>Exporte todos os empréstimos com dados completos de clientes, valores, juros, saldo devedor e parcelas.</p>
            <div className="flex gap-2 pt-2">
              <Button onClick={handleExportPDF} disabled={exporting !== null} size="sm">
                <FileText className="w-3 h-3 mr-1" />
                PDF
              </Button>
              <Button onClick={handleExportExcel} disabled={exporting !== null} size="sm" variant="outline">
                <FileSpreadsheet className="w-3 h-3 mr-1" />
                Excel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detalhes de Inadimplência</CardTitle>
        </CardHeader>
        <CardContent>
          {!overdueData?.installments?.length ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma parcela em atraso
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-4 font-medium">Cliente</th>
                    <th className="text-left p-4 font-medium">Telefone</th>
                    <th className="text-left p-4 font-medium">Parcela</th>
                    <th className="text-left p-4 font-medium">Vencimento</th>
                    <th className="text-left p-4 font-medium">Dias em Atraso</th>
                    <th className="text-left p-4 font-medium">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {overdueData.installments.map((item: OverdueInstallment) => (
                    <tr key={item.id} className="border-b border-border hover:bg-accent/50">
                      <td className="p-4">{item.client_name}</td>
                      <td className="p-4">{item.client_phone}</td>
                      <td className="p-4">#{item.sequence}</td>
                      <td className="p-4">{formatDate(item.due_date)}</td>
                      <td className="p-4">
                        <Badge variant="destructive">{Math.floor(item.days_overdue)} dias</Badge>
                      </td>
                      <td className="p-4 font-semibold text-destructive">
                        {formatCurrency(item.expected_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
