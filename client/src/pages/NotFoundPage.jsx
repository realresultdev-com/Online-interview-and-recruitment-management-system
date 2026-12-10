import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center space-y-4">
        <span className="text-6xl font-extrabold text-blue-600">404</span>
        <h1 className="text-2xl font-bold">Page Not Found</h1>
        <p className="text-sm text-slate-500 max-w-md">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/" className="btn-primary">
          Return Home
        </Link>
      </div>
    </div>
  );
}
