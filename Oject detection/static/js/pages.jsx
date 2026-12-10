window.CareerPages = (() => {
  const { useState } = React;
  const { Icon, GlassCard, Badge, LoadingOrb, DragDropZone } = window.CareerUI;

  // =========================================================================
  // HOME / WELCOME + UPLOAD + 3 FEATURE SELECTORS
  // =========================================================================
  const HomeDashboardView = ({
    session,
    onProfileAnalyzed,
    onNavigate,
    notify,
  }) => {
    const [resumeFile, setResumeFile] = useState(null);
    const [jdFile, setJdFile] = useState(null);
    const [jdText, setJdText] = useState('');
    const [jdMode, setJdMode] = useState('paste'); // 'paste' | 'file'
    const [analyzing, setAnalyzing] = useState(false);

    const hasDocs = !!session?.has_documents;
    const targetRole = session?.profile_analysis?.jd_profile?.target_job_title || 'Not analyzed yet';
    const atsScore = session?.latest_ats?.score;
    const upgraderDone = !!session?.latest_upgrader;
    const genDone = !!session?.latest_generated_resume;
    const interviewScore = session?.latest_interview_report?.score;

    const handleAnalyzeProfile = async () => {
      if (!resumeFile) {
        notify('Please upload your Resume (PDF or DOCX) before analyzing.', 'error');
        return;
      }
      if (jdMode === 'file' && !jdFile) {
        notify('Please upload a Job Description file or switch to Paste Text.', 'error');
        return;
      }
      if (jdMode === 'paste' && jdText.trim().length < 40) {
        notify('Please paste the full Job Description (at least 40 characters).', 'error');
        return;
      }

      const fd = new FormData();
      fd.append('resume_file', resumeFile);
      if (jdMode === 'file' && jdFile) {
        fd.append('jd_file', jdFile);
      } else {
        fd.append('jd_text', jdText.trim());
      }

      setAnalyzing(true);
      try {
        const res = await window.CareerAPI.analyzeProfile(fd);
        await onProfileAnalyzed(res);
        notify('Career profile analyzed! Choose one of the three AI tools below.', 'success');
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setAnalyzing(false);
      }
    };

    const featureCards = [
      {
        id: 'ats',
        badge: 'Feature 1',
        title: 'ATS Score Checker',
        icon: 'target',
        secondaryIcon: 'search',
        description:
          'Discover how well your resume matches the job description and identify potential ATS issues.',
        buttonLabel: 'Check ATS Score',
        accent: 'from-electricBlue/35 to-vibrantPurple/30 border-indigo-400/35',
      },
      {
        id: 'upgrader',
        badge: 'Feature 2',
        title: 'Resume Upgrader',
        icon: 'sparkles',
        secondaryIcon: 'resume',
        description:
          'Get personalized recommendations to improve your resume and increase its relevance to the target job.',
        buttonLabel: 'Upgrade My Resume',
        accent: 'from-vibrantPurple/35 to-accentPink/25 border-accentViolet/40',
      },
      {
        id: 'interview',
        badge: 'Feature 3',
        title: 'AI Mock Interview',
        icon: 'mic',
        secondaryIcon: 'message',
        description:
          'Practice a real-world interview based on your target job description and receive an AI performance evaluation.',
        buttonLabel: 'Start Mock Interview',
        accent: 'from-accentPink/25 to-electricBlue/35 border-accentPink/40',
      },
    ];

    return (
      <div className="space-y-8 animate-fade-in">
        {/* Step 1: Welcome Hero */}
        <GlassCard className="p-6 md:p-9 relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-accentPink/15 blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-electricBlue/25 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <Badge variant="pink">
              <Icon name="sparkles" className="w-3.5 h-3.5" /> Intelligent Career Preparation Platform
            </Badge>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-gradient leading-tight">
              Your AI-Powered Career Assistant
            </h1>
            <p className="text-base md:text-lg text-lavender leading-relaxed">
              Get job-ready with intelligent resume analysis, personalized improvements, and AI-powered mock interviews.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="rounded-xl bg-navy/55 border border-white/10 p-3">
                <p className="text-xs font-semibold text-accentPink">1. ATS Compatibility</p>
                <p className="text-xs text-lavender/85 mt-1">10-point keyword, skill &amp; readability audit.</p>
              </div>
              <div className="rounded-xl bg-navy/55 border border-white/10 p-3">
                <p className="text-xs font-semibold text-accentViolet">2. Resume Upgrader</p>
                <p className="text-xs text-lavender/85 mt-1">Truthful bullet rewrites &amp; PDF/DOCX export.</p>
              </div>
              <div className="rounded-xl bg-navy/55 border border-white/10 p-3">
                <p className="text-xs font-semibold text-indigo-300">3. Mock Interview</p>
                <p className="text-xs text-lavender/85 mt-1">Interactive AI interviewer with live scoring.</p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Dashboard Overview Strip when profile is loaded */}
        {hasDocs && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <GlassCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-lavender/75">Uploaded Resume</p>
              <p className="text-sm font-semibold text-white truncate mt-1" title={session.resume_filename}>
                {session.resume_filename}
              </p>
              <p className="text-xs text-lavender/75 mt-0.5">{session.resume_meta?.word_count || 0} words extracted</p>
            </GlassCard>
            <GlassCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-lavender/75">Target Job Title</p>
              <p className="text-sm font-semibold text-accentPink truncate mt-1">{targetRole}</p>
              <p className="text-xs text-lavender/75 mt-0.5 truncate">
                {session.profile_analysis?.jd_profile?.seniority || 'Analyzed'}
              </p>
            </GlassCard>
            <GlassCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-lavender/75">Latest ATS Score</p>
              <p className="text-xl font-bold text-white mt-1">
                {atsScore != null ? `${atsScore}/100` : 'Not checked'}
              </p>
              <p className="text-xs text-lavender/75 mt-0.5">
                {atsScore != null ? 'Click ATS Checker to view' : 'Ready to run'}
              </p>
            </GlassCard>
            <GlassCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-lavender/75">Resume Upgrade</p>
              <p className="text-sm font-semibold text-white mt-1">
                {genDone ? 'Improved Resume Ready' : upgraderDone ? 'Suggestions Ready' : 'Not started'}
              </p>
              <p className="text-xs text-lavender/75 mt-0.5">
                {genDone ? 'PDF & DOCX ready' : 'Accept or reject edits'}
              </p>
            </GlassCard>
            <GlassCard className="p-4 col-span-2 lg:col-span-1">
              <p className="text-[11px] uppercase tracking-wider text-lavender/75">Mock Interview</p>
              <p className="text-xl font-bold text-white mt-1">
                {interviewScore != null ? `${interviewScore}/100` : 'No report yet'}
              </p>
              <p className="text-xs text-lavender/75 mt-0.5">{session.reports_count || 0} saved report(s)</p>
            </GlassCard>
          </div>
        )}

        {/* Step 2: Upload Resume & Job Description */}
        {analyzing ? (
          <LoadingOrb
            title="Analyzing Your Career Profile..."
            subtitle="Extracting resume qualifications, skills, projects, and target job requirements."
          />
        ) : (
          <GlassCard className="p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <Badge variant="violet" className="mb-1.5">Step 1 · Document Setup</Badge>
                <h2 className="text-xl md:text-2xl font-bold text-white">
                  {hasDocs ? 'Update Resume & Job Description' : 'Upload Resume & Job Description'}
                </h2>
                <p className="text-xs md:text-sm text-lavender mt-1">
                  Both documents are required so every score, rewrite, and interview question is personalized for you.
                </p>
              </div>
              {hasDocs && (
                <Badge variant="emerald">
                  <Icon name="check-circle" className="w-3.5 h-3.5" /> Profile Ready
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* A. Resume Upload */}
              <div className="space-y-2.5">
                <label className="text-sm font-semibold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-electricBlue/50 border border-indigo-400/50 text-xs flex items-center justify-center">A</span>
                  Resume Upload (PDF or DOCX)
                </label>
                <DragDropZone
                  title="Drag & drop your Resume here, or click to browse"
                  hint="Supports .PDF and .DOCX up to 10 MB"
                  file={resumeFile}
                  existingFilename={!resumeFile && hasDocs ? session.resume_filename : null}
                  onFileSelect={(f) => setResumeFile(f)}
                  onRemove={() => setResumeFile(null)}
                />
              </div>

              {/* B. Job Description Upload or Paste */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-white flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-accentPink/30 border border-accentPink/50 text-xs flex items-center justify-center">B</span>
                    Job Description
                  </label>
                  <div className="inline-flex rounded-xl bg-navy/80 border border-white/10 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setJdMode('paste')}
                      className={`px-3 py-1 rounded-lg font-medium transition ${
                        jdMode === 'paste' ? 'bg-vibrantPurple text-white' : 'text-lavender hover:text-white'
                      }`}
                    >
                      Paste Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setJdMode('file')}
                      className={`px-3 py-1 rounded-lg font-medium transition ${
                        jdMode === 'file' ? 'bg-vibrantPurple text-white' : 'text-lavender hover:text-white'
                      }`}
                    >
                      Upload File
                    </button>
                  </div>
                </div>

                {jdMode === 'file' ? (
                  <DragDropZone
                    title="Drag & drop Job Description (PDF or DOCX)"
                    hint="Supports .PDF and .DOCX up to 10 MB"
                    file={jdFile}
                    existingFilename={!jdFile && hasDocs && session.jd_meta?.source === 'file' ? session.jd_filename : null}
                    onFileSelect={(f) => setJdFile(f)}
                    onRemove={() => setJdFile(null)}
                  />
                ) : (
                  <textarea
                    rows={5}
                    value={jdText}
                    onChange={(e) => setJdText(e.target.value)}
                    placeholder="Paste the full target Job Description here (title, responsibilities, required skills, qualifications)..."
                    className="w-full rounded-2xl bg-navy/65 border border-lavender/25 p-4 text-sm text-white placeholder-lavender/50 focus:outline-none focus:border-accentPink transition"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-xs text-lavender/80 flex items-center gap-2">
                <Icon name="shield" className="w-4 h-4 text-accentPink shrink-0" />
                Your documents stay private in your local session and can be deleted anytime.
              </p>
              <button
                type="button"
                onClick={handleAnalyzeProfile}
                className="px-7 py-3.5 rounded-xl btn-gradient font-semibold text-sm text-white inline-flex items-center justify-center gap-2 shadow-glow"
              >
                <Icon name="sparkles" className="w-4 h-4" />
                Analyze My Career Profile
              </button>
            </div>
          </GlassCard>
        )}

        {/* Step 3: Three AI Feature Selectors */}
        {hasDocs && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge variant="pink" className="mb-1">Step 2 · Choose Your AI Tool</Badge>
                <h2 className="text-xl md:text-2xl font-bold text-white">Three Intelligent Career Tools</h2>
              </div>
              <p className="text-xs text-lavender">
                Switch freely between tools — your uploaded resume and job description stay active.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {featureCards.map((fc) => (
                <GlassCard
                  key={fc.id}
                  hover
                  onClick={() => onNavigate(fc.id)}
                  className={`p-6 flex flex-col justify-between bg-gradient-to-br ${fc.accent}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-2xl bg-navy/70 border border-white/15 flex items-center justify-center text-accentPink shadow-glow">
                        <Icon name={fc.icon} className="w-6 h-6" />
                      </div>
                      <Badge variant="violet">{fc.badge}</Badge>
                    </div>
                    <h3 className="text-xl font-bold text-white">{fc.title}</h3>
                    <p className="text-sm text-lavender leading-relaxed mt-2">{fc.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(fc.id);
                    }}
                    className="mt-6 w-full py-3 px-4 rounded-xl btn-gradient text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
                  >
                    <span>{fc.buttonLabel}</span>
                    <Icon name="arrow-right" className="w-4 h-4" />
                  </button>
                </GlassCard>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // MY RESUME PAGE
  // =========================================================================
  const MyResumeView = ({ session, onDocumentsDeleted, onGoHome, notify }) => {
    const [deleting, setDeleting] = useState(false);

    if (!session?.has_documents) {
      return (
        <GlassCard className="p-8 md:p-10 text-center max-w-2xl mx-auto">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigoDark border border-accentViolet/40 flex items-center justify-center mb-4 text-accentPink">
            <Icon name="resume" className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-white">No Documents Uploaded Yet</h2>
          <p className="text-sm text-lavender mt-2">
            Upload your resume and target job description on the Home dashboard to view extracted skills, education, and job requirements here.
          </p>
          <button onClick={onGoHome} className="mt-6 px-6 py-3 rounded-xl btn-gradient font-semibold text-sm text-white">
            Upload Documents
          </button>
        </GlassCard>
      );
    }

    const rp = session.profile_analysis?.resume_profile || {};
    const jp = session.profile_analysis?.jd_profile || {};

    const handleDeleteDocs = async () => {
      setDeleting(true);
      try {
        await window.CareerAPI.deleteDocuments();
        onDocumentsDeleted();
        notify('Uploaded documents removed from your session.', 'success');
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setDeleting(false);
      }
    };

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Badge variant="violet" className="mb-1.5">Extracted Career Context</Badge>
            <h2 className="text-2xl md:text-3xl font-bold text-white">My Resume &amp; Target Job</h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onGoHome}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
            >
              Replace Documents
            </button>
            <button
              onClick={handleDeleteDocs}
              disabled={deleting}
              className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 transition"
            >
              <Icon name="trash" className="w-4 h-4" /> Delete Documents
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Resume Profile</h3>
              <Badge variant="blue">{session.resume_filename}</Badge>
            </div>
            <div className="text-sm space-y-1.5 text-lavender">
              <p><strong className="text-white">Name:</strong> {rp.candidate_name || 'Candidate'}</p>
              <p><strong className="text-white">Headline:</strong> {rp.headline || 'N/A'}</p>
              <p><strong className="text-white">Level:</strong> {rp.experience_level || 'N/A'}</p>
              <p><strong className="text-white">Education:</strong> {rp.education_summary || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-accentPink font-semibold mb-2">Extracted Technical Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {(rp.technical_skills || []).map((s, i) => <Badge key={i} variant="violet">{s}</Badge>)}
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-lavender/75 font-semibold mb-1.5">Extracted Text Preview</p>
              <pre className="rounded-xl bg-navy/75 border border-white/10 p-3 text-xs text-lavender/85 whitespace-pre-wrap max-h-48 overflow-y-auto font-sans">
                {session.resume_text_preview}
              </pre>
            </div>
          </GlassCard>

          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Target Job Description</h3>
              <Badge variant="pink">{jp.target_job_title || 'Target Role'}</Badge>
            </div>
            <div className="text-sm space-y-1.5 text-lavender">
              <p><strong className="text-white">Source:</strong> {session.jd_filename}</p>
              <p><strong className="text-white">Seniority:</strong> {jp.seniority || 'N/A'}</p>
              <p><strong className="text-white">Experience Required:</strong> {jp.required_experience || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-accentPink font-semibold mb-2">Required Skills &amp; Keywords</p>
              <div className="flex flex-wrap gap-1.5">
                {(jp.required_skills || []).map((s, i) => <Badge key={i} variant="pink">{s}</Badge>)}
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-lavender/75 font-semibold mb-1.5">JD Text Preview</p>
              <pre className="rounded-xl bg-navy/75 border border-white/10 p-3 text-xs text-lavender/85 whitespace-pre-wrap max-h-48 overflow-y-auto font-sans">
                {session.jd_text_preview}
              </pre>
            </div>
          </GlassCard>
        </div>
      </div>
    );
  };

  // =========================================================================
  // MY REPORTS PAGE
  // =========================================================================
  const MyReportsView = ({ reports, onOpenReport, onDeleteReport, onRefresh, notify }) => {
    const handleDelete = async (id) => {
      try {
        await window.CareerAPI.deleteReport(id);
        onDeleteReport(id);
        notify('Report deleted.', 'success');
      } catch (err) {
        notify(err.message, 'error');
      }
    };

    const typeLabel = (t) => {
      if (t === 'ats') return { label: 'ATS Score Check', variant: 'blue', icon: 'target' };
      if (t === 'upgrader') return { label: 'Resume Upgrader', variant: 'violet', icon: 'sparkles' };
      return { label: 'Mock Interview', variant: 'pink', icon: 'mic' };
    };

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Badge variant="pink" className="mb-1.5">Saved History</Badge>
            <h2 className="text-2xl md:text-3xl font-bold text-white">My Reports</h2>
            <p className="text-sm text-lavender mt-1">
              Reopen any previous ATS analysis, Resume Upgrade plan, or Mock Interview report.
            </p>
          </div>
          <button
            onClick={onRefresh}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-2"
          >
            <Icon name="refresh" className="w-4 h-4" /> Refresh
          </button>
        </div>

        {!reports.length ? (
          <GlassCard className="p-10 text-center">
            <p className="text-base font-semibold text-white">No analysis reports saved yet</p>
            <p className="text-sm text-lavender mt-1">
              Run the ATS Score Checker, Resume Upgrader, or AI Mock Interview to generate your first report.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reports.map((rep) => {
              const meta = typeLabel(rep.report_type);
              return (
                <GlassCard key={rep.id} hover className="p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <Badge variant={meta.variant}>
                        <Icon name={meta.icon} className="w-3.5 h-3.5" /> {meta.label}
                      </Badge>
                      <h3 className="text-base font-semibold text-white truncate">{rep.title}</h3>
                      <p className="text-xs text-lavender/75">
                        {new Date(rep.created_at).toLocaleString()}
                      </p>
                    </div>
                    {rep.score != null && (
                      <div className="px-3 py-2 rounded-xl bg-navy/80 border border-accentViolet/35 text-center shrink-0">
                        <p className="text-lg font-bold text-white">{Math.round(rep.score)}</p>
                        <p className="text-[10px] text-lavender/75 uppercase">Score</p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <button
                      onClick={() => onOpenReport(rep)}
                      className="px-4 py-2 rounded-xl btn-gradient text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    >
                      Open Report <Icon name="arrow-right" className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(rep.id)}
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition"
                      title="Delete report"
                    >
                      <Icon name="trash" className="w-4 h-4" />
                    </button>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // SETTINGS PAGE
  // =========================================================================
  const SettingsView = ({ session, onSettingsUpdated, onPurged, notify }) => {
    const [model, setModel] = useState(session?.settings?.model || 'openai/gpt-oss-120b');
    const [autoSpeak, setAutoSpeak] = useState(!!session?.settings?.voice_auto_speak);
    const [saving, setSaving] = useState(false);
    const [confirmPurge, setConfirmPurge] = useState(false);

    const handleSave = async () => {
      setSaving(true);
      try {
        const res = await window.CareerAPI.updateSettings({
          model,
          voice_auto_speak: autoSpeak,
        });
        onSettingsUpdated(res.settings);
        notify('Settings saved.', 'success');
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setSaving(false);
      }
    };

    const handlePurge = async () => {
      try {
        await window.CareerAPI.purgeAll();
        setConfirmPurge(false);
        onPurged();
        notify('All uploaded documents and reports have been permanently deleted.', 'success');
      } catch (err) {
        notify(err.message, 'error');
      }
    };

    return (
      <div className="space-y-6 animate-fade-in max-w-3xl">
        <div>
          <Badge variant="violet" className="mb-1.5">Preferences &amp; Privacy</Badge>
          <h2 className="text-2xl md:text-3xl font-bold text-white">Settings</h2>
        </div>

        <GlassCard className="p-6 space-y-5">
          <h3 className="text-lg font-semibold text-white">AI &amp; Interview Preferences</h3>

          <div>
            <label className="block text-sm font-medium text-lavender mb-2">AI Analysis Model (Server-Side)</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-xl bg-navy/85 border border-accentViolet/35 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-accentPink"
            >
              {(session?.available_models || ['openai/gpt-oss-120b']).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-3 text-sm text-lavender cursor-pointer">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
              className="rounded accent-accentPink w-4 h-4"
            />
            Automatically read AI Mock Interview questions aloud via browser Text-to-Speech
          </label>

          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl btn-gradient text-sm font-semibold text-white"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </GlassCard>

        <GlassCard className="p-6 space-y-4 border-rose-400/25">
          <div className="flex items-start gap-3">
            <Icon name="shield" className="w-6 h-6 text-accentPink shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-semibold text-white">Data Security &amp; Document Retention</h3>
              <p className="text-sm text-lavender mt-1 leading-relaxed">
                Uploaded resumes, job descriptions, and reports are scoped strictly to your private session cookie and stored only locally on the backend server. AI API keys are kept exclusively on the server.
              </p>
            </div>
          </div>

          {!confirmPurge ? (
            <button
              onClick={() => setConfirmPurge(true)}
              className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-xs font-semibold text-rose-200 inline-flex items-center gap-2 transition"
            >
              <Icon name="trash" className="w-4 h-4" /> Delete All Uploaded Documents &amp; Reports
            </button>
          ) : (
            <div className="rounded-xl bg-rose-950/60 border border-rose-400/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-rose-100">Are you sure? This permanently deletes your uploaded resume, JD, and all reports.</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePurge}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
                >
                  Confirm Delete All
                </button>
                <button
                  onClick={() => setConfirmPurge(false)}
                  className="px-4 py-2 rounded-lg bg-white/10 text-xs font-semibold text-lavender"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </GlassCard>
      </div>
    );
  };

  return {
    HomeDashboardView,
    MyResumeView,
    MyReportsView,
    SettingsView,
  };
})();
