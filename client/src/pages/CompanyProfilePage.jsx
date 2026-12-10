import { useEffect, useState } from 'react';
import { Building2, Upload } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { jobService } from '../services/jobService';
import { useToast } from '../hooks/useToast';

export default function CompanyProfilePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [company, setCompany] = useState({
    name: '',
    website: '',
    industry: '',
    size: '',
    location: '',
    description: '',
    logo_url: '',
  });

  useEffect(() => {
    jobService
      .getMyCompany()
      .then((data) => setCompany(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await jobService.saveMyCompany(company);
      setCompany(updated);
      toast.success('Company profile saved!');
    } catch (err) {
      toast.error(err, 'Failed to save company');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const updated = await jobService.uploadCompanyLogo(fd);
      setCompany(updated);
      toast.success('Company logo updated!');
    } catch (err) {
      toast.error(err, 'Logo upload failed');
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-bold">Company Profile</h1>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <form onSubmit={handleSave} className="card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-4">
                {company.logo_url ? (
                  <img
                    src={company.logo_url}
                    alt={company.name}
                    className="h-14 w-14 rounded-lg object-cover border border-slate-200"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <Building2 className="h-7 w-7 text-slate-400" />
                  </div>
                )}
                <div>
                  <p className="font-semibold">{company.name || 'Your Company'}</p>
                  <p className="text-xs text-slate-500">PNG, JPEG, or WEBP (max 2 MB)</p>
                </div>
              </div>
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" /> Upload Logo
                <input type="file" accept="image/*" className="sr-only" onChange={handleLogoUpload} />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Company Name"
                required
                value={company.name || ''}
                onChange={(e) => setCompany({ ...company, name: e.target.value })}
              />
              <Input
                label="Website"
                value={company.website || ''}
                onChange={(e) => setCompany({ ...company, website: e.target.value })}
                placeholder="https://company.com"
              />
              <Input
                label="Industry"
                value={company.industry || ''}
                onChange={(e) => setCompany({ ...company, industry: e.target.value })}
              />
              <Input
                label="Company Size"
                value={company.size || ''}
                onChange={(e) => setCompany({ ...company, size: e.target.value })}
                placeholder="e.g. 51-200"
              />
              <Input
                label="Headquarters Location"
                value={company.location || ''}
                onChange={(e) => setCompany({ ...company, location: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                rows={4}
                value={company.description || ''}
                onChange={(e) => setCompany({ ...company, description: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                Save Company Profile
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
