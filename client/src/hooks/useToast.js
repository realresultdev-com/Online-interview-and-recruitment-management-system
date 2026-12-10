import toast from 'react-hot-toast';
import { getApiErrorMessage } from '../utils/formatters';

export function useToast() {
  return {
    success: (msg) => toast.success(msg),
    error: (err, fallback) => toast.error(typeof err === 'string' ? err : getApiErrorMessage(err, fallback)),
    info: (msg) => toast(msg),
  };
}
