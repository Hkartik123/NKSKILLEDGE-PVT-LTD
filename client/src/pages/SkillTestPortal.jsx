import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Download, MapPin, ShieldCheck, Users, WalletCards } from 'lucide-react';

const DEFAULT_VENUE = 'NKSKILLEDGE Pvt. Ltd. Office, Near Gobade Hospital, Sakoli, District Bhandara, Maharashtra - 441802.';
const RAZORPAY_MANUAL_PAYMENT_URL = 'https://razorpay.me/@nkskilledge';

const PREVIEW_SESSIONS = [
  { _id: 'planned-2026-12-28', title: 'Skill Assessment', examinationDate: '2026-12-28', timeSlots: [{ id: 'full-day', time: '10:00 AM - 05:00 PM' }] },
  { _id: 'planned-2026-12-29', title: 'Skill Assessment', examinationDate: '2026-12-29', timeSlots: [{ id: 'full-day', time: '10:00 AM - 05:00 PM' }] }
];

function formatExamDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

const initialForm = {
  studentFullName: '', fatherName: '', motherName: '', dateOfBirth: '', gender: '',
  studentMobile: '', whatsappNumber: '', emailAddress: '', studentPhoto: '',
  villageCity: '', taluka: '', district: '', state: 'Maharashtra', pinCode: '', completeAddress: '',
  educationLevel: '', currentClassYear: '', branchStream: '', schoolCollegeName: '',
  boardUniversity: '', passingYear: '', currentAcademicStatus: '',
  studentInterests: [],
  guardianName: '', guardianRelationship: '', guardianMobile: '', alternateContact: '',
  sessionId: '', preferredExaminationDate: '', preferredTimeSlot: '',
  consentInformationCorrect: false, consentTerms: false, consentPrivacy: false, consentCommunication: false
};

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function SkillTestPortal() {
  const path = window.location.pathname;
  const [view, setView] = useState(path === '/check-hall-ticket' ? 'check' : path.startsWith('/verify-hall-ticket/') ? 'verify' : path === '/skill-test/register' ? 'register' : 'landing');
  const [sessions, setSessions] = useState([]);
  const [sessionsStatus, setSessionsStatus] = useState('loading');
  const [form, setForm] = useState(initialForm);
  const [registering, setRegistering] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(null);
  const [manualPayment, setManualPayment] = useState(null);
  const [lookupToken, setLookupToken] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [lookup, setLookup] = useState({ registrationId: '', mobile: '', otp: '' });
  const [lookupResult, setLookupResult] = useState(null);
  const [verification, setVerification] = useState(null);

  const loadSessions = async () => {
    setSessionsStatus('loading');
    try {
      const response = await fetch('/api/skill-test/sessions');
      const data = await response.json();
      if (!response.ok || !data.success || !Array.isArray(data.sessions)) {
        throw new Error(data.message || 'Unable to load examination sessions.');
      }
      setSessions(data.sessions);
      setSessionsStatus(data.sessions.length ? 'ready' : 'empty');
    } catch (error) {
      setSessions([]);
      setSessionsStatus('error');
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    if (view === 'verify') {
      const number = decodeURIComponent(path.split('/verify-hall-ticket/')[1] || '');
      fetch(`/api/skill-test/verify/${encodeURIComponent(number)}`)
        .then(r => r.json()).then(data => setVerification(data.verification || null));
    }
  }, [view, path]);

  const update = (event) => {
    const { name, value, checked, type } = event.target;
    setForm(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const toggleInterest = (interest) => {
    setForm(current => ({
      ...current,
      studentInterests: current.studentInterests.includes(interest)
        ? current.studentInterests.filter(item => item !== interest)
        : [...current.studentInterests, interest]
    }));
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setMessage('Student photograph must be JPG or PNG.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage('Student photograph must be 5 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm(current => ({ ...current, studentPhoto: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const startRegistration = async (event, useManualPayment = false) => {
    event.preventDefault();
    if (useManualPayment && !event.currentTarget.form?.reportValidity()) return;
    if (useManualPayment && sessionsStatus !== 'ready') {
      setManualPayment({
        savedToServer: false,
        manualReference: `TMP-${Date.now()}`,
        paymentUrl: RAZORPAY_MANUAL_PAYMENT_URL,
        registration: form
      });
      setView('manual-payment');
      return;
    }
    setMessage('');
    setRegistering(true);
    try {
      const response = await fetch('/api/skill-test/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, manualPayment: useManualPayment })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to start registration.');
      if (data.manualPayment) {
        setManualPayment({ ...data, savedToServer: true, registration: form });
        setView('manual-payment');
        return;
      }
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error('Unable to load Razorpay Checkout.');
      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'NKSKILLEDGE Pvt. Ltd.',
        description: 'Skill Assessment Test Registration',
        order_id: data.orderId,
        prefill: {
          name: form.studentFullName,
          email: form.emailAddress,
          contact: form.studentMobile
        },
        handler: async (payment) => {
          const verify = await fetch('/api/skill-test/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              registrationId: data.registrationId,
              razorpay_order_id: payment.razorpay_order_id,
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_signature: payment.razorpay_signature
            })
          }).then(r => r.json());
          if (verify.success) {
            setLookupToken(verify.lookupToken || '');
            setSuccess({ ...verify.registration, internalId: data.registrationId });
            setView('success');
          } else {
            setMessage(verify.message || 'Payment could not be verified.');
          }
        },
        modal: {
          ondismiss: () => setMessage('Payment was cancelled or closed. Your registration remains pending until payment is verified.')
        },
        theme: { color: '#1677ff' }
      });
      checkout.on('payment.failed', () => setMessage('Payment failed. Please try again; no Hall Ticket will be generated.'));
      checkout.open();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRegistering(false);
    }
  };

  const schedulePreview = sessionsStatus === 'error' || sessionsStatus === 'empty';
  const visibleSessions = sessionsStatus === 'ready' ? sessions : schedulePreview ? PREVIEW_SESSIONS : [];
  const selectedSession = visibleSessions.find(session => session._id === form.sessionId);

  const requestOtp = async (event) => {
    event.preventDefault();
    setMessage('');
    const response = await fetch('/api/skill-test/otp/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationId: lookup.registrationId, mobile: lookup.mobile })
    }).then(r => r.json());
    if (!response.success) return setMessage(response.message);
    setOtpStep(true);
    if (response.developmentOtp) setMessage(`Development OTP: ${response.developmentOtp}`);
  };

  const completeOtp = async (event) => {
    event.preventDefault();
    setMessage('');
    const response = await fetch('/api/skill-test/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lookup)
    }).then(r => r.json());
    if (!response.success) return setMessage(response.message);
    setLookupToken(response.lookupToken);
    setLookupResult(response.registration);
  };

  const ticketUrl = (registration) => {
    if (!registration?.internalId) return '';
    return `/api/skill-test/registrations/${registration.internalId}/hall-ticket`;
  };

  const downloadTicket = (registration, token) => {
    if (!registration?.internalId) return;
    fetch(ticketUrl(registration), { headers: { 'X-Hall-Ticket-Token': token } })
      .then(async response => {
        if (!response.ok) throw new Error((await response.json()).message || 'Unable to download Hall Ticket.');
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${registration.hallTicketNumber || 'hall-ticket'}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      })
      .catch(error => setMessage(error.message));
  };

  const shareWhatsApp = (registration) => {
    const text = `Hello!\n\nMy NKSKILLEDGE Skill Assessment Test registration has been successfully completed.\n\nStudent Name: ${registration.studentName || registration.studentFullName}\nRegistration ID: ${registration.publicRegistrationId}\nHall Ticket Number: ${registration.hallTicketNumber}\nExamination Date: ${registration.examinationDate}\nExamination Time: ${registration.examinationTime || 'As assigned'}\n\nExamination Centre:\nNKSKILLEDGE Pvt. Ltd. Office,\nNear Gobade Hospital, Sakoli,\nDistrict Bhandara, Maharashtra - 441802.\n\nHall Ticket: ${window.location.origin}${ticketUrl(registration)}\n\nThank you!\nNKSKILLEDGE Pvt. Ltd.\nShaping Skills, Building Futures.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (view === 'verify') {
    return (
      <section className="skill-page">
        <div className="skill-card verify-card">
          {verification?.valid ? (
            <>
              <CheckCircle2 size={48} />
              <h1>VALID HALL TICKET</h1>
              <p>{verification.maskedStudentName}</p>
              <p>Examination Date: {verification.examinationDate}</p>
              <p>Status: {verification.status}</p>
            </>
          ) : <><ShieldCheck size={48} /><h1>HALL TICKET NOT VALID</h1><p>The ticket could not be verified.</p></>}
        </div>
        <style>{skillStyles}</style>
      </section>
    );
  }

  if (view === 'check') {
    return (
      <section className="skill-page check-page">
        <div className="skill-card">
          <p className="skill-eyebrow">HALL TICKET SERVICES</p>
          <h1>CHECK YOUR HALL TICKET</h1>
          <p>Enter your registration details to retrieve your NKSKILLEDGE Skill Assessment Hall Ticket.</p>
          {message && <div className="skill-alert">{message}</div>}
          {!lookupResult ? (
            <>
              {!otpStep ? (
                <form className="skill-form" onSubmit={requestOtp}>
                  <label>Registration ID<input value={lookup.registrationId} onChange={e => setLookup({ ...lookup, registrationId: e.target.value })} required /></label>
                  <label>Registered Mobile Number<input inputMode="numeric" maxLength="10" value={lookup.mobile} onChange={e => setLookup({ ...lookup, mobile: e.target.value })} required /></label>
                  <button className="skill-primary" type="submit">SEND OTP</button>
                </form>
              ) : (
                <form className="skill-form" onSubmit={completeOtp}>
                  <label>One-time Password<input inputMode="numeric" maxLength="6" value={lookup.otp} onChange={e => setLookup({ ...lookup, otp: e.target.value })} required /></label>
                  <button className="skill-primary" type="submit">VERIFY OTP</button>
                </form>
              )}
            </>
          ) : (
            <div className="skill-result">
              <h2>{lookupResult.studentName}</h2>
              <p><b>Registration ID:</b> {lookupResult.publicRegistrationId}</p>
              <p><b>Hall Ticket Number:</b> {lookupResult.hallTicketNumber}</p>
              <p><b>Examination Date:</b> {lookupResult.examinationDate}</p>
              <p><b>Examination Time:</b> {lookupResult.examinationTime || 'As assigned'}</p>
              <p><b>Examination Mode:</b> OFFLINE</p>
              <p><b>Examination Venue:</b> {DEFAULT_VENUE}</p>
              <p><b>Payment Status:</b> {lookupResult.paymentStatus}</p>
              <button className="skill-primary" onClick={() => downloadTicket(lookupResult, lookupToken)}><Download size={16} /> DOWNLOAD HALL TICKET</button>
            </div>
          )}
        </div>
        <style>{skillStyles}</style>
      </section>
    );
  }

  if (view === 'success') {
    return (
      <section className="skill-page">
        <div className="skill-card success-card">
          <CheckCircle2 size={54} />
          <p className="skill-eyebrow">REGISTRATION SUCCESSFUL!</p>
          <h1>Congratulations!</h1>
          <p>Your NKSKILLEDGE Skill Assessment Test registration is confirmed.</p>
          {message && <div className="skill-alert">{message}</div>}
          <div className="success-grid">
            <p><b>Registration ID</b><span>{success.publicRegistrationId}</span></p>
            <p><b>Hall Ticket Number</b><span>{success.hallTicketNumber}</span></p>
            <p><b>Registration Fee</b><span>₹99</span></p>
            <p><b>Payment Status</b><span>PAID</span></p>
            <p><b>Examination Date</b><span>{success.examinationDate}</span></p>
            <p><b>Examination Time</b><span>{success.examinationTime || 'As assigned'}</span></p>
          </div>
          <p><b>Examination Mode:</b> OFFLINE</p>
          <p><b>Examination Venue:</b><br />{DEFAULT_VENUE}</p>
          <div className="skill-actions">
            <button className="skill-primary" onClick={() => downloadTicket(success, lookupToken)}><Download size={18} /> DOWNLOAD HALL TICKET</button>
            <button className="skill-secondary" onClick={() => shareWhatsApp(success)}>SHARE ON WHATSAPP</button>
            <button className="skill-secondary" onClick={() => { window.location.pathname = '/check-hall-ticket'; }}>CHECK HALL TICKET</button>
          </div>
        </div>
        <style>{skillStyles}</style>
      </section>
    );
  }

  if (view === 'manual-payment') {
    const registration = manualPayment?.registration || {};
    const reference = manualPayment?.applicationNumber || manualPayment?.manualReference || 'Pending';
    const timeSlot = selectedSession?.timeSlots?.find(slot => slot.id === registration.preferredTimeSlot)?.time || '10:00 AM - 05:00 PM';
    const whatsappText = [
      'Hello NKSKILLEDGE, I paid ₹99 for Skill Assessment registration. Please verify manually.',
      `Reference: ${reference}`,
      `Student: ${registration.studentFullName || ''}`,
      `Class: ${registration.currentClassYear || ''}`,
      `School: ${registration.schoolCollegeName || ''}`,
      `District: ${registration.district || ''}`,
      `Parent/Guardian: ${registration.guardianName || ''}`,
      `Guardian Mobile: ${registration.guardianMobile || ''}`,
      `Exam Date: ${formatExamDate(registration.preferredExaminationDate || '')}`,
      `Time: ${timeSlot}`,
      'Razorpay Payment ID: '
    ].join('\n');
    return (
      <section className="skill-page">
        <div className="skill-card success-card">
          <WalletCards size={48} />
          <p className="skill-eyebrow">{manualPayment?.savedToServer ? 'REGISTRATION SAVED - PAYMENT PENDING' : 'MANUAL REGISTRATION - NOT YET SUBMITTED'}</p>
          <h1>Complete Manual Payment</h1>
          <p>{manualPayment?.savedToServer
            ? 'Your application is saved but not confirmed. Pay exactly ₹99 using the Razorpay link, then send the Razorpay Payment ID for manual verification.'
            : 'The online registration service is unavailable, so your form has not been saved online. Pay exactly ₹99 on Razorpay.me, then send your registration details and payment ID on WhatsApp for manual verification.'}</p>
          <div className="success-grid">
            <p><b>{manualPayment?.savedToServer ? 'Application Number' : 'Temporary Reference'}</b><span>{reference}</span></p>
            <p><b>Payment Status</b><span>PENDING</span></p>
          </div>
          <div className="manual-payment-info" role="note">Razorpay.me lets you enter the amount; enter exactly ₹99. Payment is not automatically linked to this form. Your registration and Hall Ticket remain pending until an administrator checks your WhatsApp details and verifies the payment.</div>
          <div className="skill-actions">
            <a className="skill-primary" href={manualPayment?.paymentUrl} target="_blank" rel="noreferrer">OPEN RAZORPAY.ME - ENTER ₹99</a>
            <a className="skill-secondary" href={`https://wa.me/917498784109?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noreferrer">SEND DETAILS & PAYMENT ID ON WHATSAPP</a>
          </div>
        </div>
        <style>{skillStyles}</style>
      </section>
    );
  }

  if (view === 'register') {
    return (
      <section className="skill-page register-page">
        <div className="skill-card register-card">
          <button className="skill-back" onClick={() => setView('landing')}>← Back</button>
          <p className="skill-eyebrow">₹99 REGISTRATION</p>
          <h1>SKILL ASSESSMENT REGISTRATION</h1>
          <p className="skill-form-guidance">Class 5th–8th? Form apne parent/guardian ke saath bharein. Sirf * wale fields zaroori hain. Apna phone ya email na ho to parent ka mobile number use karein; email optional hai.</p>
          {message && <div className="skill-alert">{message}</div>}
          <form className="skill-form" onSubmit={startRegistration}>
            <fieldset><legend>Student Details</legend>
              <p className="skill-section-help">School record ke hisaab se naam likhein. Chhote students ke liye parent help kar sakte hain.</p>
              <label>Student Name *<small>Name as written on school ID</small><input name="studentFullName" value={form.studentFullName} onChange={update} required /></label>
              <label>Father's Name (optional)<input name="fatherName" value={form.fatherName} onChange={update} /></label>
              <label>Mother's Name (optional)<input name="motherName" value={form.motherName} onChange={update} /></label>
              <label>Date of Birth (optional)<input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={update} /></label>
              <label>Gender (optional)<select name="gender" value={form.gender} onChange={update}><option value="">Select if known</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select></label>
              <label>Your Mobile Number (optional)<small>Parent's number is enough</small><input name="studentMobile" inputMode="numeric" maxLength="10" value={form.studentMobile} onChange={update} /></label>
              <label>WhatsApp Number (optional)<input name="whatsappNumber" inputMode="numeric" maxLength="10" value={form.whatsappNumber} onChange={update} /></label>
              <label>Email Address (optional)<input name="emailAddress" type="email" value={form.emailAddress} onChange={update} /></label>
              <label>Student Photograph (optional)<input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={handlePhoto} /></label>
            </fieldset>
            <fieldset><legend>Home Address</legend>
              <p className="skill-section-help">Village/city aur district batana zaroori hai. Baaki address details optional hain.</p>
              <label>Village / City *<input name="villageCity" value={form.villageCity} onChange={update} required /></label>
              <label>Taluka (optional)<input name="taluka" value={form.taluka} onChange={update} /></label>
              <label>District *<input name="district" value={form.district} onChange={update} required /></label>
              <label>State (optional)<input name="state" value={form.state} onChange={update} /></label>
              <label>PIN Code (optional)<input name="pinCode" inputMode="numeric" maxLength="6" value={form.pinCode} onChange={update} /></label>
              <label>Full Home Address (optional)<textarea name="completeAddress" value={form.completeAddress} onChange={update} /></label>
            </fieldset>
            <fieldset><legend>School Details</legend>
              <p className="skill-section-help">Class 5th ya 6th mein hain? Apni class likhein, jaise “5th Standard” ya “6th Standard”.</p>
              <label>Education Level *<select name="educationLevel" value={form.educationLevel} onChange={update} required><option value="">Choose your level</option>{['5th-8th Standard','9th-10th Standard','11th-12th Standard','Diploma','Undergraduate','Postgraduate','Other'].map(v => <option key={v}>{v}</option>)}</select></label>
              <label>Current Class / Standard *<input name="currentClassYear" placeholder="Example: 5th Standard" value={form.currentClassYear} onChange={update} required /></label>
              <label>Branch / Stream (optional)<select name="branchStream" value={form.branchStream} onChange={update}><option value="">Skip if not applicable</option>{['Computer Science','Information Technology','Computer Technology','Mechanical Engineering','Civil Engineering','Electrical Engineering','Electronics Engineering','Science','Commerce','Arts','Other'].map(v => <option key={v}>{v}</option>)}</select></label>
              <label>School / College / Institute Name *<input name="schoolCollegeName" value={form.schoolCollegeName} onChange={update} required /></label>
              <label>Board / University (optional)<input name="boardUniversity" value={form.boardUniversity} onChange={update} /></label>
              <label>Passing Year (optional)<input name="passingYear" value={form.passingYear} onChange={update} /></label>
              <label>Academic Status (optional)<input name="currentAcademicStatus" value={form.currentAcademicStatus} onChange={update} /></label>
              <div className="interest-group"><b>Interests (optional — skip if unsure)</b>{['Programming','Web Development','App Development','Artificial Intelligence','Machine Learning','Cyber Security','Data Analytics','IoT','Robotics','Electronics','Mechanical Design','Civil Engineering','Digital Marketing','Other'].map(interest => <label key={interest}><input type="checkbox" checked={form.studentInterests.includes(interest)} onChange={() => toggleInterest(interest)} /> {interest}</label>)}</div>
            </fieldset>
            <fieldset><legend>Parent / Guardian</legend>
              <p className="skill-section-help">Parent/guardian ka naam aur mobile zaroori hai, taaki zaroorat par hum family se baat kar sakein.</p>
              <label>Parent / Guardian Name *<input name="guardianName" value={form.guardianName} onChange={update} required /></label>
              <label>Relationship (optional)<input name="guardianRelationship" placeholder="Example: Mother, Father, Guardian" value={form.guardianRelationship} onChange={update} /></label>
              <label>Parent / Guardian Mobile *<input name="guardianMobile" inputMode="numeric" maxLength="10" value={form.guardianMobile} onChange={update} required /></label>
              <label>Alternate Contact Number<input name="alternateContact" inputMode="numeric" maxLength="10" value={form.alternateContact} onChange={update} /></label>
            </fieldset>
            <fieldset><legend>Examination Information</legend>
              <p className="skill-section-help">List se available session chunein. Examination date apne aap dikh jayegi.</p>
              <p><b>Examination Mode:</b> OFFLINE</p>
              <p><b>Examination Centre:</b> {DEFAULT_VENUE}</p>
              <label>Preferred Examination Session *<select name="sessionId" value={form.sessionId} onChange={e => setForm(current => ({ ...current, sessionId: e.target.value, preferredExaminationDate: visibleSessions.find(s => s._id === e.target.value)?.examinationDate || '', preferredTimeSlot: schedulePreview ? visibleSessions.find(s => s._id === e.target.value)?.timeSlots?.[0]?.id || '' : '' }))} required disabled={sessionsStatus === 'loading'}><option value="">{sessionsStatus === 'loading' ? 'Loading exam dates...' : 'Choose your exam date'}</option>{visibleSessions.map(session => <option key={session._id} value={session._id}>{formatExamDate(session.examinationDate)} | {session.timeSlots?.[0]?.time || 'Time to be confirmed'}</option>)}</select></label>
              <label>Preferred Examination Date *<input name="preferredExaminationDate" value={formatExamDate(form.preferredExaminationDate)} readOnly required /></label>
              {selectedSession?.timeSlots?.length > 0 && <label>Preferred Time Slot *{schedulePreview ? <input value={selectedSession.timeSlots[0].time} readOnly /> : <select name="preferredTimeSlot" value={form.preferredTimeSlot} onChange={update} required><option value="">Select time slot</option>{selectedSession.timeSlots.map(slot => <option key={slot.id} value={slot.id} disabled={slot.capacity && (slot.registeredCount || 0) >= slot.capacity}>{slot.time}</option>)}</select>}</label>}
            </fieldset>
            <fieldset><legend>Parent/Guardian Confirmation</legend>
              <p className="skill-section-help">Parent/guardian se padhwa kar ye confirmations tick karwayein.</p>
              <label className="consent"><input type="checkbox" name="consentInformationCorrect" checked={form.consentInformationCorrect} onChange={update} required /> My parent/guardian confirms these details are correct.</label>
              <label className="consent"><input type="checkbox" name="consentTerms" checked={form.consentTerms} onChange={update} required /> My parent/guardian agrees to the exam rules.</label>
              <label className="consent"><input type="checkbox" name="consentPrivacy" checked={form.consentPrivacy} onChange={update} required /> My parent/guardian allows NKSKILLEDGE to use these details for this exam.</label>
              <label className="consent"><input type="checkbox" name="consentCommunication" checked={form.consentCommunication} onChange={update} /> Optional: receive exam updates by WhatsApp, SMS or email.</label>
            </fieldset>
            {sessionsStatus === 'ready' && <button className="skill-primary pay-button" type="submit" disabled={registering}>{registering ? 'Preparing...' : 'PAY ₹99 & REGISTER'}</button>}
            <button className="skill-secondary pay-button" type="button" disabled={registering || sessionsStatus === 'loading'} onClick={(event) => startRegistration(event, true)}>
              {registering ? 'Saving registration...' : schedulePreview ? 'CONTINUE TO ₹99 PAYMENT' : 'SAVE REGISTRATION & USE RAZORPAY.ME'}
            </button>
            <p className="skill-manual-note">{schedulePreview ? 'Pay ₹99 on Razorpay.me and send the payment ID with your details on WhatsApp. Manual verification is required.' : 'Manual payment remains pending until verified. A Hall Ticket is not generated automatically for Razorpay.me payments.'}</p>
          </form>
        </div>
        <style>{skillStyles}</style>
      </section>
    );
  }

  return (
    <section className="skill-page landing-page">
      <div className="landing-hero">
        <p className="skill-eyebrow">NKSKILLEDGE EDUCATION PORTAL</p>
        <h1>NKSKILLEDGE SKILL ASSESSMENT TEST</h1>
        <h2>Discover Your Skills. Identify Your Interests. Build Your Future.</h2>
        <div className="skill-highlights">
          {['Online Registration','₹99 Only','Skill Evaluation','Interest Identification','Career Guidance','Performance-Based Assessment','Digital Hall Ticket','Instant Confirmation'].map(item => <span key={item}><CheckCircle2 size={16} /> {item}</span>)}
        </div>
        <div className="landing-actions">
          <button className="skill-primary" onClick={() => setView('register')}>REGISTER NOW - ₹99</button>
          <button className="skill-secondary" onClick={() => setView('check')}>CHECK HALL TICKET</button>
        </div>
      </div>
      <div className="skill-card exam-card">
        <div className="exam-stats">
          <div><WalletCards /><b>₹99</b><span>Registration Fee</span></div>
          <div><Users /><b>OFFLINE</b><span>Examination Mode</span></div>
          <div><CalendarDays /><b>ASSIGNED SESSION</b><span>Choose an Available Date</span></div>
        </div>
        <p><MapPin size={20} /><b>Examination Venue</b></p>
        <p>{DEFAULT_VENUE}</p>
      </div>
      <style>{skillStyles}</style>
    </section>
  );
}

