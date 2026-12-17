// ============================================================
//  CUSTOMER SELF-SERVICE PORTAL
//  Customers can view/cancel/reschedule their bookings
// ============================================================

import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useToast } from './components-missing-features.jsx';
import usePageMeta from './utils/usePageMeta';

export default function CustomerPortal() {
  const { token } = useParams();

  // Token-based private page — noindex
  usePageMeta({ noindex: true });

  const [newDate, setNewDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (token) loadBooking();
  }, [token]);

  async function loadBooking() {
    try {
      const res = await fetch(`/api/public/booking/${token}`);
      const data = await res.json();
      if (res.ok) {
        setBooking(data.booking);
      } else {
        toast.error(data.error || 'Booking not found');
      }
    } catch (e) {
      toast.error('Failed to load booking');
    } finally {
      setLoading(false);
    }
  }

  async function cancelBooking() {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/public/booking/${token}/cancel`, { method: 'POST' });
      if (res.ok) {
        toast.success('Booking cancelled');
        setBooking(prev => ({ ...prev, status: 'cancelled' }));
      } else {
        toast.error('Failed to cancel');
      }
    } catch (e) {
      toast.error('Network error');
    } finally {
      setActionLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    setSlots([]);
    if (!newDate || !booking) return;
    setSlotsLoading(true);
    const params = new URLSearchParams({ date: newDate, serviceId: booking.service_id });
    fetch('/api/public/' + booking.page_id + '/slots?' + params)
      .then(async res => { const data = await res.json(); if (!res.ok) throw new Error(data.error); return data; })
      .then(data => { if (active) setSlots(data.slots || []); })
      .catch(error => { if (active) toast.error(error.message || 'Failed to load available times'); })
      .finally(() => { if (active) setSlotsLoading(false); });
    return () => { active = false; };
  }, [newDate, booking?.page_id, booking?.service_id]);

  async function rescheduleBooking(newDate, newSlot) {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/public/booking/${token}/reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: newDate, time_slot: newSlot }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Booking rescheduled!');
        setBooking(data.booking);
      } else {
        toast.error(data.error || 'Failed to reschedule');
      }
    } catch (e) {
      toast.error('Network error');
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="text-4xl mb-4">🔍</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking Not Found</h1>
          <p className="text-gray-600">This link may have expired or been cancelled.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className={`p-6 ${booking.status === 'cancelled' ? 'bg-gray-500' : 'bg-blue-600'} text-white`}>
            <h1 className="text-2xl font-bold">Your Booking</h1>
            <p className="text-blue-100 mt-1">Booking #{booking.id?.slice(0, 8)}</p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 uppercase">Service</p>
                <p className="font-semibold mt-1">{booking.service_name}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 uppercase">Status</p>
                <span className={`inline-block mt-1 px-2 py-1 text-xs rounded capitalize ${
                  booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                  booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>
                  {booking.status}
                </span>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 uppercase">Date</p>
                <p className="font-semibold mt-1">{booking.date}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 uppercase">Time</p>
                <p className="font-semibold mt-1">{booking.time_slot}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 uppercase">Your Name</p>
                <p className="font-semibold mt-1">{booking.visitor_name}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 uppercase">Email</p>
                <p className="font-semibold mt-1">{booking.visitor_email}</p>
              </div>
            </div>

            {booking.status === 'confirmed' && (
              <div className="flex gap-3">
                <button
                  onClick={cancelBooking}
                  disabled={actionLoading}
                  className="flex-1 px-4 py-3 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
                >
                  Cancel Booking
                </button>
              </div>
            )}

            {booking.status === 'confirmed' && (
              <div className="mt-6 border-t pt-4">
                <h2 className="font-semibold mb-3">Reschedule your booking</h2>
                <label htmlFor="reschedule-date" className="block text-sm mb-2">Choose a new date</label>
                <input id="reschedule-date" type="date" value={newDate} disabled={actionLoading} min={new Date().toLocaleDateString('en-CA')} onChange={e => setNewDate(e.target.value)} className="border rounded p-2" />
                {slotsLoading && <p className="mt-3">Loading available times…</p>}
                {!slotsLoading && newDate && slots.length === 0 && <p className="mt-3">No times available on this date.</p>}
                <div className="flex flex-wrap gap-2 mt-3">
                  {slots.map(slot => <button key={slot} disabled={actionLoading} onClick={() => rescheduleBooking(newDate, slot)} className="border rounded px-3 py-2 hover:bg-blue-50 disabled:opacity-50">{slot}</button>)}
                </div>
              </div>
            )}

            {booking.status === 'cancelled' && (
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-600">This booking has been cancelled.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
