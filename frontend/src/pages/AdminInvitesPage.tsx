import { useState, useEffect } from 'react';
import { Link as LinkIcon, Copy, Check, ExternalLink, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { api } from '@/lib/api';

interface InviteLink {
  id: number;
  token: string;
  used_by: number | null;
  used_at: string | null;
  expires_at: string;
  created_at: string;
}

export function AdminInvitesPage() {
  const [invites, setInvites] = useState<InviteLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [newInviteLink, setNewInviteLink] = useState<string | null>(null);
  const [customBaseUrl, setCustomBaseUrl] = useState(() => {
    return localStorage.getItem('invite_base_url') || window.location.origin;
  });

  const baseUrl = customBaseUrl;

  useEffect(() => {
    loadInvites();
  }, []);

  const loadInvites = async () => {
    try {
      const data = await api.get<InviteLink[]>('/api/invites');
      setInvites(data);
    } catch (err) {
      console.error('Erro ao carregar convites:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const result = await api.post<{ token: string }>('/api/invites', { expires_in_hours: 72 });
      const link = `${baseUrl}/convite/${result.token}`;
      setNewInviteLink(link);
      await loadInvites();
    } catch (err) {
      console.error('Erro ao gerar convite:', err);
    } finally {
      setGenerating(false);
    }
  };

  const copyLink = (link: string, inviteId?: number) => {
    navigator.clipboard.writeText(link);
    if (inviteId) {
      setCopiedId(inviteId);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const shareLink = (link: string) => {
    if (navigator.share) {
      navigator.share({
        title: 'Convite - Sistema de Empréstimos',
        text: 'Você recebeu um convite para se cadastrar no sistema de empréstimos. Clique no link abaixo:',
        url: link,
      }).catch(() => {});
    } else {
      copyLink(link);
    }
  };

  const openLink = (link: string) => {
    window.open(link, '_blank');
  };

  const getInviteLink = (invite: InviteLink) => `${baseUrl}/convite/${invite.token}`;

  const isExpired = (invite: InviteLink) => {
    return !invite.used_by && new Date(invite.expires_at) < new Date();
  };

  const getStatus = (invite: InviteLink) => {
    if (invite.used_by) return { label: 'Utilizado', variant: 'success' as const };
    if (isExpired(invite)) return { label: 'Expirado', variant: 'destructive' as const };
    return { label: 'Disponível', variant: 'default' as const };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Convites</h1>
        <Button onClick={handleGenerate} disabled={generating}>
          <LinkIcon className="w-4 h-4 mr-2" />
          {generating ? 'Gerando...' : 'Gerar Novo Convite'}
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Gere um link de convite e envie para a pessoa. Ao clicar no link, ela será direcionada diretamente para a tela de cadastro.
        Cada link é válido por 72 horas e pode ser usado uma única vez.
      </p>

      {/* Configuração da URL base */}
      <Card className="border-border">
        <CardContent className="py-4">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1">URL Base do Link (para acesso externo)</p>
              <Input
                value={customBaseUrl}
                onChange={(e) => {
                  setCustomBaseUrl(e.target.value);
                  localStorage.setItem('invite_base_url', e.target.value);
                }}
                placeholder="https://seu-dominio.com"
                className="font-mono text-xs"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setCustomBaseUrl(window.location.origin);
                localStorage.setItem('invite_base_url', window.location.origin);
              }}
            >
              Resetar
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Se o cliente vai acessar de fora (celular), use a URL pública/túnel aqui.
          </p>
        </CardContent>
      </Card>

      {/* Link recém-gerado em destaque */}
      {newInviteLink && (
        <Card className="border-primary bg-primary/5">
          <CardContent className="py-5 space-y-3">
            <p className="text-sm font-semibold text-primary">Link gerado com sucesso! Envie para o cliente:</p>
            <div className="flex gap-2">
              <Input
                readOnly
                value={newInviteLink}
                className="font-mono text-xs bg-background"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <Button
                size="sm"
                onClick={() => { copyLink(newInviteLink); setNewInviteLink(null); }}
                title="Copiar link"
              >
                <Copy className="w-4 h-4 mr-1" />
                Copiar
              </Button>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => shareLink(newInviteLink)}>
                <Share2 className="w-4 h-4 mr-1" />
                Compartilhar
              </Button>
              <Button size="sm" variant="outline" onClick={() => openLink(newInviteLink)}>
                <ExternalLink className="w-4 h-4 mr-1" />
                Testar Link
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Copie este link e envie via WhatsApp, email ou qualquer mensageiro. O cliente clica e já cai direto no formulário de cadastro.
            </p>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="text-center py-12">Carregando...</div>
      ) : invites.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhum convite gerado ainda. Clique em "Gerar Novo Convite" acima.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {invites.map((invite) => {
            const status = getStatus(invite);
            const link = getInviteLink(invite);
            const isAvailable = !invite.used_by && !isExpired(invite);
            return (
              <Card key={invite.id}>
                <CardContent className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-xs font-mono text-muted-foreground break-all">
                        {link}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Expira: {new Date(invite.expires_at).toLocaleString('pt-BR')}
                        {invite.used_at && ` · Usado em: ${new Date(invite.used_at).toLocaleString('pt-BR')}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={status.variant}>{status.label}</Badge>
                      {isAvailable && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => copyLink(link, invite.id)} title="Copiar link">
                            {copiedId === invite.id ? (
                              <Check className="w-4 h-4 text-green-500" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => shareLink(link)} title="Compartilhar">
                            <Share2 className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openLink(link)} title="Abrir link">
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </>
                      )}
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
