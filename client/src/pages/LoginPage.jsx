import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Navbar from '../components/layout/Navbar';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const DEMO_ACCOUNTS = [
  { label: 'Candidate', email: 'candidate1@oirms.dev', password: 'Password@123' },
  { label: 'Recruiter', email: 'recruiter1@oirms.dev', password: 'Password@123' },
  { label: 'Interviewer', email: 'interviewer1@oirms.dev', password: 'Password@123' },
  { label: 'Admin', email: 'admin@oirms.dev', password: 'Password@123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.first_name}!`);
      const redirectMap = {
        admin: '/admin/dashboard',
        recruiter: '/recruiter/dashboard',
        interviewer: '/interviewer/dashboard',
        candidate: '/candidate/dashboard',
      };
      const from = location.state?.from?.pathname;
      navigate(from || redirectMap[user.role] || '/jobs', { replace: true });
    } catch (err) {
      toast.error(err, 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="card w-full max-w-md p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Sign in to OIRMS</h1>
            <p className="mt-1 text-sm text-slate-500">Access your hiring, interview, or candidate portal</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="you@company.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />

            <div className="flex items-center justify-end text-xs">
              <Link to="/forgot-password" className="text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" loading={submitting} className="w-full">
              Sign In
            </Button>
          </form>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-medium text-slate-500 mb-2">Seeded Demo Logins (Password@123):</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => {
                    setValue('email', acc.email);
                    setValue('password', acc.password);
                  }}
                  className="btn-secondary py-1.5 text-xs"
                >
                  Fill {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-blue-600 hover:underline">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
