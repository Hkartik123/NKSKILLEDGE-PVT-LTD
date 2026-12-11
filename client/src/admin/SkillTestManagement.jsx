import React, { useEffect, useState } from 'react';
import { CalendarPlus, Download, Search, ShieldOff } from 'lucide-react';

export default function SkillTestManagement({ token }) {
  const [stats, setStats] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    title: '', examinationDate: '', registrationOpenDate: '', registrationCloseDate: '',
    capacity: 100, registrationFee: 99, eligibility: '',
    timeSlots: [{ id: 'morning', time: '09:00 AM - 12:00 PM', capacity: 50, registeredCount: 0 }]
  });

  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const load = async () => {
    const [statsRes, sessionRes, registrationRes] = await Promise.all([
      fetch('/api/skill-test/admin/stats', { headers }),
      fetch('/api/skill-test/admin/sessions', { headers }),
      fetch('/api/skill-test/admin/registrations', { headers })
    ]);
    const [statsData, sessionData, registrationData] = await Promise.all([statsRes.json(), sessionRes.json(), registrationRes.json()]);
    if (statsData.success) setStats(statsData.stats);
    if (sessionData.success) setSessions(sessionData.sessions);
    if (registrationData.success) {
      setRegistrations(registrationData.registrations);
      setPayments(registrationData.payments);
      setTickets(registrationData.tickets);
    }
  };

  useEffect(() => { load(); }, []);

  const createSession = async (event) => {
    event.preventDefault();
    setMessage('');
    const response = await fetch('/api/skill-test/admin/sessions', {
      method: 'POST', headers, body: JSON.stringify(form)
    }).then(r => r.json());
    if (!response.success) return setMessage(response.message);
    setMessage('Examination session created.');
    setForm({ title: '', examinationDate: '', registrationOpenDate: '', registrationCloseDate: '', capacity: 100, registrationFee: 99, eligibility: '', timeSlots: [{ id: 'morning', time: '09:00 AM - 12:00 PM', capacity: 50, registeredCount: 0 }] });
    load();
  };

  const revoke = async (ticketId) => {
    const response = await fetch(`/api/skill-test/admin/hall-tickets/${ticketId}/revoke`, { method: 'POST', headers }).then(r => r.json());
    setMessage(response.success ? 'Hall Ticket revoked.' : response.message);
    load();
  };

  const regenerate = async (registrationId) => {
    const response = await fetch(`/api/skill-test/admin/registrations/${registrationId}/regenerate-ticket`, { method: 'POST', headers }).then(r => r.json());
    setMessage(response.success ? 'Hall Ticket regenerated.' : response.message);
    load();
  };

  const reconcileManualPayment = async (registration) => {
    const razorpayPaymentId = window.prompt('Enter the Razorpay Payment ID after independently confirming a captured ₹99 payment in the Razorpay dashboard.');
    if (!razorpayPaymentId) return;
    if (!window.confirm(`Confirm that payment ${razorpayPaymentId} is captured for ₹99 and belongs to application ${registration.applicationNumber}?`)) return;
    const response = await fetch(`/api/skill-test/admin/registrations/${registration._id}/reconcile-manual-payment`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ razorpayPaymentId, confirmedByAdmin: true })
    }).then(r => r.json());
    setMessage(response.success ? `Manual payment verified. Hall Ticket: ${response.hallTicketNumber}` : response.message);
    load();
  };

  const exportCsv = () => {
    const columns = ['publicRegistrationId','applicationNumber','studentFullName','studentMobile','emailAddress','educationLevel','branchStream','district','schoolCollegeName','paymentStatus','preferredExaminationDate','preferredTimeSlot','hallTicketNumber'];
    const rows = registrations.map(registration => columns.map(column => `"${String(registration[column] || '').replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([[columns.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'skill-test-registrations.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const filtered = registrations.filter(registration => {
    const text = `${registration.studentFullName} ${registration.publicRegistrationId} ${registration.applicationNumber} ${registration.studentMobile} ${registration.branchStream} ${registration.district}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });

  return (
    <section>
      <div className="admin-section-header">
        <div><p className="admin-kicker">STUDENT ASSESSMENT PORTAL</p><h2>SKILL TEST MANAGEMENT</h2></div>
        <button className="btn btn-secondary" onClick={exportCsv}><Download size={16} /> Export CSV</button>
      </div>
      {message && <div className="admin-inline-alert">{message}</div>}
      {stats && (
        <div className="admin-stats-grid">
          {[
            ['Total Registrations', stats.totalRegistrations],
            ['Successful Payments', stats.successfulPayments],
            ['Pending Payments', stats.pendingPayments],
            ['Failed Payments', stats.failedPayments],
            ['Hall Tickets', stats.hallTicketsGenerated],
            ['Revenue', `₹${stats.totalRevenue.toFixed(2)}`]
          ].map(([label, value]) => <div className="admin-stat-card" key={label}><span>{label}</span><strong>{value}</strong></div>)}
        </div>
      )}
      <div className="admin-content-grid">
        <div className="admin-form-card">
          <h3><CalendarPlus size={18} /> Create Examination Session</h3>
          <form onSubmit={createSession} className="skill-admin-form">
            <label>Session Title<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></label>
            <label>Examination Date<input type="date" value={form.examinationDate} onChange={e => setForm({ ...form, examinationDate: e.target.value })} required /></label>
            <label>Registration Opening Date<input type="date" value={form.registrationOpenDate} onChange={e => setForm({ ...form, registrationOpenDate: e.target.value })} /></label>
            <label>Registration Closing Date<input type="date" value={form.registrationCloseDate} onChange={e => setForm({ ...form, registrationCloseDate: e.target.value })} /></label>
            <label>Session Capacity<input type="number" min="1" value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} /></label>
            <label>Registration Fee (₹)<input type="number" min="99" value={form.registrationFee} onChange={e => setForm({ ...form, registrationFee: e.target.value })} /></label>
            <label>Eligibility<input value={form.eligibility} onChange={e => setForm({ ...form, eligibility: e.target.value })} /></label>
            <label>Default Venue<input value="NKSKILLEDGE Pvt. Ltd. Office, Near Gobade Hospital, Sakoli, District Bhandara, Maharashtra - 441802." readOnly /></label>
            <button className="btn btn-primary" type="submit">Create Session</button>
          </form>
        </div>
        <div className="admin-table-card">
          <h3>Examination Sessions</h3>
          {sessions.length === 0 ? <p>No sessions configured.</p> : sessions.map(session => (
            <div className="admin-session-row" key={session._id}>
              <div><b>{session.title}</b><span>{session.examinationDate}</span></div>
              <span>{session.registeredCount || 0}/{session.capacity || 'Unlimited'}</span>
              <span className={`status-badge ${session.status === 'inactive' ? 'status-failed' : 'status-success'}`}>{session.status || 'active'}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="admin-table-card">
        <div className="admin-table-toolbar">
          <h3>Student Registrations</h3>
          <label><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Name, ID, mobile, branch or district" /></label>
        </div>
        <div className="table-scroll">
          <table className="admin-table">
            <thead><tr><th>Registration</th><th>Student</th><th>Mobile</th><th>Education</th><th>Session</th><th>Payment</th><th>Ticket</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(registration => {
                const ticket = tickets.find(item => item.registrationId === registration._id);
                const payment = payments.find(item => item.registrationId === registration._id);
                return (
                  <tr key={registration._id}>
                    <td><b>{registration.publicRegistrationId || 'Pending'}</b><small>{registration.applicationNumber}</small></td>
                    <td>{registration.studentFullName}<small>{registration.district}</small></td>
                    <td>{registration.studentMobile}</td>
                    <td>{registration.educationLevel}<small>{registration.branchStream}</small></td>
                    <td>{registration.preferredExaminationDate}<small>{registration.examinationTime || 'Time slot pending'}</small></td>
                    <td><span className={`status-badge ${registration.paymentStatus === 'PAID' ? 'status-success' : 'status-pending'}`}>{registration.paymentStatus}</span><small>{payment?.razorpayOrderId || payment?.paymentMethod || '-'}</small></td>
                    <td>{registration.hallTicketNumber || '-'}<small>{ticket?.status || '-'}</small></td>
                    <td>
                      {registration.paymentStatus === 'PAID' && <button className="table-icon-btn" title="Regenerate Hall Ticket" onClick={() => regenerate(registration._id)}>↻</button>}
                      {registration.paymentStatus !== 'PAID' && payment?.paymentMethod === 'RAZORPAY_ME' && <button className="table-icon-btn" title="Reconcile manually verified Razorpay.me payment" onClick={() => reconcileManualPayment(registration)}>Verify payment</button>}
                      {ticket && ticket.status === 'ACTIVE' && <button className="table-icon-btn" title="Revoke Hall Ticket" onClick={() => revoke(ticket._id)}><ShieldOff size={15} /></button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
