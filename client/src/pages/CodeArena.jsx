import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowRight, Award, Check, ChevronRight, Code2, Download,
  Eye, Flame, Laptop, Play, RotateCcw, Save, Smartphone, Tablet, Terminal,
  Trophy, Zap
} from 'lucide-react';
import './CodeArena.css';

const STORAGE_KEY = 'nk-code-arena-project';
const XP_KEY = 'nk-code-arena-xp';

const starterCode = {
  html: '<main class="profile-card">\n  <span class="eyebrow">MY FIRST WEBPAGE</span>\n  <h1>Hello, world! 👋</h1>\n  <p>I am learning to build for the web, one line at a time.</p>\n  <button onclick="sayHello()">Say hello</button>\n</main>',
  css: 'body {\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  margin: 0;\n  background: #f1f6ff;\n  font-family: system-ui, sans-serif;\n  color: #102a56;\n}\n\n.profile-card {\n  width: min(360px, calc(100% - 40px));\n  padding: 32px;\n  border: 1px solid #dce8f8;\n  border-radius: 24px;\n  background: white;\n  box-shadow: 0 20px 60px #102a5618;\n}\n\n.eyebrow { color: #1687ff; font-size: 12px; font-weight: 700; letter-spacing: .12em; }\nh1 { margin: 14px 0 8px; }\np { color: #647488; line-height: 1.6; }\nbutton { border: 0; border-radius: 10px; padding: 12px 18px; background: #1687ff; color: white; font-weight: 700; cursor: pointer; }',
  js: 'function sayHello() {\n  console.log("Nice work — your first page is running!");\n}',
};

const curriculum = [
  { level: '01', title: 'HTML Foundations', detail: 'Build your first webpage with headings, links, images and forms.', tech: 'HTML', icon: Code2, color: 'blue' },
  { level: '02', title: 'CSS & Visual Design', detail: 'Make pages your own with layout, colour, type and responsive design.', tech: 'CSS', icon: Laptop, color: 'cyan' },
  { level: '03', title: 'JavaScript Basics', detail: 'Add real interactions with variables, functions, events and the DOM.', tech: 'JavaScript', icon: Terminal, color: 'gold' },
  { level: '04', title: 'Frontend Projects', detail: 'Bring everything together in useful, real-world web projects.', tech: 'Build', icon: Trophy, color: 'purple' },
];

const devices = {
  desktop: { label: 'Desktop', width: '100%', icon: Laptop },
  tablet: { label: 'Tablet', width: '768px', icon: Tablet },
  mobile: { label: 'Mobile', width: '390px', icon: Smartphone },
};

