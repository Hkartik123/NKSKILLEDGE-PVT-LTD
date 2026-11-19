import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, BookOpen, Briefcase, CheckCircle2, Code2,
  Compass, Cpu, GraduationCap, Laptop, Lightbulb, Mail, MapPin, Megaphone,
  MessageSquare, Rocket, ShieldCheck, Smartphone, Sparkles
} from 'lucide-react';
import { OFFICIAL_EMAIL, OFFICIAL_EMAIL_LINK, OFFICIAL_SOCIAL_LINKS } from '../constants/companyLinks.jsx';
import './PremiumHome.css';

const verticals = [
  {
    number: '01',
    title: 'Technology',
    description: 'Digital solutions built for modern businesses.',
    icon: Code2,
    services: ['Web development', 'Mobile apps', 'AI solutions', 'Custom software', 'Digital marketing']
  },
  {
    number: '02',
    title: 'Skill development',
    description: 'Practical learning designed for real-world careers.',
    icon: GraduationCap,
    services: ['Internships', 'Industrial training', 'Workshops', 'Live projects', 'Technical programs']
  },
  {
    number: '03',
    title: 'Career & consultancy',
    description: 'Guidance that connects skills with opportunities.',
    icon: Compass,
    services: ['Career guidance', 'Placement support', 'Technical consultancy', 'Startup support']
  }
];

const offerings = [
  { title: 'Web development', description: 'Thoughtful websites and web platforms for growing teams.', icon: Code2 },
  { title: 'App development', description: 'Mobile experiences that make useful ideas accessible.', icon: Smartphone },
  { title: 'AI solutions', description: 'Practical ways to bring intelligent tools into your workflow.', icon: Cpu },
  { title: 'Cyber security', description: 'Build safer digital products and security awareness.', icon: ShieldCheck },
  { title: 'Digital marketing', description: 'Reach the right people with clear digital communication.', icon: Megaphone },
  { title: 'Industrial training', description: 'Hands-on technical learning shaped around real work.', icon: Laptop },
  { title: 'Internships', description: 'Build experience through guided, practical projects.', icon: BookOpen },
  { title: 'Technical consultancy', description: 'Get a clearer path from business need to technology.', icon: Briefcase }
];

const journeyStages = [
  { title: 'Learn', detail: 'Build a strong foundation.', icon: BookOpen },
  { title: 'Build', detail: 'Put ideas into practice.', icon: Code2 },
  { title: 'Launch', detail: 'Share your work with the world.', icon: Rocket },
  { title: 'Grow', detail: 'Keep moving forward.', icon: Lightbulb }
];

const IMAGE_FALLBACK = '/nkskilledge-media-placeholder.svg';
const FOUNDER_IMAGE = '/founder-kartik-mendhe.jpeg';

