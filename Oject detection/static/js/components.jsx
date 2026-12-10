window.CareerUI = (() => {
  const { useState, useRef } = React;

  const Icon = ({ name, className = 'w-5 h-5' }) => {
    const props = {
      className,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.9,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      viewBox: '0 0 24 24',
    };
    switch (name) {
      case 'home':
        return (
          <svg {...props}>
            <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z" />
          </svg>
        );
      case 'resume':
        return (
          <svg {...props}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        );
      case 'target':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          </svg>
        );
      case 'search':
        return (
          <svg {...props}>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        );
      case 'sparkles':
        return (
          <svg {...props}>
            <path d="M12 3l1.9 4.7L18.5 9.5l-4.6 1.8L12 16l-1.9-4.7L5.5 9.5l4.6-1.8L12 3z" />
            <path d="M19 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" />
          </svg>
        );
      case 'mic':
        return (
          <svg {...props}>
            <rect x="9" y="2" width="6" height="11" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <line x1="12" y1="17" x2="12" y2="21" />
            <line x1="8" y1="21" x2="16" y2="21" />
          </svg>
        );
      case 'message':
        return (
          <svg {...props}>
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        );
      case 'reports':
        return (
          <svg {...props}>
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
        );
      case 'settings':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        );
      case 'upload':
        return (
          <svg {...props}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        );
      case 'check':
        return (
          <svg {...props}>
            <polyline points="20 6 9 17 4 12" />
          </svg>
        );
      case 'check-circle':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="10" />
            <polyline points="9 12 11.5 14.5 16 9.5" />
          </svg>
        );
      case 'alert':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        );
      case 'download':
        return (
          <svg {...props}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        );
      case 'trash':
        return (
          <svg {...props}>
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        );
      case 'arrow-right':
        return (
          <svg {...props}>
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        );
      case 'clock':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        );
      case 'volume':
        return (
          <svg {...props}>
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        );
      case 'refresh':
        return (
          <svg {...props}>
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        );
      case 'shield':
        return (
          <svg {...props}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        );
      case 'menu':
        return (
          <svg {...props}>
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        );
      case 'x':
      default:
        return (
          <svg {...props}>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        );
    }
  };

  const GlassCard = ({ children, className = '', hover = false, onClick }) => (
    <div
      onClick={onClick}
      className={`glass-card rounded-2xl ${hover ? 'glass-card-hover cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );

  const Badge = ({ children, variant = 'violet', className = '' }) => {
    const styles = {
      pink: 'bg-accentPink/15 text-accentPink border-accentPink/35',
      violet: 'bg-accentViolet/15 text-lavender border-accentViolet/35',
      blue: 'bg-electricBlue/25 text-indigo-200 border-indigo-400/35',
      emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
      amber: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
      rose: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
    };
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${styles[variant] || styles.violet} ${className}`}
      >
        {children}
      </span>
    );
  };

  const CircularScoreRing = ({ score = 0, size = 160, strokeWidth = 12, label = 'Compatibility' }) => {
    const clamped = Math.max(0, Math.min(100, Number(score) || 0));
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (clamped / 100) * circumference;

    return (
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg className="-rotate-90" width={size} height={size}>
          <defs>
            <linearGradient id="scoreRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3025B8" />
              <stop offset="50%" stopColor="#B44DFA" />
              <stop offset="100%" stopColor="#F052B5" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(197, 196, 232, 0.14)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#scoreRingGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-4xl font-bold tracking-tight text-white">
            {clamped}
            <span className="text-base font-medium text-lavender/80">/100</span>
          </span>
          <span className="text-xs uppercase tracking-wider text-lavender mt-1">{label}</span>
        </div>
      </div>
    );
  };

  const ProgressBar = ({ value = 0, label, rightLabel, accent = 'default' }) => {
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    const grad =
      accent === 'pink'
        ? 'from-accentViolet to-accentPink'
        : pct >= 75
        ? 'from-electricBlue via-vibrantPurple to-emerald-400'
        : pct >= 50
        ? 'from-electricBlue via-vibrantPurple to-accentViolet'
        : 'from-vibrantPurple to-accentPink';
    return (
      <div className="space-y-1.5">
        {(label || rightLabel) && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-white/95 font-medium">{label}</span>
            <span className="text-lavender font-semibold">{rightLabel ?? `${pct}%`}</span>
          </div>
        )}
        <div className="h-2.5 w-full rounded-full bg-navy/80 border border-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${grad} transition-all duration-700`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  const LoadingOrb = ({ title = 'AI is analyzing your documents...', subtitle = 'Extracting insights tailored to your target role' }) => (
    <GlassCard className="p-8 md:p-10 text-center max-w-xl mx-auto animate-fade-in">
      <div className="relative w-20 h-20 mx-auto mb-5 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-electricBlue via-vibrantPurple to-accentPink opacity-40 blur-md animate-pulse-ring" />
        <div className="relative w-16 h-16 rounded-full bg-indigoDark border border-accentViolet/50 flex items-center justify-center shadow-glow">
          <Icon name="sparkles" className="w-8 h-8 text-accentPink animate-pulse" />
        </div>
      </div>
      <h3 className="text-xl font-semibold text-white">{title}</h3>
      <p className="text-sm text-lavender mt-2">{subtitle}</p>
      <div className="flex items-center justify-center gap-2 mt-5">
        <span className="w-2.5 h-2.5 rounded-full bg-accentPink typing-dot" />
        <span className="w-2.5 h-2.5 rounded-full bg-accentViolet typing-dot" />
        <span className="w-2.5 h-2.5 rounded-full bg-electricBlue typing-dot" />
      </div>
    </GlassCard>
  );

  const DragDropZone = ({
    title,
    hint,
    file,
    existingFilename,
    onFileSelect,
    onRemove,
    accept = '.pdf,.docx',
  }) => {
    const [dragging, setDragging] = useState(false);
    const inputRef = useRef(null);

    const handleDrop = (e) => {
      e.preventDefault();
      setDragging(false);
      const dropped = e.dataTransfer?.files?.[0];
      if (dropped) onFileSelect(dropped);
    };

    const activeName = file?.name || existingFilename;

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !activeName && inputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed p-5 transition-all ${
          dragging
            ? 'border-accentPink bg-accentPink/10 shadow-pinkGlow'
            : activeName
            ? 'border-accentViolet/50 bg-indigoDark/55'
            : 'border-lavender/25 bg-navy/45 hover:border-accentViolet/60 cursor-pointer'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFileSelect(f);
            e.target.value = '';
          }}
        />
        {activeName ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-electricBlue to-vibrantPurple flex items-center justify-center shrink-0">
                <Icon name="resume" className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{activeName}</p>
                <p className="text-xs text-lavender/80">
                  {file ? `${(file.size / 1024).toFixed(1)} KB · Ready to process` : 'Loaded in current session'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-lavender hover:text-white transition"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
                className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition"
                title="Remove file"
              >
                <Icon name="x" className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-3">
            <div className="w-12 h-12 mx-auto rounded-xl bg-indigoDark/80 border border-accentViolet/30 flex items-center justify-center mb-3 text-accentPink">
              <Icon name="upload" className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-white">{title}</p>
            <p className="text-xs text-lavender/80 mt-1">{hint}</p>
          </div>
        )}
      </div>
    );
  };

  const NAV_ITEMS = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'resume', label: 'My Resume', icon: 'resume' },
    { id: 'ats', label: 'ATS Score Checker', icon: 'target', requiresDocs: true },
    { id: 'upgrader', label: 'Resume Upgrader', icon: 'sparkles', requiresDocs: true },
    { id: 'interview', label: 'Mock Interview', icon: 'mic', requiresDocs: true },
    { id: 'reports', label: 'My Reports', icon: 'reports' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const Sidebar = ({ activeTab, onSelect, session, mobileOpen, onCloseMobile }) => {
    const hasDocs = session?.has_documents;
    const navContent = (
      <div className="flex flex-col h-full p-4">
        <div className="flex items-center justify-between px-2 py-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl btn-gradient flex items-center justify-center shadow-glow">
              <Icon name="sparkles" className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">CareerNova</h1>
              <p className="text-[11px] text-accentPink font-medium tracking-wide uppercase">AI Assistant</p>
            </div>
          </div>
          {onCloseMobile && (
            <button onClick={onCloseMobile} className="lg:hidden p-1.5 text-lavender hover:text-white">
              <Icon name="x" className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="space-y-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const locked = item.requiresDocs && !hasDocs;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelect(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-electricBlue/70 via-vibrantPurple/60 to-accentPink/40 text-white border border-accentViolet/50 shadow-glow'
                    : 'text-lavender hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon name={item.icon} className={`w-4 h-4 ${active ? 'text-accentPink' : 'text-lavender/80'}`} />
                  <span>{item.label}</span>
                </span>
                {locked && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-lavender/70">Upload</span>
                )}
                {item.id === 'reports' && session?.reports_count > 0 && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-accentPink/20 text-accentPink">
                    {session.reports_count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-white/10">
          <div className="rounded-xl bg-navy/70 border border-accentViolet/25 p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-white">Profile Status</span>
              <span className={`w-2 h-2 rounded-full ${hasDocs ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            </div>
            {hasDocs ? (
              <>
                <p className="text-xs text-lavender truncate" title={session?.resume_filename}>
                  Resume: {session?.resume_filename}
                </p>
                <p className="text-[11px] text-accentPink truncate mt-0.5">
                  Role: {session?.profile_analysis?.jd_profile?.target_job_title || 'Target Job'}
                </p>
              </>
            ) : (
              <p className="text-xs text-lavender/80">
                Upload your resume & job description to unlock all 3 AI tools.
              </p>
            )}
          </div>
        </div>
      </div>
    );

    return (
      <>
        <aside className="hidden lg:block w-68 xl:w-72 shrink-0 border-r border-white/10 bg-navy/55 backdrop-blur-xl min-h-screen sticky top-0 h-screen">
          {navContent}
        </aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={onCloseMobile} />
            <aside className="relative w-72 max-w-[85vw] bg-navy border-r border-accentViolet/30 h-full z-10">
              {navContent}
            </aside>
          </div>
        )}
      </>
    );
  };

  const Toast = ({ toast, onDismiss }) => {
    if (!toast) return null;
    const isErr = toast.type === 'error';
    return (
      <div className="fixed bottom-5 right-5 z-50 max-w-md animate-fade-in">
        <div
          className={`flex items-start gap-3 px-4 py-3.5 rounded-2xl border backdrop-blur-xl shadow-card ${
            isErr
              ? 'bg-rose-950/90 border-rose-400/40 text-rose-100'
              : 'bg-indigoDark/95 border-accentPink/45 text-white'
          }`}
        >
          <Icon name={isErr ? 'alert' : 'check-circle'} className={`w-5 h-5 shrink-0 mt-0.5 ${isErr ? 'text-rose-300' : 'text-accentPink'}`} />
          <p className="text-sm leading-snug flex-1">{toast.message}</p>
          <button onClick={onDismiss} className="text-lavender/70 hover:text-white">
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return {
    Icon,
    GlassCard,
    Badge,
    CircularScoreRing,
    ProgressBar,
    LoadingOrb,
    DragDropZone,
    Sidebar,
    Toast,
  };
})();
