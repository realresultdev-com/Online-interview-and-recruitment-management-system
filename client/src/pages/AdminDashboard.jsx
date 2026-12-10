import { useEffect, useState } from 'react';
import { Building2, Plus, Shield, Users } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import Modal from '../components/common/Modal';
import { adminService } from '../services/adminService';
import { useToast } from '../hooks/useToast';
import { formatDateTime } from '../utils/formatters';

export default function AdminDashboard() {
  const toast = useToast();
  const [tab, setTab] = useState('users');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    roleName: 'interviewer',
    company_id: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uRes, cRes, aRes] = await Promise.all([
        adminService.listUsers({ limit: 50 }),
        adminService.listCompanies({ limit: 50 }),
        adminService.listAuditLogs({ limit: 40 }),
      ]);
      setUsers(uRes.items || []);
      setCompanies(cRes.items || []);
      setAuditLogs(aRes.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleUserActive = async (u) => {
    try {
      await adminService.updateUser(u.id, { is_active: !u.is_active });
      toast.success(`User ${u.is_active ? 'disabled' : 'enabled'}`);
      loadAll();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleToggleCompany = async (c) => {
    try {
      await adminService.updateCompany(c.id, { is_active: !c.is_active });
      toast.success(`Company ${c.is_active ? 'disabled' : 'enabled'}`);
      loadAll();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await adminService.createUser({
        ...userForm,
        company_id: userForm.company_id ? Number(userForm.company_id) : null,
      });
      toast.success('User created');
      setCreateOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Shield className="h-6 w-6 text-blue-600" /> Admin Console
            </h1>
            <p className="text-sm text-slate-500">Manage users, companies, access status, and audit logs.</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Create Staff / User
          </Button>
        </div>

        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          {[
            { id: 'users', label: `Users (${users.length})`, icon: Users },
            { id: 'companies', label: `Companies (${companies.length})`, icon: Building2 },
            { id: 'logs', label: `Audit Logs (${auditLogs.length})`, icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`btn-secondary py-1.5 px-3 text-xs ${
                  tab === t.id ? 'border-blue-600 text-blue-600' : ''
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : tab === 'users' ? (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Company</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3">
                      <p className="font-medium">
                        {u.first_name} {u.last_name}
                      </p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="p-3">
                      <Badge variant="blue">{u.role?.name}</Badge>
                    </td>
                    <td className="p-3 text-xs text-slate-500">{u.company?.name || '—'}</td>
                    <td className="p-3">
                      <Badge variant={u.is_active ? 'green' : 'red'}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleUserActive(u)}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tab === 'companies' ? (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">Company</th>
                  <th className="p-3">Industry</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {companies.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3 font-medium">{c.name}</td>
                    <td className="p-3 text-xs text-slate-500">{c.industry || '—'}</td>
                    <td className="p-3 text-xs text-slate-500">{c.location || '—'}</td>
                    <td className="p-3">
                      <Badge variant={c.is_active ? 'green' : 'red'}>
                        {c.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleCompany(c)}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        {c.is_active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Actor</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Entity</th>
                  <th className="p-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3 text-slate-500">{formatDateTime(log.created_at)}</td>
                    <td className="p-3">{log.user ? `${log.user.first_name} ${log.user.last_name}` : 'System'}</td>
                    <td className="p-3 font-mono font-semibold">{log.action}</td>
                    <td className="p-3">
                      {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                    </td>
                    <td className="p-3 text-slate-500">{log.ip_address || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Platform User">
        <form onSubmit={handleCreateUser} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="First Name"
              required
              value={userForm.first_name}
              onChange={(e) => setUserForm({ ...userForm, first_name: e.target.value })}
            />
            <Input
              label="Last Name"
              required
              value={userForm.last_name}
              onChange={(e) => setUserForm({ ...userForm, last_name: e.target.value })}
            />
          </div>
          <Input
            label="Email"
            type="email"
            required
            value={userForm.email}
            onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
          />
          <Input
            label="Temporary Password"
            type="password"
            required
            minLength={8}
            value={userForm.password}
            onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1">Role</label>
              <select
                value={userForm.roleName}
                onChange={(e) => setUserForm({ ...userForm, roleName: e.target.value })}
                className="input-field"
              >
                <option value="interviewer">Interviewer</option>
                <option value="recruiter">Recruiter</option>
                <option value="candidate">Candidate</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Company (optional)</label>
              <select
                value={userForm.company_id}
                onChange={(e) => setUserForm({ ...userForm, company_id: e.target.value })}
                className="input-field"
              >
                <option value="">None</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create User</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