const skillStyles = `
.skill-page{min-height:100vh;padding:120px 20px 64px;background:linear-gradient(135deg,#07152f 0%,#0b2760 55%,#087d9f 100%);color:#fff;font-family:Inter,system-ui,sans-serif}.landing-page{display:flex;flex-direction:column;align-items:center}.landing-hero{max-width:1120px;text-align:center}.skill-eyebrow{color:#67e8f9;font-weight:800;letter-spacing:.12em}.landing-hero h1{font-size:clamp(2.2rem,6vw,4.8rem);line-height:1.02;margin:12px 0}.landing-hero h2{font-weight:500;color:#dbeafe}.skill-highlights{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:32px 0}.skill-highlights span{display:flex;align-items:center;gap:8px;padding:14px;background:rgba(255,255,255,.08);border:1px solid rgba(103,232,249,.22);border-radius:12px;text-align:left}.landing-actions,.skill-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}.skill-primary,.skill-secondary,.skill-back{border-radius:10px;padding:14px 18px;font-weight:800;border:none;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}.skill-primary{background:linear-gradient(135deg,#1677ff,#06b6d4);color:#fff}.skill-secondary{background:#fff;color:#0b2760}.skill-back{background:transparent;color:#67e8f9;padding:0}.skill-card{max-width:1120px;width:100%;margin:24px auto;background:rgba(255,255,255,.96);color:#0f172a;border-radius:18px;padding:28px;box-shadow:0 24px 70px rgba(0,0,0,.28)}.exam-card{margin-top:40px}.exam-card>p{display:flex;gap:8px}.exam-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.exam-stats div{display:flex;flex-direction:column;align-items:center;padding:18px;background:#eff6ff;border-radius:12px}.exam-stats b{font-size:1.2rem}.exam-stats span{color:#64748b}.register-page,.check-page{padding-top:110px}.register-card{max-width:980px}.register-card>h1{font-size:clamp(1.8rem,3.8vw,2.6rem);line-height:1.15;margin:0 0 18px}.skill-form{display:grid;gap:16px}.skill-form fieldset{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;border:1px solid #dbeafe;border-radius:12px;padding:18px}.skill-form legend{font-weight:800;color:#0b2760}.skill-form label{display:flex;flex-direction:column;gap:7px;font-weight:700}.skill-form input,.skill-form select,.skill-form textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:11px;background:#fff}.skill-form textarea{min-height:82px}.skill-section-help{grid-column:1/-1;color:#475569!important;font-size:.9rem!important;margin-top:-5px}.skill-form label small{font-size:.82rem;font-weight:500;color:#647488}.skill-form-guidance{margin:0 0 18px;padding:12px 14px;border-radius:10px;background:#eff6ff;color:#1e3a8a!important;font-size:.94rem!important}.interest-group{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.interest-group b{grid-column:1/-1}.interest-group label{flex-direction:row;align-items:center}.interest-group input,.consent input{width:auto}.skill-form .consent{grid-column:1/-1;flex-direction:row;align-items:flex-start}.skill-alert{padding:12px;border-radius:8px;background:#fff7ed;color:#9a3412;border:1px solid #fed7aa;margin:14px 0}.manual-payment-info{padding:12px;border-radius:8px;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe;margin:14px 0;text-align:left}.pay-button{width:100%;font-size:1.05rem}.skill-manual-note{margin:-8px 0 0;color:#475569;text-align:center;font-size:.9rem}.skill-session-status{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:1px solid #fed7aa;border-radius:8px;background:#fff7ed;color:#9a3412!important;font-size:.9rem}.skill-retry{border:0;border-radius:6px;padding:8px 12px;background:#0b2760;color:#fff;font-weight:700;cursor:pointer}.skill-retry:disabled{opacity:.6;cursor:wait}.success-card{text-align:center;max-width:780px}.success-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;text-align:left}.success-grid p{display:flex;justify-content:space-between;background:#f1f5f9;padding:12px;border-radius:8px}.verify-card{text-align:center}.check-page .skill-card{max-width:720px}.skill-result{text-align:left}.skill-actions{margin-top:20px}.skill-card h1,.skill-card h2,.skill-card h3,.skill-card h4,.skill-card h5,.skill-card h6{color:#102a56}.skill-card p{color:#334b6b}.skill-card .skill-eyebrow{color:#0369a1}.skill-form label,.skill-form legend,.skill-form .interest-group b{color:#102a56}.skill-form input,.skill-form select,.skill-form textarea{color:#0f172a;font-family:inherit;font-size:1rem}.skill-form input::placeholder,.skill-form textarea::placeholder{color:#647488;opacity:1}.skill-form input:-webkit-autofill,.skill-form input:-webkit-autofill:hover,.skill-form input:-webkit-autofill:focus,.skill-form textarea:-webkit-autofill,.skill-form select:-webkit-autofill{-webkit-text-fill-color:#0f172a!important;-webkit-box-shadow:0 0 0 1000px #fff inset!important;caret-color:#0f172a}.skill-form input:focus,.skill-form select:focus,.skill-form textarea:focus{border-color:#1677ff;outline:3px solid rgba(22,119,255,.18);outline-offset:1px}@media(max-width:760px){.skill-page{padding:92px 12px 40px}.skill-highlights{grid-template-columns:repeat(2,1fr)}.exam-stats,.skill-form fieldset,.success-grid{grid-template-columns:1fr}.interest-group{grid-template-columns:1fr}.landing-actions,.skill-actions{flex-direction:column}.landing-actions button,.skill-actions button,.skill-actions a{width:100%}.skill-card{padding:18px}.skill-highlights span{font-size:.86rem}}
`;
