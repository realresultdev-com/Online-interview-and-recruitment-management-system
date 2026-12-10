import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Check, Download, X } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { offerService } from '../services/offerService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function OfferPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [offers, setOffers] = useState([]);
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [responding, setResponding] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (id) {
        const data = await offerService.getById(id);
        setOffer(data);
      } else {
        const list = await offerService.list();
        setOffers(list || []);
      }
    } catch (err) {
      toast.error(err, 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleDownloadPdf = async (offerItem) => {
    try {
      const res = await offerService.downloadPdf(offerItem.id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Offer-${offerItem.role_title.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toast.error(err, 'Unable to download PDF');
    }
  };

  const handleRespond = async (status) => {
    setResponding(true);
    try {
      await offerService.respond(offer.id, { status, note });
      toast.success(`Offer ${status}!`);
      await loadData();
    } catch (err) {
      toast.error(err, 'Failed to submit response');
    } finally {
      setResponding(false);
    }
  };

  return (
    <DashboardLayout>
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : id && offer ? (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Award className="h-6 w-6 text-emerald-600" /> Official Job Offer
            </h1>
            <Badge
              variant={
                offer.status === 'accepted'
                  ? 'green'
                  : offer.status === 'declined'
                  ? 'red'
                  : 'blue'
              }
            >
              {offer.status.toUpperCase()}
            </Badge>
          </div>

          <div className="card p-6 space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <h2 className="text-xl font-semibold">{offer.role_title}</h2>
              <p className="text-sm text-slate-500">
                {offer.application?.job?.company?.name} • Candidate: {offer.application?.candidate?.first_name}{' '}
                {offer.application?.candidate?.last_name}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Annual Compensation</p>
                <p className="font-bold text-lg">
                  {formatCurrency(offer.salary_amount, offer.salary_currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Joining Date</p>
                <p className="font-semibold">{formatDate(offer.joining_date)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Valid Until</p>
                <p className="font-semibold">{formatDate(offer.expiry_date)}</p>
              </div>
            </div>

            {offer.benefits && (
              <div className="text-sm">
                <h3 className="font-semibold mb-1">Benefits</h3>
                <p className="text-slate-600 dark:text-slate-300">{offer.benefits}</p>
              </div>
            )}

            {offer.terms && (
              <div className="text-sm">
                <h3 className="font-semibold mb-1">Terms & Conditions</h3>
                <p className="text-slate-600 dark:text-slate-300">{offer.terms}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" onClick={() => handleDownloadPdf(offer)}>
                <Download className="h-4 w-4" /> Download Official PDF
              </Button>

              {user.role === 'candidate' && offer.status === 'sent' && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional note..."
                    className="input-field w-48 py-1.5 text-xs"
                  />
                  <Button
                    variant="danger"
                    disabled={responding}
                    onClick={() => handleRespond('declined')}
                  >
                    <X className="h-4 w-4" /> Decline
                  </Button>
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700"
                    loading={responding}
                    onClick={() => handleRespond('accepted')}
                  >
                    <Check className="h-4 w-4" /> Accept Offer
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold">Offers</h1>
          {offers.length === 0 ? (
            <div className="card p-8 text-center text-sm text-slate-500">No offers found yet.</div>
          ) : (
            <div className="space-y-3">
              {offers.map((o) => (
                <div key={o.id} className="card p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link to={`/offers/${o.id}`} className="font-semibold text-base hover:text-blue-600">
                      {o.role_title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {o.application?.job?.company?.name} • Candidate: {o.application?.candidate?.first_name}{' '}
                      {o.application?.candidate?.last_name} •{' '}
                      {formatCurrency(o.salary_amount, o.salary_currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        o.status === 'accepted' ? 'green' : o.status === 'declined' ? 'red' : 'blue'
                      }
                    >
                      {o.status}
                    </Badge>
                    <Link to={`/offers/${o.id}`} className="btn-secondary py-1.5 px-3 text-xs">
                      View Offer
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
