const crypto = require('crypto');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Razorpay = require('razorpay');
const config = require('../config/config');
const {
  SkillTestSession,
  SkillTestRegistration,
  SkillTestPayment,
  HallTicket,
  HallTicketVerification,
  SkillTestAuditLog
} = require('../models');

const DEFAULT_VENUE = {
  name: 'NKSKILLEDGE Pvt. Ltd. Office',
  address: 'Near Gobade Hospital, Sakoli',
  district: 'District Bhandara',
  state: 'Maharashtra',
  pinCode: '441802',
  country: 'India'
};

const mobilePattern = /^[6-9]\d{9}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeText(value) {
  return String(value || '').trim();
}

function maskPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length > 4 ? `******${digits.slice(-4)}` : digits;
}

function maskEmail(value) {
  const email = safeText(value);
  const [name, domain] = email.split('@');
  if (!domain) return '***';
  return `${name ? name.slice(0, 2) : ''}***@${domain}`;
}

function applicationReference() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `NKST-${date}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function registrationId() {
  return `NK-${new Date().getFullYear()}-${crypto.randomBytes(5).toString('hex').toUpperCase().slice(0, 8)}`;
}

function hallTicketNumber() {
  return `HT-${new Date().getFullYear()}-${crypto.randomBytes(5).toString('hex').toUpperCase().slice(0, 8)}`;
}

function razorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

async function audit(action, actorId, details = {}) {
  await SkillTestAuditLog.create({
    action,
    actorId: actorId || null,
    details,
    createdAt: new Date().toISOString()
  });
}

function validateRegistration(body) {
  const required = [
    ['studentFullName', 'Student full name'],
    ['fatherName', "Father's name"],
    ['motherName', "Mother's name"],
    ['dateOfBirth', 'Date of birth'],
    ['gender', 'Gender'],
    ['studentMobile', 'Student mobile number'],
    ['emailAddress', 'Email address'],
    ['villageCity', 'Village / City'],
    ['taluka', 'Taluka'],
    ['district', 'District'],
    ['state', 'State'],
    ['pinCode', 'PIN code'],
    ['completeAddress', 'Complete residential address'],
    ['educationLevel', 'Current education level'],
    ['currentClassYear', 'Current class / year / semester'],
    ['branchStream', 'Branch / stream'],
    ['schoolCollegeName', 'School / college name'],
    ['currentAcademicStatus', 'Current academic status'],
    ['guardianName', 'Parent / guardian name'],
    ['guardianRelationship', 'Guardian relationship'],
    ['guardianMobile', 'Guardian mobile number'],
    ['sessionId', 'Examination session']
  ];

  for (const [key, label] of required) {
    if (!safeText(body[key])) return `${label} is required`;
  }
  if (!mobilePattern.test(String(body.studentMobile).replace(/\D/g, '').slice(-10))) return 'Enter a valid 10-digit student mobile number';
  if (!mobilePattern.test(String(body.guardianMobile).replace(/\D/g, '').slice(-10))) return 'Enter a valid 10-digit guardian mobile number';
  if (!emailPattern.test(safeText(body.emailAddress))) return 'Enter a valid email address';
  if (!/^\d{6}$/.test(String(body.pinCode))) return 'Enter a valid 6-digit PIN code';
  if (!Array.isArray(body.studentInterests) || body.studentInterests.length === 0) return 'Select at least one student interest';
  if (!body.consentInformationCorrect || !body.consentTerms || !body.consentPrivacy || !body.consentCommunication) {
    return 'All consent confirmations are required';
  }
  if (body.studentPhoto) {
    if (!/^data:image\/(jpeg|png);base64,/i.test(body.studentPhoto)) return 'Student photograph must be JPG or PNG';
    const base64Length = body.studentPhoto.split(',')[1]?.length || 0;
    if (base64Length * 3 / 4 > 5 * 1024 * 1024) return 'Student photograph must be 5 MB or smaller';
  }
  return null;
}

async function getPublicSessions() {
  const now = new Date();
  const sessions = await SkillTestSession.find({});
  return sessions
    .filter(session => session.status !== 'inactive')
    .filter(session => !session.registrationCloseDate || new Date(session.registrationCloseDate) >= now)
    .filter(session => !session.registrationOpenDate || new Date(session.registrationOpenDate) <= now)
    .map(session => ({
      _id: session._id,
      title: session.title,
      examinationDate: session.examinationDate,
      timeSlots: session.timeSlots || [],
      capacity: session.capacity,
      registeredCount: session.registeredCount || 0,
      registrationFee: session.registrationFee || 99,
      venue: session.venue || DEFAULT_VENUE,
      eligibility: session.eligibility || '',
      status: session.status || 'active'
    }));
}

exports.getPaymentConfiguration = async (req, res) => {
  try {
    res.json({
      success: true,
      keyId: process.env.RAZORPAY_KEY_ID || '',
      currency: 'INR',
      amount: 9900
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to load payment configuration.' });
  }
};

exports.getSessions = async (req, res) => {
  try {
    res.json({ success: true, sessions: await getPublicSessions() });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to load examination sessions.' });
  }
};

exports.createRegistration = async (req, res) => {
  try {
    const manualPayment = req.body.manualPayment === true;
    const validationError = validateRegistration(req.body);
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const session = await SkillTestSession.findById(req.body.sessionId);
    if (!session) return res.status(400).json({ success: false, message: 'Selected examination session is unavailable.' });
    if (session.status === 'inactive') return res.status(400).json({ success: false, message: 'Selected examination session is inactive.' });

    const now = new Date();
    if (session.registrationOpenDate && new Date(session.registrationOpenDate) > now) {
      return res.status(400).json({ success: false, message: 'Registration is not open for this session.' });
    }
    if (session.registrationCloseDate && new Date(session.registrationCloseDate) < now) {
      return res.status(400).json({ success: false, message: 'Registration is closed for this session.' });
    }

    const slots = session.timeSlots || [];
    const selectedSlot = slots.find(slot => slot.id === req.body.preferredTimeSlot);
    if (slots.length && !selectedSlot) return res.status(400).json({ success: false, message: 'Select an available time slot.' });
    if (selectedSlot && selectedSlot.capacity && (selectedSlot.registeredCount || 0) >= selectedSlot.capacity) {
      return res.status(400).json({ success: false, message: 'Selected time slot is full.' });
    }
    if (session.capacity && (session.registeredCount || 0) >= session.capacity) {
      return res.status(400).json({ success: false, message: 'Selected examination session is full.' });
    }
    if (safeText(req.body.preferredExaminationDate) !== safeText(session.examinationDate)) {
      return res.status(400).json({ success: false, message: 'Preferred examination date is not available.' });
    }

    const mobile = String(req.body.studentMobile).replace(/\D/g, '').slice(-10);
    const duplicate = await SkillTestRegistration.findOne({ studentMobile: mobile, sessionId: session._id });
    if (duplicate) return res.status(409).json({ success: false, message: 'A registration already exists for this mobile number and session.' });

    const razorpay = manualPayment ? null : razorpayClient();
    if (!manualPayment && !razorpay) return res.status(503).json({ success: false, message: 'Razorpay is not configured on this server.' });

    const applicationNumber = applicationReference();
    const pendingRegistration = await SkillTestRegistration.create({
      applicationNumber,
      status: 'PENDING',
      paymentStatus: 'PENDING',
      studentFullName: safeText(req.body.studentFullName),
      fatherName: safeText(req.body.fatherName),
      motherName: safeText(req.body.motherName),
      dateOfBirth: safeText(req.body.dateOfBirth),
      gender: safeText(req.body.gender),
      studentMobile: mobile,
      whatsappNumber: safeText(req.body.whatsappNumber).replace(/\D/g, '').slice(-10) || mobile,
      emailAddress: safeText(req.body.emailAddress).toLowerCase(),
      studentPhoto: safeText(req.body.studentPhoto),
      villageCity: safeText(req.body.villageCity),
      taluka: safeText(req.body.taluka),
      district: safeText(req.body.district),
      state: safeText(req.body.state),
      pinCode: safeText(req.body.pinCode),
      completeAddress: safeText(req.body.completeAddress),
      educationLevel: safeText(req.body.educationLevel),
      currentClassYear: safeText(req.body.currentClassYear),
      branchStream: safeText(req.body.branchStream),
      schoolCollegeName: safeText(req.body.schoolCollegeName),
      boardUniversity: safeText(req.body.boardUniversity),
      passingYear: safeText(req.body.passingYear),
      currentAcademicStatus: safeText(req.body.currentAcademicStatus),
      studentInterests: req.body.studentInterests,
      guardianName: safeText(req.body.guardianName),
      guardianRelationship: safeText(req.body.guardianRelationship),
      guardianMobile: String(req.body.guardianMobile).replace(/\D/g, '').slice(-10),
      alternateContact: safeText(req.body.alternateContact).replace(/\D/g, '').slice(-10),
      sessionId: session._id,
      preferredExaminationDate: session.examinationDate,
      preferredTimeSlot: selectedSlot ? selectedSlot.id : '',
      examinationTime: selectedSlot?.time || '',
      venue: session.venue || DEFAULT_VENUE,
      consentInformationCorrect: true,
      consentTerms: true,
      consentPrivacy: true,
      consentCommunication: true,
      registrationDate: now.toISOString()
    });

    const amount = 9900;
    const order = manualPayment ? null : await razorpay.orders.create({
        amount,
        currency: 'INR',
        receipt: pendingRegistration.applicationNumber,
        notes: {
          applicationNumber: pendingRegistration.applicationNumber,
          registrationId: pendingRegistration._id
        }
      });

    if (order) {
      await SkillTestRegistration.findByIdAndUpdate(pendingRegistration._id, { razorpayOrderId: order.id });
    }
    await SkillTestSession.findByIdAndUpdate(session._id, {
      registeredCount: (session.registeredCount || 0) + 1,
      timeSlots: slots.map(slot => slot.id === selectedSlot?.id
        ? { ...slot, registeredCount: (slot.registeredCount || 0) + 1 }
        : slot)
    });
    await SkillTestPayment.create({
      registrationId: pendingRegistration._id,
      applicationNumber,
      razorpayOrderId: order?.id || '',
      paymentMethod: manualPayment ? 'RAZORPAY_ME' : 'RAZORPAY_CHECKOUT',
      manualPaymentUrl: manualPayment ? 'https://razorpay.me/@nkskilledge' : '',
      status: 'PENDING',
      amount,
      currency: 'INR',
      reconciliationStatus: manualPayment ? 'MANUAL_REVIEW_REQUIRED' : 'UNVERIFIED',
      createdAt: now.toISOString()
    });
    await audit(
      manualPayment ? 'skill_test.registration.manual_payment_pending' : 'skill_test.registration.pending',
      null,
      { registrationId: pendingRegistration._id, applicationNumber }
    );

    res.status(201).json({
      success: true,
      manualPayment,
      ...(manualPayment ? { paymentUrl: 'https://razorpay.me/@nkskilledge' } : { keyId: process.env.RAZORPAY_KEY_ID }),
      amount,
      currency: 'INR',
      ...(order ? { orderId: order.id } : {}),
      registrationId: pendingRegistration._id,
      applicationNumber
    });
  } catch (error) {
    console.error('Skill test registration error:', error);
    res.status(500).json({ success: false, message: 'Unable to create registration.' });
  }
};

async function confirmPayment(registration, payment, source) {
  const lookupToken = crypto.randomBytes(32).toString('hex');
  if (registration.status === 'PAID' && registration.hallTicketId) {
    return SkillTestRegistration.findByIdAndUpdate(registration._id, {
      lookupToken,
      lookupTokenExpiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    });
  }

  let updated = await SkillTestRegistration.findByIdAndUpdate(registration._id, {
    status: 'PAID',
    paymentStatus: 'PAID',
    publicRegistrationId: registration.publicRegistrationId || registrationId(),
    paidAt: payment?.paidAt || new Date().toISOString(),
    lookupToken,
    lookupTokenExpiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString()
  });

  const hall = await HallTicket.findOne({ registrationId: registration._id });
  if (hall) return updated;

  const ticketNumber = hallTicketNumber();
  const verifyToken = crypto.randomBytes(24).toString('hex');
  const ticket = await HallTicket.create({
    registrationId: registration._id,
    publicRegistrationId: updated.publicRegistrationId,
    hallTicketNumber: ticketNumber,
    applicationNumber: updated.applicationNumber,
    status: 'ACTIVE',
    verificationToken: verifyToken,
    generatedAt: new Date().toISOString(),
    revokedAt: null
  });

  updated = await SkillTestRegistration.findByIdAndUpdate(registration._id, {
    hallTicketId: ticket._id,
    hallTicketNumber: ticketNumber
  });
  const paymentUpdates = {
    status: 'SUCCESS',
    reconciliationStatus: source === 'manual_admin' ? 'ADMIN_VERIFIED' : 'VERIFIED',
    verifiedAt: new Date().toISOString(),
    verifiedSource: source
  };
  if (payment.paymentRecordId) {
    await SkillTestPayment.findByIdAndUpdate(payment.paymentRecordId, paymentUpdates);
  } else if (payment.razorpayOrderId) {
    await SkillTestPayment.findOneAndUpdate({ razorpayOrderId: payment.razorpayOrderId }, paymentUpdates, { upsert: false });
  }
  await audit('skill_test.payment.verified', null, { registrationId: registration._id, source, hallTicketNumber: ticketNumber });
  return updated;
}

exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, registrationId } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !registrationId) {
      return res.status(400).json({ success: false, message: 'Incomplete payment verification details.' });
    }

    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    if (!/^[a-f\d]{64}$/i.test(razorpay_signature) ||
      !crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(razorpay_signature, 'hex'))) {
      return res.status(400).json({ success: false, message: 'Payment signature verification failed.' });
    }

    const registration = await SkillTestRegistration.findById(registrationId);
    if (!registration || registration.razorpayOrderId !== razorpay_order_id) {
      return res.status(404).json({ success: false, message: 'Registration or payment not found.' });
    }

    const razorpay = razorpayClient();
    if (!razorpay) return res.status(503).json({ success: false, message: 'Razorpay is not configured.' });
    const payment = await razorpay.payments.fetch(razorpay_payment_id);
    if (payment.order_id !== razorpay_order_id || payment.amount !== 9900 || payment.currency !== 'INR' || payment.status !== 'captured') {
      return res.status(400).json({ success: false, message: 'Payment is not captured successfully.' });
    }

    await SkillTestPayment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        status: 'SUCCESS',
        paidAt: new Date().toISOString(),
        reconciliationStatus: 'VERIFIED'
      }
    );

    const confirmed = await confirmPayment(registration, {
      razorpayOrderId: razorpay_order_id,
      paidAt: new Date().toISOString()
    }, 'checkout');

    res.json({
      success: true,
      lookupToken: confirmed.lookupToken,
      registration: {
        _id: confirmed._id,
        publicRegistrationId: confirmed.publicRegistrationId,
        applicationNumber: confirmed.applicationNumber,
        hallTicketNumber: confirmed.hallTicketNumber,
        studentFullName: confirmed.studentFullName,
        examinationDate: confirmed.preferredExaminationDate,
        examinationTime: confirmed.examinationTime,
        venue: confirmed.venue || DEFAULT_VENUE,
        paymentStatus: confirmed.paymentStatus
      }
    });
  } catch (error) {
    console.error('Skill test payment verification error:', error);
    res.status(500).json({ success: false, message: 'Unable to verify payment.' });
  }
};

exports.webhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!signature || !secret) return res.status(400).json({ success: false, message: 'Webhook verification unavailable.' });
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    if (signature.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const payload = JSON.parse(rawBody.toString('utf8'));
    const event = payload.event;
    const paymentEntity = payload.payload?.payment?.entity;
    if (event === 'payment.captured' && paymentEntity) {
      const orderId = paymentEntity.order_id;
      const payment = await SkillTestPayment.findOne({ razorpayOrderId: orderId });
      if (payment) {
        await SkillTestPayment.findByIdAndUpdate(payment._id, {
          razorpayPaymentId: paymentEntity.id,
          status: 'SUCCESS',
          paidAt: new Date(paymentEntity.created_at * 1000).toISOString(),
          reconciliationStatus: 'VERIFIED',
          verifiedSource: 'webhook'
        });
        const registration = await SkillTestRegistration.findById(payment.registrationId);
        if (registration) await confirmPayment(registration, { razorpayOrderId: orderId, paidAt: new Date().toISOString() }, 'webhook');
      }
    } else if (event === 'payment.failed' && paymentEntity) {
      const orderId = paymentEntity.order_id;
      await SkillTestPayment.findOneAndUpdate(
        { razorpayOrderId: orderId },
        { razorpayPaymentId: paymentEntity.id, status: 'FAILED', reconciliationStatus: 'VERIFIED', failedAt: new Date().toISOString() },
        { upsert: false }
      );
      await SkillTestRegistration.findOneAndUpdate(
        { razorpayOrderId: orderId },
        { paymentStatus: 'FAILED', status: 'FAILED' },
        { upsert: false }
      );
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Skill test webhook error:', error);
    res.status(400).json({ success: false, message: 'Webhook processing failed.' });
  }
};

exports.requestOtp = async (req, res) => {
  try {
    const publicRegistrationId = safeText(req.body.registrationId).toUpperCase();
    const mobile = String(req.body.mobile || '').replace(/\D/g, '').slice(-10);
    const registration = await SkillTestRegistration.findOne({ publicRegistrationId });
    if (!registration || registration.studentMobile !== mobile) {
      return res.status(404).json({ success: false, message: 'Registration details could not be found.' });
    }
    if (registration.paymentStatus !== 'PAID') {
      return res.status(400).json({ success: false, message: 'Your registration/payment is not yet confirmed. Please complete or verify your payment.' });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    await SkillTestRegistration.findByIdAndUpdate(registration._id, {
      lookupOtpHash: otpHash,
      lookupOtpExpiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString()
    });

    let delivered = false;
    if (process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.OTP_WHATSAPP_TEMPLATE_NAME) {
      try {
        await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_API_VERSION || 'v22.0'}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: `91${mobile}`,
            type: 'template',
            template: {
              name: process.env.OTP_WHATSAPP_TEMPLATE_NAME,
              language: { code: process.env.OTP_WHATSAPP_TEMPLATE_LANGUAGE || 'en' },
              components: [{ type: 'body', parameters: [{ type: 'text', text: otp }, { type: 'text', text: '10' }] }]
            }
          })
        });
        delivered = true;
      } catch (error) {
        console.error('OTP WhatsApp delivery failed:', error.message);
      }
    }

    res.json({
      success: true,
      message: delivered ? 'OTP sent to the registered mobile number.' : 'OTP delivery is not configured.',
      ...(config.NODE_ENV !== 'production' && !delivered ? { developmentOtp: otp } : {})
    });
  } catch (error) {
    console.error('Skill test OTP request error:', error);
    res.status(500).json({ success: false, message: 'Unable to send OTP.' });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const publicRegistrationId = safeText(req.body.registrationId).toUpperCase();
    const mobile = String(req.body.mobile || '').replace(/\D/g, '').slice(-10);
    const otp = safeText(req.body.otp);
    const registration = await SkillTestRegistration.findOne({ publicRegistrationId, studentMobile: mobile });
    if (!registration || !registration.lookupOtpHash || !registration.lookupOtpExpiresAt) {
      return res.status(400).json({ success: false, message: 'OTP verification failed.' });
    }
    if (new Date(registration.lookupOtpExpiresAt).getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: 'OTP has expired.' });
    }
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    if (otpHash !== registration.lookupOtpHash) return res.status(400).json({ success: false, message: 'Invalid OTP.' });

    const lookupToken = crypto.randomBytes(32).toString('hex');
    await SkillTestRegistration.findByIdAndUpdate(registration._id, {
      lookupToken,
      lookupTokenExpiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      lookupOtpHash: null,
      lookupOtpExpiresAt: null
    });
    res.json({
      success: true,
      lookupToken,
      registration: {
        internalId: registration._id,
        studentName: registration.studentFullName,
        publicRegistrationId: registration.publicRegistrationId,
        hallTicketNumber: registration.hallTicketNumber,
        examinationDate: registration.preferredExaminationDate,
        examinationTime: registration.examinationTime,
        examinationMode: 'OFFLINE',
        venue: registration.venue || DEFAULT_VENUE,
        paymentStatus: registration.paymentStatus
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to verify OTP.' });
  }
};

exports.lookup = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const token = req.headers['x-hall-ticket-token'];
    const registration = await SkillTestRegistration.findById(registrationId);
    if (!registration || registration.lookupToken !== token || new Date(registration.lookupTokenExpiresAt).getTime() < Date.now()) {
      return res.status(404).json({ success: false, message: 'Hall Ticket could not be found.' });
    }
    res.json({
      success: true,
      registration: {
        studentName: registration.studentFullName,
        publicRegistrationId: registration.publicRegistrationId,
        hallTicketNumber: registration.hallTicketNumber,
        examinationDate: registration.preferredExaminationDate,
        examinationTime: registration.examinationTime,
        examinationMode: 'OFFLINE',
        venue: registration.venue || DEFAULT_VENUE,
        paymentStatus: registration.paymentStatus
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to retrieve Hall Ticket.' });
  }
};

exports.downloadTicket = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const token = req.headers['x-hall-ticket-token'];
    const registration = await SkillTestRegistration.findById(registrationId);
    if (!registration || registration.lookupToken !== token || new Date(registration.lookupTokenExpiresAt).getTime() < Date.now()) {
      return res.status(404).json({ success: false, message: 'Hall Ticket could not be found.' });
    }
    if (registration.paymentStatus !== 'PAID' || !registration.hallTicketId) {
      return res.status(400).json({ success: false, message: 'Hall Ticket is not available for unpaid registration.' });
    }
    const ticket = await HallTicket.findById(registration.hallTicketId);
    if (!ticket || ticket.status !== 'ACTIVE') return res.status(410).json({ success: false, message: 'Hall Ticket is no longer valid.' });

    const verificationUrl = `${req.protocol}://${req.get('host')}/verify-hall-ticket/${ticket.hallTicketNumber}`;
    const qrData = await QRCode.toDataURL(verificationUrl);
    const venue = registration.venue || DEFAULT_VENUE;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${ticket.hallTicketNumber}.pdf"`);
    const pdf = new PDFDocument({ size: 'A4', margin: 36 });
    pdf.pipe(res);
    pdf.font('Helvetica-Bold').fontSize(20).text('NKSKILLEDGE Pvt. Ltd.', { align: 'center' });
    pdf.fontSize(10).text('SHAPING SKILLS, BUILDING FUTURES', { align: 'center' });
    pdf.moveDown(0.5);
    pdf.fontSize(16).text('SKILL ASSESSMENT TEST - HALL TICKET', { align: 'center' });
    pdf.moveDown();

    if (registration.studentPhoto) {
      try {
        const base64 = registration.studentPhoto.split(',')[1];
        pdf.image(Buffer.from(base64, 'base64'), 470, 105, { width: 88, height: 100, fit: [88, 100] });
      } catch (error) {}
    }

    const details = [
      ['Student Name', registration.studentFullName],
      ["Father's Name", registration.fatherName],
      ['Registration ID', registration.publicRegistrationId],
      ['Hall Ticket Number', ticket.hallTicketNumber],
      ['Application Number', registration.applicationNumber],
      ['Date of Birth', registration.dateOfBirth],
      ['Gender', registration.gender],
      ['Mobile Number', maskPhone(registration.studentMobile)],
      ['Email', maskEmail(registration.emailAddress)],
      ['Education Level', registration.educationLevel],
      ['Current Class / Year', registration.currentClassYear],
      ['Branch / Stream', registration.branchStream],
      ['School / College', registration.schoolCollegeName],
      ['District', registration.district],
      ['Registration Date', new Date(registration.registrationDate).toLocaleDateString('en-IN')],
      ['Payment Status', 'PAID']
    ];
    pdf.fontSize(11).font('Helvetica');
    details.forEach(([label, value]) => pdf.text(`${label}: ${value || '-'}`));

    pdf.moveDown();
    pdf.font('Helvetica-Bold').text('Examination Details');
    pdf.font('Helvetica').text(`Date: ${registration.preferredExaminationDate}`);
    pdf.text(`Time: ${registration.examinationTime || 'As assigned'}`);
    pdf.text('Mode: OFFLINE');
    pdf.text(`Venue: ${venue.name || DEFAULT_VENUE.name}`);
    pdf.text(venue.address || DEFAULT_VENUE.address);
    pdf.text(`${venue.district || DEFAULT_VENUE.district}, ${venue.state || DEFAULT_VENUE.state} - ${venue.pinCode || DEFAULT_VENUE.pinCode}`);
    pdf.text(`${venue.country || DEFAULT_VENUE.country}`);

    const qr = qrData.replace(/^data:image\/png;base64,/, '');
    pdf.image(Buffer.from(qr, 'base64'), 470, 620, { width: 88, height: 88 });

    pdf.moveDown();
    pdf.font('Helvetica-Bold').text('Examination Instructions');
    pdf.font('Helvetica').list([
      'Bring your Hall Ticket to the examination centre.',
      'Carry a valid student identity card.',
      'Reach the examination centre at least 15-30 minutes before the examination.',
      'Keep your Registration ID safe.',
      'Follow all examination instructions.',
      'Hall Ticket is valid only for the assigned examination session.'
    ], { indent: 12 });
    pdf.end();
  } catch (error) {
    console.error('Hall Ticket PDF error:', error);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Unable to generate Hall Ticket.' });
  }
};

