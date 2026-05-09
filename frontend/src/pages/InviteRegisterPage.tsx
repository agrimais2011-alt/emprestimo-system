import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuthStore } from '@/stores/auth';

export function InviteRegisterPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const loginStore = useAuthStore((s) => s.login);

  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setTokenError('Token não fornecido no link');
      setValidating(false);
      return;
    }

    fetch(`/api/invites/validate/${token}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error?.message || 'Link inválido');
        }
        setTokenValid(true);
      })
      .catch((err: any) => setTokenError(err.message || 'Link inválido ou expirado'))
      .finally(() => setValidating(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      token,
      name: formData.get('name') as string,
      cpf: (formData.get('cpf') as string).replace(/\D/g, ''),
      phone: (formData.get('phone') as string).replace(/\D/g, ''),
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    };

    try {
      const res = await fetch(`/api/auth/register-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || 'Erro ao criar conta');
      }

      const response = await res.json();
      loginStore(response.user, response.token);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Erro ao criar conta');
    } finally {
      setLoading(false);
    }
  };

  if (validating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-pulse text-lg text-muted-foreground">Verificando link de convite...</div>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardContent className="py-8 text-center">
            <p className="text-destructive font-semibold text-lg mb-2">Link inválido</p>
            <p className="text-muted-foreground mb-4">{tokenError}</p>
            <Button variant="outline" onClick={() => navigate('/login')}>
              Ir para Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center text-2xl">Criar sua Conta</CardTitle>
          <p className="text-sm text-muted-foreground text-center mt-2">
            Preencha seus dados para se cadastrar no sistema de empréstimos.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Completo *</Label>
              <Input id="name" name="name" type="text" required placeholder="Seu nome completo" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cpf">CPF *</Label>
              <Input id="cpf" name="cpf" type="text" required placeholder="000.000.000-00" maxLength={14} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Telefone *</Label>
              <Input id="phone" name="phone" type="tel" required placeholder="(11) 99999-9999" maxLength={15} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" name="email" type="email" required placeholder="seu@email.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha *</Label>
              <Input id="password" name="password" type="password" required minLength={6} placeholder="Mínimo 6 caracteres" />
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Criando conta...' : 'Criar Conta'}
            </Button>

            <p className="text-xs text-center text-muted-foreground mt-4">
              Ao criar sua conta, você poderá solicitar empréstimos e acompanhar suas parcelas.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
