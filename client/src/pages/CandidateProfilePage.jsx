import { useEffect, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { candidateService } from '../services/candidateService';
import { useToast } from '../hooks/useToast';

export default function CandidateProfilePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [profile, setProfile] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [skillsInput, setSkillsInput] = useState('');

  const [eduForm, setEduForm] = useState({ institution: '', degree: '', field_of_study: '', start_year: '', end_year: '', grade: '' });
  const [expForm, setExpForm] = useState({ company_name: '', title: '', location: '', start_date: '', end_date: '', is_current: false, description: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await candidateService.getProfile();
      setProfile(data.profile);
      setResumes(data.resumes || []);
      const skillNames = (data.profile?.candidateSkills || [])
        .map((cs) => cs.skill?.name)
        .filter(Boolean)
        .join(', ');
      setSkillsInput(skillNames);
    } catch (err) {
      toast.error(err, 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await candidateService.updateProfile({
        headline: profile.headline,
        summary: profile.summary,
        location: profile.location,
        linkedin_url: profile.linkedin_url,
        github_url: profile.github_url,
        portfolio_url: profile.portfolio_url,
        total_experience_years: profile.total_experience_years,
        expected_salary: profile.expected_salary,
        notice_period_days: profile.notice_period_days,
        skills,
      });
      toast.success('Candidate profile updated!');
      await loadData();
    } catch (err) {
      toast.error(err, 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    try {
      const res = await candidateService.uploadResume(formData);
      toast.success(res.message || 'Resume uploaded and parsed!');
      await loadData();
    } catch (err) {
      toast.error(err, 'Resume upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleAddEdu = async (e) => {
    e.preventDefault();
    try {
      await candidateService.addEducation(eduForm);
      setEduForm({ institution: '', degree: '', field_of_study: '', start_year: '', end_year: '', grade: '' });
      toast.success('Education added');
      await loadData();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleAddExp = async (e) => {
    e.preventDefault();
    try {
      await candidateService.addExperience(expForm);
      setExpForm({ company_name: '', title: '', location: '', start_date: '', end_date: '', is_current: false, description: '' });
      toast.success('Experience added');
      await loadData();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleDownloadResume = async (resume) => {
    try {
      const response = await candidateService.downloadResume(resume.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', resume.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Candidate Profile & Resume</h1>

        {loading || !profile ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <div className="space-y-6">
            {/* Resume Upload Card */}
            <div className="card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">Resumes (PDF / DOCX, max 5 MB)</h2>
                  <p className="text-xs text-slate-500">
                    Uploading automatically extracts text and detects technical skills for job matching.
                  </p>
                </div>
                <label className="btn-primary cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? 'Parsing...' : 'Upload Resume'}</span>
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    className="sr-only"
                    onChange={handleResumeUpload}
                    disabled={uploading}
                  />
                </label>
              </div>

              {resumes.length > 0 && (
                <div className="space-y-2.5">
                  {resumes.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{r.file_name}</span>
                          {r.is_primary && <Badge variant="green">Primary</Badge>}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {(r.parsed_skills || []).map((s) => (
                            <Badge key={s} variant="blue">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(r)}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* General Profile */}
            <form onSubmit={handleSaveProfile} className="card p-6 space-y-4">
              <h2 className="text-lg font-semibold">Professional Summary & Skills</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Headline"
                  value={profile.headline || ''}
                  onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  placeholder="e.g. Full-Stack JavaScript Developer"
                />
                <Input
                  label="Location"
                  value={profile.location || ''}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                />
                <Input
                  label="Total Experience (Years)"
                  type="number"
                  step="0.5"
                  min="0"
                  value={profile.total_experience_years ?? 0}
                  onChange={(e) => setProfile({ ...profile, total_experience_years: e.target.value })}
                />
                <Input
                  label="Expected Annual Salary (USD)"
                  type="number"
                  value={profile.expected_salary || ''}
                  onChange={(e) => setProfile({ ...profile, expected_salary: e.target.value })}
                />
                <Input
                  label="LinkedIn URL"
                  value={profile.linkedin_url || ''}
                  onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
                />
                <Input
                  label="GitHub URL"
                  value={profile.github_url || ''}
                  onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Skills (comma-separated)</label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="JavaScript, React, Node.js, MySQL, Docker"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Summary</label>
                <textarea
                  rows={3}
                  value={profile.summary || ''}
                  onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={saving}>
                  Save Profile
                </Button>
              </div>
            </form>

            {/* Education & Experience */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card p-6 space-y-4">
                <h2 className="text-lg font-semibold">Education</h2>
                <div className="space-y-2">
                  {(profile.educations || []).map((ed) => (
                    <div key={ed.id} className="flex items-start justify-between rounded-lg border border-slate-100 dark:border-slate-800 p-3">
                      <div>
                        <p className="font-medium text-sm">{ed.degree} — {ed.field_of_study}</p>
                        <p className="text-xs text-slate-500">{ed.institution} ({ed.start_year} - {ed.end_year || 'Present'})</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await candidateService.deleteEducation(ed.id);
                          loadData();
                        }}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Remove education"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddEdu} className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Institution" required value={eduForm.institution} onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })} />
                    <Input placeholder="Degree (e.g. B.S.)" required value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} />
                    <Input placeholder="Field of study" value={eduForm.field_of_study} onChange={(e) => setEduForm({ ...eduForm, field_of_study: e.target.value })} />
                    <Input placeholder="End Year" type="number" value={eduForm.end_year} onChange={(e) => setEduForm({ ...eduForm, end_year: e.target.value })} />
                  </div>
                  <Button type="submit" variant="secondary" className="w-full">
                    <Plus className="h-4 w-4" /> Add Education
                  </Button>
                </form>
              </div>

              <div className="card p-6 space-y-4">
                <h2 className="text-lg font-semibold">Work Experience</h2>
                <div className="space-y-2">
                  {(profile.experiences || []).map((ex) => (
                    <div key={ex.id} className="flex items-start justify-between rounded-lg border border-slate-100 dark:border-slate-800 p-3">
                      <div>
                        <p className="font-medium text-sm">{ex.title} at {ex.company_name}</p>
                        <p className="text-xs text-slate-500">{ex.start_date} — {ex.is_current ? 'Present' : ex.end_date}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await candidateService.deleteExperience(ex.id);
                          loadData();
                        }}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Remove experience"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddExp} className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Company" required value={expForm.company_name} onChange={(e) => setExpForm({ ...expForm, company_name: e.target.value })} />
                    <Input placeholder="Job Title" required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} />
                    <Input type="date" required value={expForm.start_date} onChange={(e) => setExpForm({ ...expForm, start_date: e.target.value })} />
                    <Input type="date" value={expForm.end_date} onChange={(e) => setExpForm({ ...expForm, end_date: e.target.value })} />
                  </div>
                  <Button type="submit" variant="secondary" className="w-full">
                    <Plus className="h-4 w-4" /> Add Experience
                  </Button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
