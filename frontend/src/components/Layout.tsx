import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  DollarSign, 
  FileText, 
  Receipt,
  LogOut,
  ClipboardList,
  Link as LinkIcon,
  PlusCircle,
  ScrollText,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/lib/utils';

export function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminNavItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/clientes', icon: Users, label: 'Clientes' },
    { to: '/emprestimos', icon: DollarSign, label: 'Empréstimos' },
    { to: '/parcelas', icon: Receipt, label: 'Parcelas' },
    { to: '/notas-promissorias', icon: ScrollText, label: 'Notas Promissórias' },
    { to: '/relatorios', icon: FileText, label: 'Relatórios' },
    { to: '/admin/solicitacoes', icon: ClipboardList, label: 'Solicitações' },
    { to: '/admin/convites', icon: LinkIcon, label: 'Gerar Convite' },
  ];

  const clientNavItems = [
    { to: '/', icon: LayoutDashboard, label: 'Início' },
    { to: '/emprestimos', icon: DollarSign, label: 'Meus Empréstimos' },
    { to: '/parcelas', icon: Receipt, label: 'Minhas Parcelas' },
    { to: '/notas-promissorias', icon: ScrollText, label: 'Notas Promissórias' },
    { to: '/solicitacao', icon: PlusCircle, label: 'Solicitar Empréstimo' },
  ];

  const navItems = isAdmin ? adminNavItems : clientNavItems;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed left-0 top-0 h-full w-64 border-r border-border bg-secondary p-4">
        <div className="mb-8">
          <h1 className="text-xl font-bold text-foreground">Empréstimos</h1>
          <p className="text-xs text-muted-foreground mt-1">
            {user?.name} · <span className="uppercase tracking-wide">{user?.role}</span>
          </p>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="absolute bottom-4 left-4 right-4 flex items-center gap-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Sair</span>
        </button>
      </aside>

      <main className="ml-64 p-8">
        <Outlet />
      </main>
    </div>
  );
}
