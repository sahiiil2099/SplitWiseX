import { useNavigate } from 'react-router-dom';
import { LogOut, Mail, Calendar } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/date';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-medium text-ink">Profile</h1>
        <p className="text-sm text-ink-soft">Your account details.</p>
      </div>

      <Card className="max-w-md">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} size={56} />
          <div>
            <p className="text-lg font-medium text-ink">{user.name}</p>
            <p className="text-sm text-ink-soft">{user.email}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5">
          <div className="flex items-center gap-2.5 text-sm text-ink-soft">
            <Mail size={15} /> {user.email}
          </div>
          <div className="flex items-center gap-2.5 text-sm text-ink-soft">
            <Calendar size={15} /> Joined {formatDate(user.createdAt)}
          </div>
        </div>

        <Button variant="outline" className="mt-6 w-full" onClick={handleLogout}>
          <LogOut size={16} /> Log out
        </Button>
      </Card>
    </div>
  );
}
