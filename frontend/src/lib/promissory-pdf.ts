import jsPDF from 'jspdf';

interface PromissoryData {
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
  signed_by_client_at: string | null;
  signed_by_admin_at: string | null;
}

function formatCurrencyPDF(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDatePDF(date: string): string {
  return new Date(date).toLocaleDateString('pt-BR');
}

function formatCPF(cpf: string): string {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length === 11) {
    return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  return cpf;
}

export function generatePromissoryPDF(data: PromissoryData) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  let y = 25;

  // Título
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('NOTA PROMISSÓRIA', pageWidth / 2, y, { align: 'center' });
  y += 10;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nº ${String(data.id).padStart(6, '0')}`, pageWidth / 2, y, { align: 'center' });
  y += 15;

  // Linha divisória
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  // Valor
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`VALOR: ${formatCurrencyPDF(data.total_amount)}`, margin, y);
  doc.text(`DATA: ${formatDatePDF(data.start_date)}`, pageWidth - margin, y, { align: 'right' });
  y += 12;

  // Corpo do texto
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  const monthlyPayment = data.total_amount / data.installments_count;

  const bodyText = `Pelo presente título, eu, ${data.client_name}, inscrito(a) no CPF sob o nº ${formatCPF(data.client_cpf)}, ` +
    `prometo pagar ao portador desta Nota Promissória, ou à sua ordem, a quantia de ${formatCurrencyPDF(data.total_amount)} ` +
    `(${extenso(data.total_amount)}), ` +
    `em ${data.installments_count} (${extensoNumero(data.installments_count)}) parcelas mensais e consecutivas ` +
    `de ${formatCurrencyPDF(monthlyPayment)} cada, com taxa de juros de ${data.monthly_interest_rate}% ao mês, ` +
    `vencendo-se a primeira no prazo de 30 (trinta) dias a contar da data de emissão deste título.`;

  const lines = doc.splitTextToSize(bodyText, pageWidth - margin * 2);
  doc.text(lines, margin, y);
  y += lines.length * 5 + 10;

  // Parágrafo adicional
  const para2 = `Em caso de mora, o devedor se sujeita ao pagamento de multa de 2% (dois por cento) sobre o valor ` +
    `da parcela em atraso, acrescida de juros moratórios de 1% (um por cento) ao mês, calculados pro-rata-die, ` +
    `sem prejuízo da atualização monetária.`;
  const lines2 = doc.splitTextToSize(para2, pageWidth - margin * 2);
  doc.text(lines2, margin, y);
  y += lines2.length * 5 + 10;

  const para3 = `A falta de pagamento de qualquer parcela no vencimento acarretará o vencimento antecipado ` +
    `de todas as demais parcelas vincendas, tornando-se exigível a totalidade do saldo devedor.`;
  const lines3 = doc.splitTextToSize(para3, pageWidth - margin * 2);
  doc.text(lines3, margin, y);
  y += lines3.length * 5 + 15;

  // Resumo financeiro
  doc.setFont('helvetica', 'bold');
  doc.text('RESUMO FINANCEIRO:', margin, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.text(`Valor Principal: ${formatCurrencyPDF(data.principal_amount)}`, margin + 5, y); y += 6;
  doc.text(`Taxa de Juros: ${data.monthly_interest_rate}% ao mês`, margin + 5, y); y += 6;
  doc.text(`Nº de Parcelas: ${data.installments_count}`, margin + 5, y); y += 6;
  doc.text(`Valor Total: ${formatCurrencyPDF(data.total_amount)}`, margin + 5, y); y += 6;
  doc.text(`Valor por Parcela: ${formatCurrencyPDF(monthlyPayment)}`, margin + 5, y); y += 6;
  doc.text(`Data de Emissão: ${formatDatePDF(data.start_date)}`, margin + 5, y);
  y += 20;

  // Assinaturas
  doc.setLineWidth(0.3);

  // Assinatura do devedor
  const sigY = y;
  if (data.client_signature) {
    try {
      doc.addImage(data.client_signature, 'PNG', margin, sigY - 15, 60, 25);
    } catch {
      // Fallback se imagem não carregar
    }
  }
  doc.line(margin, sigY + 12, margin + 70, sigY + 12);
  doc.setFontSize(9);
  doc.text('Devedor(a)', margin + 35, sigY + 17, { align: 'center' });
  doc.text(data.client_name, margin + 35, sigY + 22, { align: 'center' });
  doc.text(`CPF: ${formatCPF(data.client_cpf)}`, margin + 35, sigY + 27, { align: 'center' });
  if (data.signed_by_client_at) {
    doc.text(`Assinado em: ${formatDatePDF(data.signed_by_client_at)}`, margin + 35, sigY + 32, { align: 'center' });
  }

  // Assinatura do credor
  if (data.admin_signature) {
    try {
      doc.addImage(data.admin_signature, 'PNG', pageWidth - margin - 70, sigY - 15, 60, 25);
    } catch {
      // Fallback
    }
  }
  doc.line(pageWidth - margin - 70, sigY + 12, pageWidth - margin, sigY + 12);
  doc.text('Credor(a)', pageWidth - margin - 35, sigY + 17, { align: 'center' });
  if (data.signed_by_admin_at) {
    doc.text(`Assinado em: ${formatDatePDF(data.signed_by_admin_at)}`, pageWidth - margin - 35, sigY + 32, { align: 'center' });
  }

  // Rodapé
  const footerY = doc.internal.pageSize.getHeight() - 15;
  doc.setFontSize(8);
  doc.setTextColor(128);
  doc.text(
    `Documento gerado eletronicamente em ${new Date().toLocaleString('pt-BR')} | ID: ${String(data.id).padStart(6, '0')}`,
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );

  // Download
  doc.save(`nota-promissoria-${String(data.id).padStart(6, '0')}.pdf`);
}

// Helpers para extenso (simplificado)
function extenso(valor: number): string {
  return `${formatCurrencyPDF(valor)} em reais`;
}

function extensoNumero(n: number): string {
  const nomes = ['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
    'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];
  if (n <= 20) return nomes[n];
  return String(n);
}