exports.verifyHallTicket = async (req, res) => {
  try {
    const { hallTicketNumber } = req.params;
    const ticket = await HallTicket.findOne({ hallTicketNumber });
    if (!ticket) return res.status(404).json({ success: false, message: 'Hall Ticket not found.' });
    const registration = await SkillTestRegistration.findById(ticket.registrationId);
    if (!registration) return res.status(404).json({ success: false, message: 'Hall Ticket not found.' });
    await HallTicketVerification.create({
      hallTicketId: ticket._id,
      verifiedAt: new Date().toISOString(),
      ipAddress: req.ip,
      result: ticket.status === 'ACTIVE' ? 'VALID' : 'INVALID'
    });
    res.json({
      success: true,
      verification: {
        valid: ticket.status === 'ACTIVE',
        maskedStudentName: `${safeText(registration.studentFullName).split(/\s+/)[0]} ***`,
        examinationDate: registration.preferredExaminationDate,
        status: ticket.status
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to verify Hall Ticket.' });
  }
};

exports.adminListSessions = async (req, res) => {
  try {
    const sessions = await SkillTestSession.find({});
    res.json({ success: true, sessions });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to load examination sessions.' });
  }
};

exports.adminCreateSession = async (req, res) => {
  try {
    const body = req.body;
    if (!safeText(body.title) || !safeText(body.examinationDate)) {
      return res.status(400).json({ success: false, message: 'Session title and examination date are required.' });
    }
    const session = await SkillTestSession.create({
      title: safeText(body.title),
      examinationDate: safeText(body.examinationDate),
      timeSlots: Array.isArray(body.timeSlots) ? body.timeSlots : [],
      capacity: Number(body.capacity || 0),
      registeredCount: 0,
      registrationFee: Number(body.registrationFee || 99),
      registrationOpenDate: safeText(body.registrationOpenDate),
      registrationCloseDate: safeText(body.registrationCloseDate),
      examinationMode: 'OFFLINE',
      eligibility: safeText(body.eligibility),
      venue: body.venue || DEFAULT_VENUE,
      status: body.status || 'active'
    });
    await audit('skill_test.session.created', req.user._id, { sessionId: session._id });
    res.status(201).json({ success: true, session });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to create examination session.' });
  }
};

exports.adminUpdateSession = async (req, res) => {
  try {
    const session = await SkillTestSession.findByIdAndUpdate(req.params.id, {
      ...req.body,
      updatedAt: new Date().toISOString()
    });
    if (!session) return res.status(404).json({ success: false, message: 'Examination session not found.' });
    await audit('skill_test.session.updated', req.user._id, { sessionId: session._id });
    res.json({ success: true, session });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to update examination session.' });
  }
};

exports.adminListRegistrations = async (req, res) => {
  try {
    const registrations = await SkillTestRegistration.find({});
    const payments = await SkillTestPayment.find({});
    const tickets = await HallTicket.find({});
    res.json({ success: true, registrations, payments, tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to load Skill Test registrations.' });
  }
};

exports.adminReconcileManualPayment = async (req, res) => {
  try {
    const registration = await SkillTestRegistration.findById(req.params.registrationId);
    if (!registration) return res.status(404).json({ success: false, message: 'Registration not found.' });
    if (registration.paymentStatus === 'PAID' && registration.hallTicketId) {
      return res.json({ success: true, registrationId: registration._id, hallTicketNumber: registration.hallTicketNumber });
    }

    const paymentId = safeText(req.body.razorpayPaymentId);
    if (!/^pay_[a-zA-Z0-9]+$/.test(paymentId) || req.body.confirmedByAdmin !== true) {
      return res.status(400).json({ success: false, message: 'Enter the Razorpay Payment ID and confirm that the captured ₹99 payment was independently verified.' });
    }

    const paymentRecord = await SkillTestPayment.findOne({ registrationId: registration._id });
    if (!paymentRecord || paymentRecord.paymentMethod !== 'RAZORPAY_ME' || paymentRecord.status !== 'PENDING') {
      return res.status(409).json({ success: false, message: 'This registration is not awaiting manual Razorpay.me reconciliation.' });
    }
    const usedPayment = await SkillTestPayment.findOne({ razorpayPaymentId: paymentId });
    if (usedPayment) return res.status(409).json({ success: false, message: 'This Razorpay Payment ID has already been reconciled.' });

    const updatedPayment = await SkillTestPayment.findByIdAndUpdate(paymentRecord._id, {
      razorpayPaymentId: paymentId,
      reconciliationStatus: 'ADMIN_VERIFIED',
      verifiedBy: req.user._id,
      verifiedAt: new Date().toISOString(),
      verifiedSource: 'manual_admin'
    });
    const confirmed = await confirmPayment(registration, {
      paymentRecordId: updatedPayment._id,
      paidAt: new Date().toISOString()
    }, 'manual_admin');
    await audit('skill_test.manual_payment.admin_verified', req.user._id, {
      registrationId: registration._id,
      paymentRecordId: paymentRecord._id,
      razorpayPaymentId: paymentId
    });
    res.json({
      success: true,
      registrationId: confirmed._id,
      publicRegistrationId: confirmed.publicRegistrationId,
      hallTicketNumber: confirmed.hallTicketNumber
    });
  } catch (error) {
    console.error('Manual Razorpay payment reconciliation error:', error);
    res.status(500).json({ success: false, message: 'Unable to reconcile manual payment.' });
  }
};

exports.adminGetStats = async (req, res) => {
  try {
    const registrations = await SkillTestRegistration.find({});
    const payments = await SkillTestPayment.find({});
    const tickets = await HallTicket.find({});
    const sessions = await SkillTestSession.find({});
    res.json({
      success: true,
      stats: {
        totalRegistrations: registrations.length,
        successfulPayments: payments.filter(payment => payment.status === 'SUCCESS').length,
        pendingPayments: payments.filter(payment => payment.status === 'PENDING').length,
        failedPayments: payments.filter(payment => payment.status === 'FAILED').length,
        hallTicketsGenerated: tickets.filter(ticket => ticket.status === 'ACTIVE').length,
        totalRevenue: payments.filter(payment => payment.status === 'SUCCESS').reduce((sum, payment) => sum + Number(payment.amount || 0), 0) / 100,
        upcomingSessions: sessions.filter(session => session.examinationDate && new Date(session.examinationDate) >= new Date()).length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to load Skill Test statistics.' });
  }
};

exports.adminRevokeTicket = async (req, res) => {
  try {
    const ticket = await HallTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Hall Ticket not found.' });
    const updated = await HallTicket.findByIdAndUpdate(ticket._id, {
      status: 'REVOKED',
      revokedAt: new Date().toISOString(),
      revokedBy: req.user._id
    });
    await audit('skill_test.hall_ticket.revoked', req.user._id, { hallTicketId: ticket._id });
    res.json({ success: true, ticket: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to revoke Hall Ticket.' });
  }
};

exports.adminRegenerateTicket = async (req, res) => {
  try {
    const registration = await SkillTestRegistration.findById(req.params.registrationId);
    if (!registration || registration.paymentStatus !== 'PAID') {
      return res.status(400).json({ success: false, message: 'Hall Ticket cannot be generated for unpaid registration.' });
    }
    let ticket = await HallTicket.findOne({ registrationId: registration._id });
    if (ticket) {
      ticket = await HallTicket.findByIdAndUpdate(ticket._id, {
        status: 'ACTIVE',
        regeneratedAt: new Date().toISOString(),
        revokedAt: null,
        regeneratedBy: req.user._id
      });
    } else {
      ticket = await HallTicket.create({
        registrationId: registration._id,
        publicRegistrationId: registration.publicRegistrationId,
        hallTicketNumber: hallTicketNumber(),
        applicationNumber: registration.applicationNumber,
        status: 'ACTIVE',
        generatedAt: new Date().toISOString()
      });
      await SkillTestRegistration.findByIdAndUpdate(registration._id, {
        hallTicketId: ticket._id,
        hallTicketNumber: ticket.hallTicketNumber
      });
    }
    await audit('skill_test.hall_ticket.regenerated', req.user._id, { registrationId: registration._id });
    res.json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to regenerate Hall Ticket.' });
  }
};
