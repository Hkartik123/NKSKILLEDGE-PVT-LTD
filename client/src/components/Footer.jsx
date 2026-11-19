import React from 'react';
import { 
  MapPin, Phone, Mail, MessageSquare, ShieldCheck, 
  ExternalLink, ChevronRight, Award 
} from 'lucide-react';
import { OFFICIAL_EMAIL, OFFICIAL_EMAIL_LINK, OFFICIAL_SOCIAL_LINKS } from '../constants/companyLinks.jsx';

export default function Footer({ siteSettings, branches = [], onOpenRegister }) {
  const stats = siteSettings?.stats || {
    studentsTrained: '200+',
    studentsPlaced: '50+',
    activeProjects: '15+',
    happyClients: '30+'
  };

  const phones = siteSettings?.phones || ['7498784109', '9356049629'];
  const logoUrl = '/nkskilledge-logo.png';
  const originalBrandLine = 'One Company — Many Solutions — Unlimited Possibilities';
  const savedBrandLine = siteSettings?.brandLine;
  const brandLine = savedBrandLine && savedBrandLine !== originalBrandLine
    ? savedBrandLine
    : `${originalBrandLine}.`;

  // Fallback branches if not yet fetched from API
  const displayBranches = branches || [];

  return (
    <footer className="footer-root">
      {/* Brand Line Ribbon */}
      <div className="brand-line-banner">
        <span>{brandLine}</span>
      </div>

      {/* Top Banner / Dynamic Stats Ribbon */}
      <div className="footer-stats-bar">
        <div className="container stats-bar-grid">
          <div className="stats-bar-item">
            <span className="stats-num">{stats.studentsTrained}</span>
            <span className="stats-lbl">Engineers & Trainees Shaped</span>
          </div>
          <div className="stats-bar-item">
            <span className="stats-num">{stats.studentsPlaced}</span>
            <span className="stats-lbl">Industry Placements</span>
          </div>
          <div className="stats-bar-item">
            <span className="stats-num">{stats.activeProjects}</span>
            <span className="stats-lbl">Active Client Deployments</span>
          </div>
          <div className="stats-bar-item">
            <span className="stats-num">{stats.happyClients}</span>
            <span className="stats-lbl">Corporate & MSME Partners</span>
          </div>
        </div>
      </div>

      <div className="container footer-main-content">
        <div className="footer-columns-grid">
          {/* Column 1: Company Profile */}
          <div className="footer-col brand-col">
            <div className="brand-logo" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img
                src={logoUrl} 
                alt="NKSKILLEDGE official logo"
                className="footer-logo-img"
                loading="lazy"
              />
              <div className="brand-text">
                <span className="brand-name" style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>NKSKILLEDGE Pvt. Ltd.</span>
                <span className="brand-tagline" style={{ fontSize: '0.72rem', color: 'var(--primary-hover)', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 }}>Shaping Skills, Building Futures</span>
              </div>
            </div>
            <p className="footer-description">
              Empowering students through practical training, industry exposure and real-world learning, while building modern digital solutions for businesses and startups.
            </p>
            
            <div className="footer-accreditations">
              <span className="cert-pill"><Award size={14} /> ISO 9001:2015</span>
              <span className="cert-pill"><ShieldCheck size={14} /> MSME Registered</span>
              <span className="cert-pill"><Award size={14} /> Govt Approved</span>
              <span className="cert-pill"><ShieldCheck size={14} /> GST Compliant</span>
            </div>
            <div className="footer-connect">
              <h4 className="footer-heading">Connect With Us</h4>
              <div className="footer-social-links">
                {OFFICIAL_SOCIAL_LINKS.map(({ label, url, Icon }) => (
                  <a
                    key={label}
                    className={`footer-social-icon footer-social-icon-${label.toLowerCase()}`}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit NKSKILLEDGE on ${label}`}
                    title={label}
                    data-tooltip={label}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </a>
                ))}
                <a
                  className="footer-social-icon footer-social-icon-email"
                  href={OFFICIAL_EMAIL_LINK}
                  aria-label={`Email NKSKILLEDGE at ${OFFICIAL_EMAIL}`}
                  title={`Email ${OFFICIAL_EMAIL}`}
                  data-tooltip="Email"
                >
                  <Mail size={16} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Training & Programs */}
          <div className="footer-col">
            <h4 className="footer-heading">Training Programs</h4>
            <ul className="footer-links-list">
              <li><a href="#programs"><ChevronRight size={13} /> Industrial Training</a></li>
              <li><a href="#programs"><ChevronRight size={13} /> Coding Classes (C/C++/Java/Python)</a></li>
              <li><a href="#programs"><ChevronRight size={13} /> Full Stack Web (MERN)</a></li>
              <li><a href="#programs"><ChevronRight size={13} /> Cyber Security Training</a></li>
              <li><a href="#programs"><ChevronRight size={13} /> Mobile App (Flutter)</a></li>
              <li><a href="#programs"><ChevronRight size={13} /> AI & Machine Learning</a></li>
              <li><a href="#programs"><ChevronRight size={13} /> Internet of Things (IoT)</a></li>
              <li><a href="#internships"><ChevronRight size={13} /> Semester Internships</a></li>
            </ul>
          </div>

          {/* Column 3: Business Services */}
          <div className="footer-col">
            <h4 className="footer-heading">Digital Services</h4>
            <ul className="footer-links-list">
              <li><a href="#services"><ChevronRight size={13} /> Software Development</a></li>
              <li><a href="#services"><ChevronRight size={13} /> Website Solutions</a></li>
              <li><a href="#services"><ChevronRight size={13} /> Digital Marketing</a></li>
              <li><a href="#services"><ChevronRight size={13} /> Graphic Designing</a></li>
              <li><a href="#services"><ChevronRight size={13} /> IT Support & Maintenance</a></li>
              <li><a href="#services"><ChevronRight size={13} /> Tech Consultancy</a></li>
              <li><a href="#projects"><ChevronRight size={13} /> Case Studies & Portfolios</a></li>
            </ul>
          </div>

          {/* Column 4: Quick Links */}
          <div className="footer-col">
            <h4 className="footer-heading">Resources</h4>
            <ul className="footer-links-list">
              <li><a href="#about"><ChevronRight size={13} /> About Company</a></li>
              <li><a href="#leadership"><ChevronRight size={13} /> Leadership Team</a></li>
              <li><a href="#success-stories"><ChevronRight size={13} /> Student Placements</a></li>
              <li><a href="#verify"><ChevronRight size={13} /> Verify Certificate</a></li>
              <li><a href="#events"><ChevronRight size={13} /> Workshops & Events</a></li>
              <li><a href="#careers"><ChevronRight size={13} /> Careers (We're Hiring)</a></li>
              <li><a href="#faqs"><ChevronRight size={13} /> Student FAQs</a></li>
            </ul>
          </div>

          {/* Column 5: All 3 Office Locations (Track 1 Requirement 5) */}
          <div className="footer-col contact-col">
            <h4 className="footer-heading">Our Office Locations</h4>
            <div className="footer-contact-items">
              {displayBranches.map((b) => (
                <div key={b._id} className={`footer-branch-item ${b.isMainBranch ? 'main-branch-highlight' : ''}`} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <MapPin size={15} className="text-cyan" />
                    <strong style={{ fontSize: '0.85rem', color: b.isMainBranch ? 'var(--primary-hover)' : 'var(--text-primary)' }}>
                      {b.name} {b.isMainBranch && '(Head Office)'}
                    </strong>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', lineHeight: '1.4' }}>
                    {b.address}
                  </span>
                  {b.phone && (
                    <a href={`tel:${b.phone.replace(/[^0-9]/g, '')}`} style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <Phone size={11} /> {b.phone}
                    </a>
                  )}
                </div>
              ))}

            </div>

            <div className="footer-whatsapp-cta" style={{ marginTop: '14px' }}>
              <a 
                href={`https://wa.me/91${phones[0]}?text=Hello%20NK%20SkillEdge,%20I%20would%20like%20to%20inquire%20about%20your%20programs.`}
                target="_blank" 
                rel="noreferrer" 
                className="btn btn-emerald btn-sm"
                style={{ width: '100%' }}
              >
                <MessageSquare size={16} />
                <span>WhatsApp Instant Inquiry</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Legal */}
        <div className="footer-bottom-bar">
          <div className="copyright-text">
            © {new Date().getFullYear()} <strong>NK SkillEdge Pvt. Ltd.</strong> All rights reserved. Registered under MSME & ISO Quality Framework.
          </div>
          <div className="legal-links">
            <a href="#legal">Privacy Policy</a>
            <span>•</span>
            <a href="#legal">Terms & Conditions</a>
            <span>•</span>
            <a href="#legal">Refund Policy</a>
            <span>•</span>
            <a href="#legal">Training Agreement</a>
          </div>
        </div>
      </div>

      <style>{`
        .footer-root {
          background: var(--bg-surface);
          border-top: 1px solid var(--border-subtle);
          position: relative;
        }
        .footer-logo-img {
          height: 64px;
          width: auto;
          max-width: 64px;
          object-fit: contain;
          padding: 3px;
          border-radius: 12px;
          background: #ffffff;
          box-shadow: 0 3px 14px rgba(0, 0, 0, 0.16);
        }
        .footer-stats-bar {
          background: rgba(22, 119, 255, 0.08);
          border-bottom: 1px solid var(--border-subtle);
          padding: 30px 0;
        }
        .stats-bar-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          text-align: center;
        }
        @media (max-width: 768px) {
          .stats-bar-grid { grid-template-columns: repeat(2, 1fr); gap: 24px; }
        }
        .stats-bar-item {
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .stats-num {
          font-family: var(--font-heading);
          font-size: 2rem;
          font-weight: 800;
          color: var(--primary-hover);
          line-height: 1.1;
        }
        .stats-lbl {
          font-size: 0.84rem;
          color: var(--text-muted);
          margin-top: 4px;
        }
        .footer-main-content {
          padding-top: 60px;
          padding-bottom: 30px;
        }
        .footer-columns-grid {
          display: grid;
          grid-template-columns: minmax(0, 2fr) repeat(3, minmax(0, 1.2fr)) minmax(0, 2fr);
          gap: clamp(18px, 3vw, 40px);
          margin-bottom: 50px;
        }
        @media (max-width: 1024px) {
          .footer-columns-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .footer-columns-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 32px;
          }
        }
        .footer-description {
          font-size: 0.92rem;
          color: var(--text-secondary);
          line-height: 1.6;
          margin-bottom: 20px;
        }
        .footer-accreditations {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .footer-connect {
          margin-top: 24px;
        }
        .footer-connect .footer-heading {
          margin-bottom: 13px;
        }
        .footer-social-links {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .footer-social-links a {
          width: 44px;
          height: 44px;
          padding: 0;
          position: relative;
          display: grid;
          place-items: center;
          border: 1px solid var(--border-subtle);
          border-radius: 14px;
          background: linear-gradient(145deg, rgba(22, 135, 255, 0.1), rgba(49, 213, 255, 0.035));
          color: var(--text-secondary);
          transition: transform 0.2s ease, border-color 0.2s ease, color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
        }
        .footer-social-links a:hover,
        .footer-social-links a:focus-visible {
          transform: translateY(-3px);
          border-color: var(--border-primary);
          background: rgba(22, 135, 255, 0.13);
          color: var(--primary-hover);
          box-shadow: 0 8px 20px rgba(22, 135, 255, 0.14);
        }
        .footer-social-links a:focus-visible {
          outline: 2px solid var(--primary-hover);
          outline-offset: 3px;
        }
        .footer-social-links a::after {
          content: attr(data-tooltip);
          position: absolute;
          z-index: 3;
          top: calc(100% + 7px);
          left: 50%;
          padding: 4px 7px;
          border: 1px solid var(--border-subtle);
          border-radius: 5px;
          background: var(--bg-card);
          color: var(--text-primary);
          font-size: 0.66rem;
          line-height: 1.2;
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          transform: translate(-50%, -3px);
          transition: opacity 0.16s ease, transform 0.16s ease;
        }
        .footer-social-links a:hover::after,
        .footer-social-links a:focus-visible::after {
          opacity: 1;
          transform: translate(-50%, 0);
        }
        .footer-social-links a svg {
          flex: 0 0 auto;
          color: currentColor;
        }
        .cert-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.76rem;
          font-weight: 600;
          color: var(--text-light);
          background: rgba(255, 255, 255, 0.05);
          padding: 4px 10px;
          border-radius: var(--radius-sm);
          border: 1px solid var(--border-subtle);
        }
        .footer-heading {
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 20px;
          position: relative;
          padding-bottom: 8px;
        }
        .footer-heading::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 32px;
          height: 2px;
          background: var(--primary);
        }
        .footer-links-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .footer-links-list a {
          color: var(--text-secondary);
          font-size: 0.9rem;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s ease;
        }
        .footer-links-list a:hover {
          color: var(--primary-hover);
          transform: translateX(4px);
        }
        .footer-contact-items {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-bottom: 20px;
        }
        .contact-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          font-size: 0.9rem;
          color: var(--text-secondary);
        }
        .contact-icon {
          color: var(--primary);
          flex-shrink: 0;
          margin-top: 3px;
        }
        .phone-group {
          display: flex;
          flex-direction: column;
        }
        .phone-group a:hover, .contact-item a:hover {
          color: var(--primary-hover);
        }
        .footer-bottom-bar {
          border-top: 1px solid var(--border-subtle);
          padding-top: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.85rem;
          color: var(--text-muted);
          flex-wrap: wrap;
          gap: 16px;
        }
        .legal-links {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .legal-links a:hover {
          color: var(--text-light);
        }
      `}</style>
    </footer>
  );
}
