import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import { authService } from '../services/authService';
import { getApiErrorMessage } from '../utils/formatters';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }
    authService
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email has been verified! You can now access all features.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Verification failed or token expired.'));
      });
  }, [token]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="card max-w-md w-full p-8 text-center space-y-4">
          <h1 className="text-xl font-bold">
            {status === 'verifying' && 'Verifying Email...'}
            {status === 'success' && 'Email Verified'}
            {status === 'error' && 'Verification Error'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
          <Link to="/login" className="btn-primary inline-flex">
            Go to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