export default function PremiumHome({
  siteSettings,
  services = [],
  projects = [],
  onOpenRegister,
  onOpenQuote
}) {
  const rootRef = useRef(null);
  const [leadForm, setLeadForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    userType: 'Business',
    serviceOrCourse: 'Project enquiry',
    message: '',
    city: siteSettings?.city || 'Sakoli'
  });
  const [leadStatus, setLeadStatus] = useState('idle');
  const [leadError, setLeadError] = useState('');

  useEffect(() => {
    const revealItems = rootRef.current?.querySelectorAll('[data-reveal]');
    if (!revealItems?.length) return undefined;

    const revealAll = () => revealItems.forEach((item) => item.classList.add('is-visible'));
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      revealAll();
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  const phone = siteSettings?.phones?.[0] || '7498784109';

  const handleLeadSubmit = async (event) => {
    event.preventDefault();
    setLeadStatus('sending');
    setLeadError('');

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadForm)
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'We could not send your message. Please try again.');
      }

      setLeadStatus('sent');
      setLeadForm({
        fullName: '',
        email: '',
        phone: '',
        userType: 'Business',
        serviceOrCourse: 'Project enquiry',
        message: '',
        city: siteSettings?.city || 'Sakoli'
      });
    } catch (error) {
      setLeadError(error.message || 'We could not send your message. Please try again.');
      setLeadStatus('idle');
    }
  };

  const serviceDescription = (offer) => {
    const existing = services.find((service) => (
      service.title?.toLowerCase().includes(offer.title.split(' ')[0].toLowerCase())
    ));
    return existing?.shortDescription || offer.description;
  };

  return (
    <div className="premium-home" id="home" ref={rootRef}>
      <section className="premium-hero" aria-labelledby="premium-hero-title">
        <div className="premium-hero-grid" aria-hidden="true" />
        <div className="premium-hero-glow premium-hero-glow-one" aria-hidden="true" />
        <div className="premium-hero-glow premium-hero-glow-two" aria-hidden="true" />
        <div className="container premium-hero-layout">
          <div className="premium-hero-copy">
            <div className="premium-eyebrow premium-hero-eyebrow" data-reveal>
              <Sparkles size={14} />
              <span>Technology <i /> Skills <i /> Opportunities</span>
            </div>
            <h1 id="premium-hero-title" data-reveal style={{ '--reveal-delay': '90ms' }}>
              <span className="premium-hero-line">Building technology.</span>
              <span>Empowering skills.</span>
              <span className="premium-hero-line">Creating opportunities.</span>
            </h1>
            <p className="premium-hero-description" data-reveal style={{ '--reveal-delay': '170ms' }}>
              NKSKILLEDGE builds digital solutions, develops industry-ready talent, and connects people with technology-driven opportunities.
            </p>
            <div className="premium-hero-actions" data-reveal style={{ '--reveal-delay': '250ms' }}>
              <a className="premium-button premium-button-primary" href="#services">
                Explore solutions <ArrowRight size={17} />
              </a>
              <button className="premium-button premium-button-quiet" type="button" onClick={() => onOpenRegister(null)}>
                Start your journey <ArrowUpRight size={17} />
              </button>
            </div>
            <div className="premium-hero-note" data-reveal style={{ '--reveal-delay': '320ms' }}>
              <span className="premium-note-rule" />
              <span>Shaping Skills, Building Futures.</span>
            </div>
          </div>

          <div className="premium-ecosystem" data-reveal style={{ '--reveal-delay': '180ms' }} role="img" aria-label="Technology, learning and careers connected through NKSKILLEDGE">
            <div className="premium-ecosystem-orbit premium-orbit-outer" aria-hidden="true" />
            <div className="premium-ecosystem-orbit premium-orbit-inner" aria-hidden="true" />
            <svg className="premium-ecosystem-lines" viewBox="0 0 520 520" aria-hidden="true">
              <line x1="260" y1="260" x2="260" y2="78" />
              <line x1="260" y1="260" x2="435" y2="260" />
              <line x1="260" y1="260" x2="260" y2="442" />
              <line x1="260" y1="260" x2="85" y2="260" />
              <circle cx="260" cy="78" r="3" />
              <circle cx="435" cy="260" r="3" />
              <circle cx="260" cy="442" r="3" />
              <circle cx="85" cy="260" r="3" />
            </svg>
            <div className="premium-ecosystem-center">
              <img
                className="premium-ecosystem-logo"
                src="/nkskilledge-logo.png"
                alt="NKSKILLEDGE Pvt. Ltd. official logo"
                width={128}
                height={128}
              />
              <small>Ideas into impact</small>
            </div>
            <div className="premium-ecosystem-node premium-node-ai"><Cpu size={17} /><span>AI & technology</span></div>
            <div className="premium-ecosystem-node premium-node-career"><Briefcase size={17} /><span>Career</span></div>
            <div className="premium-ecosystem-node premium-node-learn"><GraduationCap size={17} /><span>Skills</span></div>
            <div className="premium-ecosystem-node premium-node-digital"><Laptop size={17} /><span>Digital solutions</span></div>
            <span className="premium-orbit-dot premium-dot-one" aria-hidden="true" />
            <span className="premium-orbit-dot premium-dot-two" aria-hidden="true" />
          </div>
        </div>
        <div className="premium-hero-bottom">
          <div className="container premium-hero-bottom-inner">
            <span>Technology company</span><i />
            <span>Practical skill development</span><i />
            <span>Career & business support</span>
          </div>
        </div>
      </section>

      <section className="premium-section premium-verticals" id="what-we-do">
        <div className="container">
          <div className="premium-section-heading" data-reveal>
            <span className="premium-kicker">One connected ecosystem</span>
            <h2>More than training.<br /><span>A partner for what comes next.</span></h2>
            <p>Technology, practical learning and career support—connected around real-world goals.</p>
          </div>
          <div className="premium-vertical-grid">
            {verticals.map((vertical, index) => {
              const Icon = vertical.icon;
              return (
                <article className="premium-vertical-card" data-reveal key={vertical.number} style={{ '--reveal-delay': `${index * 90}ms` }}>
                  <div className="premium-card-topline"><span>{vertical.number}</span><Icon size={21} /></div>
                  <h3>{vertical.title}</h3>
                  <p>{vertical.description}</p>
                  <ul>
                    {vertical.services.map((service) => <li key={service}>{service}</li>)}
                  </ul>
                  <button type="button" className="premium-text-link" onClick={() => onOpenQuote(vertical.title)}>
                    Explore this area <ArrowRight size={16} />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="premium-section premium-services" id="services">
        <div className="container">
          <div className="premium-section-heading premium-heading-row" data-reveal>
            <div>
              <span className="premium-kicker">What we do</span>
              <h2>Ideas move forward<br /><span>with the right support.</span></h2>
            </div>
            <p>From the first sketch to the next career step, find practical support for your goals.</p>
          </div>
          <div className="premium-service-grid">
            {offerings.map((offer, index) => {
              const Icon = offer.icon;
              return (
                <button
                  type="button"
                  className="premium-service-card"
                  data-reveal
                  key={offer.title}
                  style={{ '--reveal-delay': `${(index % 4) * 55}ms` }}
                  onClick={() => onOpenQuote(offer.title)}
                >
                  <span className="premium-service-icon"><Icon size={19} /></span>
                  <span className="premium-service-title">{offer.title}</span>
                  <span className="premium-service-description">{serviceDescription(offer)}</span>
                  <ArrowUpRight className="premium-service-arrow" size={18} />
                </button>
              );
            })}
          </div>
          <a className="premium-inline-link" href="#contact">Talk through an idea <ArrowRight size={16} /></a>
        </div>
      </section>

      <section className="premium-section premium-journey" id="programs">
        <div className="container premium-journey-layout">
          <div className="premium-section-heading" data-reveal>
            <span className="premium-kicker">The SkillEdge approach</span>
            <h2>Learn something.<br /><span>Make something of it.</span></h2>
            <p>Practical progress is a journey. We help learners move from a strong foundation to confident next steps.</p>
            <a className="premium-inline-link" href="#internships">Explore internships <ArrowRight size={16} /></a>
          </div>
          <div className="premium-journey-steps">
            {journeyStages.map((stage, index) => {
              const Icon = stage.icon;
              return (
                <div className="premium-journey-step" data-reveal key={stage.title} style={{ '--reveal-delay': `${index * 100}ms` }}>
                  <span className="premium-stage-index">0{index + 1}</span>
                  <span className="premium-stage-icon"><Icon size={19} /></span>
                  <div><h3>{stage.title}</h3><p>{stage.detail}</p></div>
                  {index < journeyStages.length - 1 && <ArrowRight className="premium-stage-arrow" size={17} aria-hidden="true" />}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="premium-section premium-projects" id="projects">
        <div className="container">
          <div className="premium-section-heading premium-heading-row" data-reveal>
            <div>
              <span className="premium-kicker">Selected work</span>
              <h2>Built with purpose.<br /><span>Ready for the real world.</span></h2>
            </div>
            <p>A look at projects shared by the NKSKILLEDGE team.</p>
          </div>
          {projects.length > 0 ? (
            <div className="premium-project-grid">
              {projects.slice(0, 3).map((project, index) => (
                <article className="premium-project-card" data-reveal key={project._id || project.title} style={{ '--reveal-delay': `${index * 90}ms` }}>
                  <a
                    className="premium-project-image"
                    href={project.liveUrl || '#contact'}
                    target={project.liveUrl ? '_blank' : undefined}
                    rel={project.liveUrl ? 'noreferrer' : undefined}
                    aria-label={`${project.liveUrl ? 'View' : 'Ask about'} ${project.title}`}
                  >
                    <img
                      src={project.image || IMAGE_FALLBACK}
                      alt={project.title}
                      loading="lazy"
                      onError={(event) => { event.currentTarget.src = IMAGE_FALLBACK; }}
                    />
                    <span className="premium-project-overlay"><span>View project <ArrowUpRight size={17} /></span></span>
                  </a>
                  <div className="premium-project-copy">
                    <span className="premium-project-category">{project.category || 'Digital solution'}</span>
                    <h3>{project.title}</h3>
                    <p>{project.shortSummary || project.description}</p>
                    {project.liveUrl && (
                      <a className="premium-text-link" href={project.liveUrl} target="_blank" rel="noreferrer">
                        View project <ArrowUpRight size={15} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="premium-project-empty" data-reveal>
              <span className="premium-empty-icon"><Laptop size={21} /></span>
              <p>Project highlights will appear here as they become available.</p>
            </div>
          )}
        </div>
      </section>

      <section className="premium-section premium-founder" id="leadership">
        <div className="container premium-founder-layout">
          <div className="premium-founder-image" data-reveal>
            <img src={FOUNDER_IMAGE} alt="Mr. Kartik Mendhe, Founder and CEO of NKSKILLEDGE" loading="lazy" />
            <span className="premium-founder-image-caption"><MapPin size={14} /> Building from Sakoli, Maharashtra</span>
          </div>
          <div className="premium-founder-copy" data-reveal style={{ '--reveal-delay': '120ms' }}>
            <span className="premium-kicker">Leadership</span>
            <h2>People and potential<br /><span>at the heart of progress.</span></h2>
            <p className="premium-founder-name">Mr. Kartik Mendhe</p>
            <p className="premium-founder-role">Founder & CEO — NKSKILLEDGE PRIVATE LIMITED</p>
            <p className="premium-founder-bio">
              Leading NKSKILLEDGE with a vision to bridge the gap between technology, practical education and career opportunities. Focused on building digital solutions, empowering students and creating opportunities through innovation.
            </p>
            <a className="premium-inline-link" href="#about">Discover our story <ArrowRight size={16} /></a>
          </div>
        </div>
      </section>

      <section className="premium-section premium-contact" id="contact">
        <div className="premium-contact-glow" aria-hidden="true" />
        <div className="container premium-contact-layout">
          <div className="premium-contact-copy" data-reveal>
            <span className="premium-kicker">Make your next move</span>
            <h2>Have an idea?<br /><span>Let’s build it together.</span></h2>
            <p>Whether you’re building a business, developing your skills, or looking for the right technology partner, NKSKILLEDGE is here to help.</p>
            <div className="premium-contact-links">
              <a href="#contact-form"><MessageSquare size={17} /> Start a project <ArrowUpRight size={14} /></a>
              <a href={`tel:${phone}`}><MessageSquare size={17} /> Talk to us <ArrowUpRight size={14} /></a>
            </div>
            <div className="premium-contact-social-links" role="group" aria-label="Connect with NKSKILLEDGE">
              {OFFICIAL_SOCIAL_LINKS.map(({ label, url, Icon }) => (
                <a
                  key={label}
                  className="premium-social-icon-link"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit NKSKILLEDGE on ${label}`}
                  title={label}
                  data-social={label.toLowerCase()}
                >
                  <Icon size={19} aria-hidden="true" />
                </a>
              ))}
              <a
                className="premium-social-icon-link"
                href={OFFICIAL_EMAIL_LINK}
                aria-label={`Email NKSKILLEDGE at ${OFFICIAL_EMAIL}`}
                title={`Email ${OFFICIAL_EMAIL}`}
                data-social="email"
              >
                <Mail size={19} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="premium-contact-card" data-reveal style={{ '--reveal-delay': '120ms' }}>
            {leadStatus === 'sent' ? (
              <div className="premium-form-success" role="status">
                <span><CheckCircle2 size={24} /></span>
                <h3>Thanks for reaching out.</h3>
                <p>Your message has been sent. We’ll be in touch soon.</p>
                <button type="button" className="premium-text-link" onClick={() => setLeadStatus('idle')}>Send another message <ArrowRight size={15} /></button>
              </div>
            ) : (
              <form id="contact-form" onSubmit={handleLeadSubmit}>
                <div className="premium-form-heading">
                  <span>Start a conversation</span>
                  <p>Tell us a little about what you have in mind.</p>
                </div>
                <label>
                  Your name
                  <input required autoComplete="name" value={leadForm.fullName} onChange={(event) => setLeadForm({ ...leadForm, fullName: event.target.value })} />
                </label>
                <div className="premium-form-row">
                  <label>
                    Email address
                    <input type="email" required autoComplete="email" value={leadForm.email} onChange={(event) => setLeadForm({ ...leadForm, email: event.target.value })} />
                  </label>
                  <label>
                    Phone
                    <input type="tel" required autoComplete="tel" value={leadForm.phone} onChange={(event) => setLeadForm({ ...leadForm, phone: event.target.value })} />
                  </label>
                </div>
                <label>
                  What can we help with?
                  <textarea required rows="3" value={leadForm.message} onChange={(event) => setLeadForm({ ...leadForm, message: event.target.value })} />
                </label>
                {leadError && <p className="premium-form-error" role="alert">{leadError}</p>}
                <button type="submit" className="premium-button premium-button-primary" disabled={leadStatus === 'sending'}>
                  {leadStatus === 'sending' ? 'Sending…' : 'Send your message'} <ArrowRight size={17} />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
