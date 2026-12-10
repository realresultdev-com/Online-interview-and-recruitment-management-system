import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { authService } from '../services/authService';
import { useToast } from '../hooks/useToast';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentInfo, setSentInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      setSentInfo(res);
      toast.success('If the email exists, reset instructions were sent.');
    } catch (err) {
      toast.error(err, 'Failed to process request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="card w-full max-w-md p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-bold">Forgot Password</h1>
            <p className="mt-1 text-sm text-slate-500">Enter your email to receive a password reset link.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" loading={loading} className="w-full">
              Send Reset Link
            </Button>
          </form>
          {sentInfo?.data?.resetToken && (
            <div className="rounded-lg bg-blue-50 dark:bg-blue-950/40 p-3 text-xs">
              Dev reset link:{' '}
              <Link to={`/reset-password?token=${sentInfo.data.resetToken}`} className="text-blue-600 underline">
                Click to reset password
              </Link>
            </div>
          )}
          <div className="text-center text-sm">
            <Link to="/login" className="text-blue-600 hover:underline">
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
