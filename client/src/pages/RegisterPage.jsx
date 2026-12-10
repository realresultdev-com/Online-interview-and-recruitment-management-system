import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Navbar from '../components/layout/Navbar';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const registerSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Valid email required'),
  phone: z.string().optional(),
  password: z.string().min(8, 'Minimum 8 characters'),
  roleName: z.enum(['candidate', 'recruiter']),
  companyName: z.string().optional(),
});

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { roleName: 'candidate' },
  });

  const selectedRole = watch('roleName');

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const data = await registerUser(values);
      toast.success('Account created! Please check your email to verify.');
      navigate(data.user.role === 'recruiter' ? '/recruiter/dashboard' : '/candidate/dashboard');
    } catch (err) {
      toast.error(err, 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="card w-full max-w-lg p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Create your OIRMS account</h1>
            <p className="mt-1 text-sm text-slate-500">Join as a job candidate or hiring recruiter</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`cursor-pointer rounded-lg border p-3 text-center text-sm font-medium transition ${
                  selectedRole === 'candidate'
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <input type="radio" value="candidate" className="sr-only" {...register('roleName')} />
                Candidate
              </label>
              <label
                className={`cursor-pointer rounded-lg border p-3 text-center text-sm font-medium transition ${
                  selectedRole === 'recruiter'
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <input type="radio" value="recruiter" className="sr-only" {...register('roleName')} />
                Recruiter / HR
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="First Name" error={errors.first_name?.message} {...register('first_name')} />
              <Input label="Last Name" error={errors.last_name?.message} {...register('last_name')} />
            </div>

            <Input label="Email Address" type="email" error={errors.email?.message} {...register('email')} />
            <Input label="Phone (optional)" error={errors.phone?.message} {...register('phone')} />

            {selectedRole === 'recruiter' && (
              <Input
                label="Company Name"
                placeholder="e.g. Acme Cloud Corp"
                error={errors.companyName?.message}
                {...register('companyName')}
              />
            )}

            <Input
              label="Password (min. 8 characters)"
              type="password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" loading={submitting} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-blue-600 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