function createPreviewDocument(code) {
  const safeJs = JSON.stringify(code.js).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${code.css}</style></head><body>${code.html}<script>
    const report = (type, args) => window.parent.postMessage({ source: 'nk-code-arena', type, message: args.map(value => {
      try { return typeof value === 'string' ? value : JSON.stringify(value); } catch { return String(value); }
    }).join(' ') }, '*');
    ['log', 'warn', 'error'].forEach(type => {
      const original = console[type];
      console[type] = (...args) => { report(type, args); original.apply(console, args); };
    });
    window.addEventListener('error', event => report('error', [event.message]));
    try {
      const userScript = document.createElement('script');
      userScript.textContent = ${safeJs};
      document.body.appendChild(userScript);
    } catch (error) { report('error', [error.message]); }
  <\/script></body></html>`;
}

function readSavedProject() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return starterCode;
    const parsed = JSON.parse(saved);
    return {
      html: typeof parsed.html === 'string' ? parsed.html : starterCode.html,
      css: typeof parsed.css === 'string' ? parsed.css : starterCode.css,
      js: typeof parsed.js === 'string' ? parsed.js : starterCode.js,
    };
  } catch {
    return starterCode;
  }
}

export default function CodeArena() {
  const [code, setCode] = useState(readSavedProject);
  const [activeTab, setActiveTab] = useState('html');
  const [device, setDevice] = useState('desktop');
  const [previewCode, setPreviewCode] = useState(readSavedProject);
  const [consoleMessages, setConsoleMessages] = useState([]);
  const [saved, setSaved] = useState(false);
  const [xp, setXp] = useState(() => {
    try { return Number(localStorage.getItem(XP_KEY)) || 0; } catch { return 0; }
  });
  const [missionComplete, setMissionComplete] = useState(() => {
    try { return localStorage.getItem(`${XP_KEY}-mission`) === 'done'; } catch { return false; }
  });
  const [feedback, setFeedback] = useState('');
  const frameRef = useRef(null);
  const currentDevice = devices[device];

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'NK Code Arena | Learn. Code. Build. Win.';
    return () => { document.title = previousTitle; };
  }, []);

  const previewDocument = useMemo(() => createPreviewDocument(previewCode), [previewCode]);
  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(1, code[activeTab].split('\n').length) }, (_, index) => index + 1),
    [activeTab, code]
  );

  useEffect(() => {
    const receiveMessage = (event) => {
      if (event.source !== frameRef.current?.contentWindow || event.data?.source !== 'nk-code-arena') return;
      setConsoleMessages((messages) => [...messages.slice(-49), {
        type: event.data.type,
        message: event.data.message || '',
      }]);
    };
    window.addEventListener('message', receiveMessage);
    return () => window.removeEventListener('message', receiveMessage);
  }, []);

  const updateCode = (value) => {
    setCode((current) => ({ ...current, [activeTab]: value }));
    setSaved(false);
    setFeedback('');
  };

  const runCode = () => {
    setConsoleMessages([]);
    setPreviewCode({ ...code });
  };

  const saveProject = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(code));
      setSaved(true);
      setFeedback('Project saved on this device.');
    } catch (error) {
      console.error('Unable to save Code Arena project:', error);
      setFeedback('Could not save your project. Check your browser storage settings.');
    }
  };

  const resetCode = () => {
    setCode({ ...starterCode });
    setPreviewCode({ ...starterCode });
    setConsoleMessages([]);
    setSaved(false);
    setFeedback('Starter code restored.');
  };

  const downloadProject = () => {
    const html = `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>My Code Arena Project</title>\n  <style>\n${code.css.split('\n').map((line) => `    ${line}`).join('\n')}\n  </style>\n</head>\n<body>\n${code.html.split('\n').map((line) => `  ${line}`).join('\n')}\n  <script>\n${code.js.split('\n').map((line) => `    ${line}`).join('\n')}\n  </script>\n</body>\n</html>`;
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-code-arena-project.html';
    link.click();
    URL.revokeObjectURL(url);
  };

  const submitMission = () => {
    const hasHeading = /<h[1-6]\b[^>]*>[\s\S]+?<\/h[1-6]>/i.test(code.html);
    const hasParagraph = /<p\b[^>]*>[\s\S]+?<\/p>/i.test(code.html);
    const hasButton = /<button\b[^>]*>[\s\S]+?<\/button>/i.test(code.html);
    if (!hasHeading || !hasParagraph || !hasButton) {
      setFeedback('Almost there! Add a heading, a paragraph and a button to your HTML, then try again.');
      return;
    }
    if (missionComplete) {
      setFeedback('Mission already complete — keep practising in the playground!');
      return;
    }
    const nextXp = xp + 50;
    setXp(nextXp);
    setMissionComplete(true);
    setFeedback('Mission complete! +50 XP added. Nice work!');
    try {
      localStorage.setItem(XP_KEY, String(nextXp));
      localStorage.setItem(`${XP_KEY}-mission`, 'done');
    } catch (error) {
      console.error('Unable to save mission progress:', error);
    }
  };

  return (
    <div className="code-arena-page">
      <section className="arena-hero">
        <div className="arena-hero-grid" aria-hidden="true" />
        <div className="arena-container arena-hero-content">
          <div className="arena-hero-copy">
            <div className="arena-eyebrow"><span className="arena-pulse" /> YOUR WEB DEV PLAYGROUND</div>
            <h1>Learn by building.<br /><span>Build by playing.</span></h1>
            <p>From your very first HTML tag to a live website — learn web development one small win at a time.</p>
            <div className="arena-hero-actions">
              <a className="arena-button arena-button-primary" href="#arena-playground">Start building <ArrowRight size={17} /></a>
              <a className="arena-text-link" href="#arena-roadmap">Explore the roadmap <ArrowDown size={16} /></a>
            </div>
            <div className="arena-social-proof">
              <div className="arena-avatar-stack" aria-hidden="true"><span>H</span><span>A</span><span>R</span><span>+</span></div>
              <span><strong>Made for beginners</strong><br />No experience needed. Just curiosity.</span>
            </div>
          </div>
          <div className="arena-hero-art" aria-hidden="true">
            <div className="arena-orbit arena-orbit-one" />
            <div className="arena-orbit arena-orbit-two" />
            <div className="arena-code-card">
              <div className="arena-card-chrome"><span /><span /><span /><small>your-first-page.html</small></div>
              <div className="arena-code-lines">
                <span><i>01</i><b className="code-pink">&lt;h1&gt;</b><b className="code-white">Hello, world!</b><b className="code-pink">&lt;/h1&gt;</b></span>
                <span><i>02</i><b className="code-blue">.you</b> <b className="code-gold">{'{'}</b></span>
                <span><i>03</i><b className="code-white">  can: build cool stuff;</b></span>
                <span><i>04</i><b className="code-gold">{'}'}</b></span>
                <span><i>05</i><b className="code-green">// let's make it real ✨</b></span>
              </div>
            </div>
            <div className="arena-floating-badge badge-xp"><Zap size={16} fill="currentColor" /> +50 XP</div>
            <div className="arena-floating-badge badge-streak"><Flame size={17} fill="currentColor" /> Day 1</div>
            <div className="arena-hero-spark">✦</div>
          </div>
        </div>
        <div className="arena-container arena-stats">
          <div><strong>4</strong><span>learning levels</span></div>
          <div><strong>100%</strong><span>learn by doing</span></div>
          <div><strong>∞</strong><span>things to create</span></div>
          <div className="arena-stats-note"><span className="arena-live-dot" /> Your first line of code is waiting</div>
        </div>
      </section>

      <section className="arena-section arena-playground-section" id="arena-playground">
        <div className="arena-container">
          <div className="arena-section-heading">
            <div><span className="arena-kicker">THE PLAYGROUND</span><h2>Write it. Run it. <span>See it.</span></h2></div>
            <p>Change the code, press run, and watch your idea come to life.</p>
          </div>
          <div className="arena-workspace">
            <div className="arena-workspace-topbar">
              <div className="arena-workspace-title"><span className="arena-workspace-icon"><Code2 size={17} /></span><div><strong>My first webpage</strong><small>Untitled project · saved on this device</small></div></div>
              <div className="arena-workspace-actions">
                <button type="button" className="arena-quiet-button" onClick={resetCode} title="Reset starter code"><RotateCcw size={15} /><span>Reset</span></button>
                <button type="button" className={`arena-quiet-button ${saved ? 'is-saved' : ''}`} onClick={saveProject}><Save size={15} /><span>{saved ? 'Saved' : 'Save'}</span></button>
                <button type="button" className="arena-quiet-button" onClick={downloadProject}><Download size={15} /><span>Download</span></button>
                <button type="button" className="arena-run-button" onClick={runCode}><Play size={15} fill="currentColor" /> Run code</button>
              </div>
            </div>
            <div className="arena-workspace-grid">
              <div className="arena-editor-panel">
                <div className="arena-editor-tabs" role="tablist" aria-label="Code editor language">
                  {['html', 'css', 'js'].map((tab) => (
                    <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`arena-editor-tab tab-${tab} ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                      <span className="arena-file-dot" />{tab.toUpperCase()}
                    </button>
                  ))}
                  <span className="arena-editor-hint">Edit your code</span>
                </div>
                <div className="arena-editor">
                  <div className="arena-line-numbers" aria-hidden="true">{lineNumbers.map((line) => <span key={line}>{line}</span>)}</div>
                  <textarea
                    aria-label={`${activeTab.toUpperCase()} code editor`}
                    spellCheck="false"
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    value={code[activeTab]}
                    onChange={(event) => updateCode(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Tab') {
                        event.preventDefault();
                        const textarea = event.currentTarget;
                        const start = textarea.selectionStart;
                        const end = textarea.selectionEnd;
                        const nextValue = `${code[activeTab].slice(0, start)}  ${code[activeTab].slice(end)}`;
                        updateCode(nextValue);
                        requestAnimationFrame(() => {
                          textarea.selectionStart = start + 2;
                          textarea.selectionEnd = start + 2;
                        });
                      }
                    }}
                    style={{ height: `${Math.max(340, lineNumbers.length * 21.6)}px` }}
                  />
                </div>
                <div className="arena-editor-footer"><span><span className="arena-status-dot" /> Ready</span><span>{activeTab.toUpperCase()} · UTF-8</span></div>
              </div>
              <div className="arena-preview-panel">
                <div className="arena-preview-toolbar">
                  <div className="arena-preview-label"><Eye size={15} /> <strong>Live preview</strong></div>
                  <div className="arena-device-switch" role="group" aria-label="Preview device size">
                    {Object.entries(devices).map(([key, option]) => {
                      const DeviceIcon = option.icon;
                      return <button key={key} type="button" className={device === key ? 'active' : ''} onClick={() => setDevice(key)} aria-label={`${option.label} preview`} title={option.label}><DeviceIcon size={15} /></button>;
                    })}
                  </div>
                </div>
                <div className="arena-preview-stage">
                  <iframe
                    ref={frameRef}
                    title="Your website preview"
                    sandbox="allow-scripts"
                    srcDoc={previewDocument}
                    className="arena-preview-frame"
                    style={{ width: currentDevice.width }}
                  />
                </div>
                <div className="arena-console">
                  <div className="arena-console-heading"><span><Terminal size={14} /> Console</span><button type="button" onClick={() => setConsoleMessages([])}>Clear</button></div>
                  <div className="arena-console-output" aria-live="polite">
                    {consoleMessages.length ? consoleMessages.map((entry, index) => <div key={`${index}-${entry.message}`} className={`console-${entry.type}`}><span>{entry.type === 'error' ? '!' : '›'}</span>{entry.message}</div>) : <span className="arena-console-empty">Run your code to see messages here.</span>}
                  </div>
                </div>
              </div>
            </div>
            {feedback && <div className={`arena-feedback ${feedback.includes('complete') || feedback.includes('saved') ? 'success' : ''}`} role="status">{feedback}</div>}
          </div>
        </div>
      </section>

      <section className="arena-section arena-mission-section">
        <div className="arena-container arena-mission-layout">
          <div className="arena-mission-copy">
            <span className="arena-kicker">YOUR FIRST MISSION</span>
            <h2>Mission 01:<br /><span>My first webpage</span></h2>
            <p>Every great developer started with a first page. Make yours now — it only takes three little steps.</p>
            <div className="arena-mission-reward"><span><Award size={18} /></span><div><strong>Mission reward</strong><small>Complete this mission to earn</small></div><b><Zap size={15} fill="currentColor" /> 50 XP</b></div>
          </div>
          <div className="arena-mission-card">
            <div className="arena-mission-card-top"><div><span className="arena-mission-number">01</span><span className="arena-kicker">BEGINNER · HTML</span></div><span className={`arena-mission-state ${missionComplete ? 'complete' : ''}`}>{missionComplete ? <><Check size={14} /> Complete</> : 'Ready when you are'}</span></div>
            <h3>Build your first page</h3>
            <p>In the HTML tab above, make sure your page has:</p>
            <ul className="arena-mission-checklist">
              <li><span>01</span><div><strong>A heading</strong><small>Introduce yourself with an &lt;h1&gt;</small></div>{/<h[1-6]\b/i.test(code.html) && <Check size={17} />}</li>
              <li><span>02</span><div><strong>A paragraph</strong><small>Write one sentence about yourself</small></div>{/<p\b/i.test(code.html) && <Check size={17} />}</li>
              <li><span>03</span><div><strong>A button</strong><small>Add a button to make it interactive</small></div>{/<button\b/i.test(code.html) && <Check size={17} />}</li>
            </ul>
            <button type="button" className="arena-button arena-button-primary arena-submit-mission" onClick={submitMission} disabled={missionComplete}>{missionComplete ? <><Check size={16} /> Mission complete</> : <>Check my work <ArrowRight size={16} /></>}</button>
          </div>
        </div>
      </section>

      <section className="arena-section arena-roadmap-section" id="arena-roadmap">
        <div className="arena-container">
          <div className="arena-section-heading">
            <div><span className="arena-kicker">YOUR LEARNING ROADMAP</span><h2>Small steps. <span>Big builds.</span></h2></div>
            <p>A beginner-friendly path from your first tag to a complete frontend project.</p>
          </div>
          <div className="arena-roadmap-grid">
            {curriculum.map((item, index) => {
              const TopicIcon = item.icon;
              return (
                <article className={`arena-roadmap-card roadmap-${item.color}`} key={item.level}>
                  <div className="arena-roadmap-card-top"><span className="arena-roadmap-level">LEVEL {item.level}</span><span className="arena-roadmap-icon"><TopicIcon size={19} /></span></div>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                  <div className="arena-roadmap-card-bottom"><span>{item.tech}</span><span>{index < 3 ? <ChevronRight size={16} /> : <ArrowRight size={16} />}</span></div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="arena-section arena-last-cta">
        <div className="arena-container arena-cta-card">
          <div className="arena-cta-spark" aria-hidden="true">✦</div>
          <span className="arena-kicker">YOUR NEXT CHAPTER STARTS HERE</span>
          <h2>Ready to make something <span>awesome?</span></h2>
          <p>Open the playground, try a change, and see where your curiosity takes you.</p>
          <a className="arena-button arena-button-primary" href="#arena-playground">Jump into the playground <ArrowRight size={17} /></a>
        </div>
      </section>

      <div className="arena-xp-pill" title="Mission XP earned"><Zap size={15} fill="currentColor" /> {xp} XP</div>
    </div>
  );
}
