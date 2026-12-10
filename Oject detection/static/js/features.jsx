window.CareerFeatures = (() => {
  const { useState, useEffect, useRef } = React;
  const { Icon, GlassCard, Badge, CircularScoreRing, ProgressBar, LoadingOrb } = window.CareerUI;

  const EmptyFeatureGate = ({ title, onGoHome }) => (
    <GlassCard className="p-8 md:p-10 text-center max-w-2xl mx-auto">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-indigoDark border border-accentViolet/40 flex items-center justify-center mb-4 text-accentPink">
        <Icon name="upload" className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-bold text-white">{title}</h2>
      <p className="text-sm text-lavender mt-2 max-w-md mx-auto">
        Upload both your Resume and target Job Description on the Home dashboard first so the AI can personalize this tool for you.
      </p>
      <button onClick={onGoHome} className="mt-6 px-6 py-3 rounded-xl btn-gradient font-semibold text-sm text-white">
        Go to Upload &amp; Analyze
      </button>
    </GlassCard>
  );

  // =========================================================================
  // FEATURE 1: ATS SCORE CHECKER
  // =========================================================================
  const ATSCheckerView = ({ session, report, onReportCreated, onGoHome, notify }) => {
    const [loading, setLoading] = useState(false);

    if (!session?.has_documents) {
      return <EmptyFeatureGate title="ATS Score Checker" onGoHome={onGoHome} />;
    }

    const handleRunATS = async () => {
      setLoading(true);
      try {
        const res = await window.CareerAPI.runATS();
        onReportCreated(res);
        notify('ATS compatibility analysis complete!', 'success');
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    const data = report?.payload;

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Badge variant="pink" className="mb-2">
              <Icon name="target" className="w-3.5 h-3.5" /> Feature 1 · ATS Intelligence
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold text-white">ATS Score Checker</h2>
            <p className="text-sm text-lavender mt-1">
              Evaluating <span className="text-white font-medium">{session.resume_filename}</span> against{' '}
              <span className="text-accentPink font-medium">
                {session.profile_analysis?.jd_profile?.target_job_title || 'Target Role'}
              </span>
            </p>
          </div>
          <button
            onClick={handleRunATS}
            disabled={loading}
            className="px-5 py-3 rounded-xl btn-gradient text-sm font-semibold text-white inline-flex items-center gap-2 self-start disabled:opacity-60"
          >
            <Icon name={data ? 'refresh' : 'target'} className="w-4 h-4" />
            {data ? 'Re-run ATS Check' : 'Check ATS Score'}
          </button>
        </div>

        {loading && (
          <LoadingOrb
            title="Running 10-Point ATS Compatibility Audit..."
            subtitle="Comparing keywords, technical skills, formatting, experience, and qualifications against the job description."
          />
        )}

        {!loading && !data && (
          <GlassCard className="p-8 md:p-10 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-electricBlue/50 to-vibrantPurple/50 border border-accentViolet/40 flex items-center justify-center mb-4">
              <Icon name="search" className="w-8 h-8 text-accentPink" />
            </div>
            <h3 className="text-xl font-semibold text-white">Ready to Analyze ATS Compatibility</h3>
            <p className="text-sm text-lavender max-w-lg mx-auto mt-2">
              Click below to evaluate keyword matching, technical &amp; soft skills, educational alignment, formatting readability, and actionable improvements.
            </p>
            <button onClick={handleRunATS} className="mt-6 px-7 py-3.5 rounded-xl btn-gradient font-semibold text-sm text-white inline-flex items-center gap-2">
              <Icon name="target" className="w-4 h-4" /> Check ATS Score Now
            </button>
          </GlassCard>
        )}

        {!loading && data && (
          <div className="space-y-6">
            {/* Disclaimer Banner */}
            <div className="rounded-2xl bg-indigoDark/70 border border-accentViolet/35 px-4 py-3 flex items-start gap-3">
              <Icon name="alert" className="w-5 h-5 text-accentPink shrink-0 mt-0.5" />
              <p className="text-xs md:text-sm text-lavender leading-relaxed">
                <strong className="text-white">Estimate Notice:</strong> {data.disclaimer}
              </p>
            </div>

            {/* Hero Score + Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <GlassCard className="p-6 flex flex-col items-center justify-center text-center">
                <CircularScoreRing score={data.overall_score} size={176} strokeWidth={13} label="ATS Score" />
                <Badge
                  variant={data.overall_score >= 75 ? 'emerald' : data.overall_score >= 55 ? 'violet' : 'pink'}
                  className="mt-4"
                >
                  {data.compatibility_label || 'ATS Estimate'}
                </Badge>
              </GlassCard>

              <GlassCard className="p-6 lg:col-span-2 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">Compatibility Overview</h3>
                  <p className="text-sm text-lavender leading-relaxed">{data.overall_summary}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                  <div className="rounded-xl bg-navy/65 border border-white/10 p-3">
                    <p className="text-xs text-lavender/80">Matched Keywords</p>
                    <p className="text-xl font-bold text-emerald-300 mt-1">{(data.matching_keywords || []).length}</p>
                  </div>
                  <div className="rounded-xl bg-navy/65 border border-white/10 p-3">
                    <p className="text-xs text-lavender/80">Missing Keywords</p>
                    <p className="text-xl font-bold text-accentPink mt-1">{(data.missing_keywords || []).length}</p>
                  </div>
                  <div className="rounded-xl bg-navy/65 border border-white/10 p-3">
                    <p className="text-xs text-lavender/80">Matched Tech Skills</p>
                    <p className="text-xl font-bold text-indigo-300 mt-1">{(data.matching_technical_skills || []).length}</p>
                  </div>
                  <div className="rounded-xl bg-navy/65 border border-white/10 p-3">
                    <p className="text-xs text-lavender/80">Missing Tech Skills</p>
                    <p className="text-xl font-bold text-amber-300 mt-1">{(data.missing_technical_skills || []).length}</p>
                  </div>
                </div>
              </GlassCard>
            </div>

            {/* 10-Category Breakdown */}
            <GlassCard className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4">10-Area ATS Breakdown</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {(data.categories || []).map((cat, idx) => (
                  <div key={idx} className="rounded-xl bg-navy/55 border border-white/10 p-4 space-y-2">
                    <ProgressBar value={cat.score} label={cat.name} rightLabel={`${cat.score}/100 · ${cat.status || ''}`} />
                    <p className="text-xs text-lavender/90 leading-relaxed">{cat.finding}</p>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Keywords & Technical Skills */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GlassCard className="p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Keyword Match Analysis</h3>
                <div>
                  <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold mb-2">Matching Keywords</p>
                  <div className="flex flex-wrap gap-2">
                    {(data.matching_keywords || []).length ? (
                      data.matching_keywords.map((kw, i) => (
                        <Badge key={i} variant="emerald">{kw}</Badge>
                      ))
                    ) : (
                      <p className="text-xs text-lavender/70">No direct keyword overlaps detected.</p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-accentPink font-semibold mb-2">Missing Keywords</p>
                  <div className="flex flex-wrap gap-2">
                    {(data.missing_keywords || []).length ? (
                      data.missing_keywords.map((kw, i) => (
                        <Badge key={i} variant="pink">{kw}</Badge>
                      ))
                    ) : (
                      <p className="text-xs text-lavender/70">Great coverage! No major missing keywords.</p>
                    )}
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Technical Skills Match</h3>
                <div>
                  <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold mb-2">Matching Technical Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {(data.matching_technical_skills || []).length ? (
                      data.matching_technical_skills.map((s, i) => (
                        <Badge key={i} variant="blue">{s}</Badge>
                      ))
                    ) : (
                      <p className="text-xs text-lavender/70">No direct technical skill matches found.</p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold mb-2">Missing Technical Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {(data.missing_technical_skills || []).length ? (
                      data.missing_technical_skills.map((s, i) => (
                        <Badge key={i} variant="amber">{s}</Badge>
                      ))
                    ) : (
                      <p className="text-xs text-lavender/70">All core technical skills from JD appear covered.</p>
                    )}
                  </div>
                </div>
              </GlassCard>
            </div>

            {/* Strengths, Relevant Experience, Formatting, Improvement Areas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <GlassCard className="p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Strengths &amp; Relevant Experience</h3>
                <div>
                  <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold mb-2">Resume Strengths</p>
                  <ul className="space-y-2 text-sm text-lavender">
                    {(data.resume_strengths || []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Icon name="check-circle" className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold mb-2">Relevant Experience Highlights</p>
                  <ul className="space-y-2 text-sm text-lavender">
                    {(data.relevant_experience_highlights || []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Icon name="sparkles" className="w-4 h-4 text-accentViolet shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </GlassCard>

              <GlassCard className="p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Formatting &amp; Improvement Areas</h3>
                <div>
                  <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold mb-2">Formatting &amp; Readability Issues</p>
                  {(data.formatting_issues || []).length ? (
                    <ul className="space-y-2 text-sm text-lavender">
                      {data.formatting_issues.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Icon name="alert" className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-emerald-300">Clean structure — no major ATS formatting blockers detected.</p>
                  )}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-accentPink font-semibold mb-2">Areas Requiring Improvement</p>
                  <ul className="space-y-2 text-sm text-lavender">
                    {(data.areas_requiring_improvement || []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Icon name="arrow-right" className="w-4 h-4 text-accentPink shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </GlassCard>
            </div>

            {/* Actionable AI Recommendations */}
            <GlassCard className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Personalized AI Recommendations</h3>
              <div className="space-y-3">
                {(data.ai_recommendations || []).map((rec, i) => (
                  <div key={i} className="rounded-xl bg-navy/60 border border-accentViolet/25 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <h4 className="text-sm font-semibold text-white">{rec.title}</h4>
                      <div className="flex items-center gap-2">
                        <Badge variant="violet">{rec.category}</Badge>
                        <Badge variant={rec.priority === 'High' ? 'pink' : 'blue'}>{rec.priority} Priority</Badge>
                      </div>
                    </div>
                    <p className="text-sm text-white/90">{rec.action}</p>
                    <p className="text-xs text-lavender/85 mt-1.5">
                      <span className="text-accentPink font-medium">Why it matters:</span> {rec.why_it_matters}
                    </p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // FEATURE 2: AI RESUME UPGRADER
  // =========================================================================
  const ResumeUpgraderView = ({ session, report, generatedResume, onReportCreated, onResumeGenerated, onGoHome, notify }) => {
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [acceptedIds, setAcceptedIds] = useState({});
    const [clarifications, setClarifications] = useState({});
    const [customSummary, setCustomSummary] = useState('');
    const [extraSkills, setExtraSkills] = useState([]);

    const data = report?.payload;

    useEffect(() => {
      if (data?.suggestions) {
        const init = {};
        data.suggestions.forEach((s) => {
          init[s.id] = true;
        });
        setAcceptedIds(init);
        setCustomSummary(data.improved_summary || '');
        setExtraSkills([]);
      }
    }, [report?.id]);

    if (!session?.has_documents) {
      return <EmptyFeatureGate title="AI Resume Upgrader" onGoHome={onGoHome} />;
    }

    const handleRunUpgrader = async () => {
      setLoading(true);
      try {
        const res = await window.CareerAPI.runUpgrader();
        onReportCreated(res);
        notify('Resume upgrade analysis ready!', 'success');
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    const toggleSuggestion = (id, accept) => {
      setAcceptedIds((prev) => ({ ...prev, [id]: accept }));
    };

    const handleSetAll = (val) => {
      const next = {};
      (data?.suggestions || []).forEach((s) => {
        next[s.id] = val;
      });
      setAcceptedIds(next);
    };

    const toggleSkill = (skill) => {
      setExtraSkills((prev) =>
        prev.includes(skill) ? prev.filter((x) => x !== skill) : [...prev, skill]
      );
    };

    const handleGenerate = async () => {
      setGenerating(true);
      try {
        const acceptedList = Object.entries(acceptedIds)
          .filter(([, v]) => v)
          .map(([k]) => k);
        const gen = await window.CareerAPI.generateResume({
          report_id: report?.id,
          accepted_suggestion_ids: acceptedList,
          clarifications,
          custom_summary: customSummary,
          additional_skills: extraSkills,
        });
        onResumeGenerated(gen);
        notify('Improved resume generated! Ready to download as PDF or DOCX.', 'success');
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setGenerating(false);
      }
    };

    const acceptedCount = Object.values(acceptedIds).filter(Boolean).length;

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Badge variant="violet" className="mb-2">
              <Icon name="sparkles" className="w-3.5 h-3.5" /> Feature 2 · Truthful Optimization
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold text-white">AI Resume Upgrader</h2>
            <p className="text-sm text-lavender mt-1">
              Strengthen your wording, action verbs, and JD alignment without inventing qualifications.
            </p>
          </div>
          <button
            onClick={handleRunUpgrader}
            disabled={loading}
            className="px-5 py-3 rounded-xl btn-gradient text-sm font-semibold text-white inline-flex items-center gap-2 self-start disabled:opacity-60"
          >
            <Icon name={data ? 'refresh' : 'sparkles'} className="w-4 h-4" />
            {data ? 'Re-analyze Resume' : 'Upgrade My Resume'}
          </button>
        </div>

        {loading && (
          <LoadingOrb
            title="Analyzing Every Resume Section..."
            subtitle="Evaluating summary, experience bullets, projects, action verbs, skills, and keyword alignment."
          />
        )}

        {!loading && !data && (
          <GlassCard className="p-8 md:p-10 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-vibrantPurple/50 to-accentPink/40 border border-accentViolet/40 flex items-center justify-center mb-4">
              <Icon name="sparkles" className="w-8 h-8 text-accentPink" />
            </div>
            <h3 className="text-xl font-semibold text-white">Personalized Resume Enhancement</h3>
            <p className="text-sm text-lavender max-w-lg mx-auto mt-2">
              Get side-by-side Original vs. Improved bullet points, summary rewrites, and keyword recommendations strictly grounded in your real experience.
            </p>
            <button onClick={handleRunUpgrader} className="mt-6 px-7 py-3.5 rounded-xl btn-gradient font-semibold text-sm text-white inline-flex items-center gap-2">
              <Icon name="sparkles" className="w-4 h-4" /> Analyze &amp; Suggest Upgrades
            </button>
          </GlassCard>
        )}

        {!loading && data && (
          <div className="space-y-6">
            {/* Section A: Current Resume Analysis */}
            <GlassCard className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Badge variant="blue" className="mb-1">Section A · Audit</Badge>
                  <h3 className="text-xl font-semibold text-white">Current Resume Analysis</h3>
                </div>
                <p className="text-xs text-lavender max-w-md">{data.overall_readiness_note}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {(data.area_evaluations || []).map((area, idx) => (
                  <div key={idx} className="rounded-xl bg-navy/60 border border-white/10 p-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-white truncate">{area.area}</span>
                      <Badge
                        variant={
                          area.rating === 'Strong'
                            ? 'emerald'
                            : area.rating === 'Good'
                            ? 'blue'
                            : area.rating === 'Missing'
                            ? 'pink'
                            : 'amber'
                        }
                        className="px-2 py-0.5 text-[10px]"
                      >
                        {area.rating}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-lavender/85 leading-snug">{area.notes}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                <div className="rounded-xl bg-navy/55 border border-emerald-400/20 p-4">
                  <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold mb-2">Resume Strengths</p>
                  <ul className="space-y-1.5 text-xs text-lavender">
                    {(data.current_analysis?.strengths || []).map((x, i) => <li key={i}>• {x}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl bg-navy/55 border border-amber-400/20 p-4">
                  <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold mb-2">Weak Descriptions</p>
                  <ul className="space-y-1.5 text-xs text-lavender">
                    {(data.current_analysis?.weak_descriptions || []).map((x, i) => <li key={i}>• {x}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl bg-navy/55 border border-accentPink/25 p-4">
                  <p className="text-xs uppercase tracking-wider text-accentPink font-semibold mb-2">Missing Info &amp; Keywords</p>
                  <ul className="space-y-1.5 text-xs text-lavender">
                    {(data.current_analysis?.missing_information || []).map((x, i) => <li key={i}>• {x}</li>)}
                  </ul>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {(data.current_analysis?.missing_job_keywords || []).map((k, i) => (
                      <Badge key={i} variant="pink" className="text-[10px] px-2 py-0.5">{k}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Section B: AI-Powered Improvement Suggestions */}
            <GlassCard className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <Badge variant="pink" className="mb-1">Section B · Accept or Reject</Badge>
                  <h3 className="text-xl font-semibold text-white">
                    AI-Powered Improvement Suggestions ({acceptedCount}/{(data.suggestions || []).length} accepted)
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSetAll(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 transition"
                  >
                    Accept All
                  </button>
                  <button
                    onClick={() => handleSetAll(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-lavender border border-white/15 transition"
                  >
                    Reject All
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {(data.suggestions || []).map((sug) => {
                  const accepted = !!acceptedIds[sug.id];
                  return (
                    <div
                      key={sug.id}
                      className={`rounded-2xl p-5 border transition-all ${
                        accepted
                          ? 'bg-indigoDark/65 border-accentViolet/45 shadow-glow'
                          : 'bg-navy/50 border-white/10 opacity-75'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <Badge variant="violet">{sug.section}</Badge>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleSuggestion(sug.id, true)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                              accepted
                                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                                : 'bg-white/5 text-lavender hover:bg-white/10 border border-white/10'
                            }`}
                          >
                            <Icon name="check" className="w-3.5 h-3.5" /> Accept
                          </button>
                          <button
                            onClick={() => toggleSuggestion(sug.id, false)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                              !accepted
                                ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                                : 'bg-white/5 text-lavender hover:bg-white/10 border border-white/10'
                            }`}
                          >
                            <Icon name="x" className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="rounded-xl bg-navy/70 border border-white/10 p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-lavender/70 font-semibold mb-1.5">Original Content</p>
                          <p className="text-sm text-lavender/90 leading-relaxed">{sug.original}</p>
                        </div>
                        <div className="rounded-xl bg-gradient-to-br from-electricBlue/20 to-accentPink/15 border border-accentPink/35 p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-accentPink font-semibold mb-1.5">Improved Content</p>
                          <p className="text-sm text-white leading-relaxed">{sug.improved}</p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-lavender">
                        <p>
                          <strong className="text-white">Why it&apos;s better:</strong> {sug.why_better}
                        </p>
                        <p>
                          <strong className="text-accentPink">JD alignment:</strong> {sug.jd_alignment}
                        </p>
                      </div>

                      {sug.missing_info_question && (
                        <div className="mt-3 pt-3 border-t border-white/10">
                          <label className="block text-xs text-amber-300 font-medium mb-1.5">
                            Clarifying Question (only add if true): {sug.missing_info_question}
                          </label>
                          <input
                            type="text"
                            value={clarifications[sug.id] || ''}
                            onChange={(e) =>
                              setClarifications((prev) => ({ ...prev, [sug.id]: e.target.value }))
                            }
                            placeholder="Optional: enter real detail or metric you achieved..."
                            className="w-full rounded-xl bg-navy/80 border border-white/15 px-3.5 py-2 text-xs text-white placeholder-lavender/50 focus:outline-none focus:border-accentPink"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </GlassCard>

            {/* Summary Editor + Skills & Keyword Optimization */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GlassCard className="p-6 space-y-3">
                <h3 className="text-lg font-semibold text-white">Tailored Professional Summary</h3>
                <p className="text-xs text-lavender">Review or refine your summary before generating the final resume.</p>
                <textarea
                  rows={5}
                  value={customSummary}
                  onChange={(e) => setCustomSummary(e.target.value)}
                  className="w-full rounded-xl bg-navy/75 border border-accentViolet/30 p-3.5 text-sm text-white focus:outline-none focus:border-accentPink"
                />
              </GlassCard>

              <GlassCard className="p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Skills &amp; Keyword Optimization</h3>
                <div>
                  <p className="text-xs text-emerald-300 font-semibold mb-1.5">Existing Skills to Spotlight</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(data.skills_optimization?.highlight_these_existing_skills || []).map((s, i) => (
                      <Badge key={i} variant="emerald">{s}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-amber-300 font-semibold mb-1.5">
                    JD Skills Missing From Resume (click only if you genuinely possess them)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(data.skills_optimization?.suggested_skills_to_learn_or_verify || []).map((s, i) => {
                      const selected = extraSkills.includes(s);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleSkill(s)}
                          className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                            selected
                              ? 'bg-accentPink/25 border-accentPink text-white'
                              : 'bg-navy/70 border-white/15 text-lavender hover:border-accentViolet/50'
                          }`}
                        >
                          {selected ? '✓ ' : '+ '}
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-xs text-lavender/85">{data.skills_optimization?.recommended_grouping}</p>
              </GlassCard>
            </div>

            {/* Generate & Download Action Bar */}
            <GlassCard className="p-6 flex flex-col md:flex-row items-center justify-between gap-4 border-accentPink/35">
              <div>
                <h3 className="text-lg font-semibold text-white">Ready to Export Your Upgraded Resume?</h3>
                <p className="text-xs text-lavender mt-1">
                  Combines your verified resume details with {acceptedCount} accepted improvement{acceptedCount === 1 ? '' : 's'}.
                </p>
              </div>
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="px-6 py-3.5 rounded-xl btn-gradient font-semibold text-sm text-white inline-flex items-center gap-2 shrink-0 disabled:opacity-60"
              >
                <Icon name="sparkles" className="w-4 h-4" />
                {generating ? 'Building Resume...' : 'Generate Improved Resume'}
              </button>
            </GlassCard>

            {/* Generated Resume Preview & Downloads */}
            {generatedResume && (
              <GlassCard className="p-6 space-y-5 border-emerald-400/35 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <Badge variant="emerald" className="mb-1">Ready for Download</Badge>
                    <h3 className="text-xl font-semibold text-white">{generatedResume.title}</h3>
                    <p className="text-xs text-lavender mt-0.5">
                      Applied {generatedResume.structured?.applied_count ?? 0} upgrades while preserving all factual information.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={`/api/upgrader/download/${encodeURIComponent(generatedResume.id)}/pdf`}
                      className="px-4 py-2.5 rounded-xl btn-gradient text-xs font-semibold text-white inline-flex items-center gap-2"
                    >
                      <Icon name="download" className="w-4 h-4" /> Download PDF
                    </a>
                    <a
                      href={`/api/upgrader/download/${encodeURIComponent(generatedResume.id)}/docx`}
                      className="px-4 py-2.5 rounded-xl bg-indigoDark hover:bg-electricBlue/50 border border-accentViolet/45 text-xs font-semibold text-white inline-flex items-center gap-2 transition"
                    >
                      <Icon name="download" className="w-4 h-4" /> Download DOCX
                    </a>
                  </div>
                </div>

                {/* Live Document Preview */}
                <div className="rounded-2xl bg-white text-slate-900 p-6 md:p-8 shadow-inner space-y-4 max-h-[520px] overflow-y-auto">
                  <div className="border-b border-slate-200 pb-3">
                    <h4 className="text-xl font-bold text-slate-900">{generatedResume.structured?.full_name}</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      {(generatedResume.structured?.contact || []).join('  |  ')}
                    </p>
                  </div>
                  {generatedResume.structured?.summary && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">Professional Summary</h5>
                      <p className="text-sm text-slate-700 leading-relaxed">{generatedResume.structured.summary}</p>
                    </div>
                  )}
                  {(generatedResume.structured?.skills || []).length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">Technical &amp; Core Skills</h5>
                      <p className="text-sm text-slate-700">{generatedResume.structured.skills.join(', ')}</p>
                    </div>
                  )}
                  {(generatedResume.structured?.experience || []).length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1.5">Work Experience</h5>
                      <div className="space-y-3">
                        {generatedResume.structured.experience.map((exp, i) => (
                          <div key={i}>
                            <p className="text-sm font-semibold text-slate-900">
                              {[exp.role, exp.company].filter(Boolean).join(' — ')}
                              {exp.period ? <span className="font-normal text-slate-500 text-xs ml-2">({exp.period})</span> : null}
                            </p>
                            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1 mt-1">
                              {(exp.bullets || []).map((b, j) => <li key={j}>{b}</li>)}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {(generatedResume.structured?.projects || []).length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1.5">Projects</h5>
                      <div className="space-y-2.5">
                        {generatedResume.structured.projects.map((p, i) => (
                          <div key={i}>
                            <p className="text-sm font-semibold text-slate-900">
                              {p.name}
                              {p.technologies ? <span className="font-normal text-slate-500 text-xs ml-2">({p.technologies})</span> : null}
                            </p>
                            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1 mt-1">
                              {(p.bullets || []).map((b, j) => <li key={j}>{b}</li>)}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {(generatedResume.structured?.education || []).length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">Education</h5>
                      {generatedResume.structured.education.map((ed, i) => (
                        <p key={i} className="text-sm text-slate-700">
                          <strong>{[ed.degree, ed.institution].filter(Boolean).join(' — ')}</strong>
                          {ed.period ? ` (${ed.period})` : ''}
                          {ed.details ? ` — ${ed.details}` : ''}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </GlassCard>
            )}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // FEATURE 3: AI MOCK INTERVIEW
  // =========================================================================
  const MockInterviewView = ({ session, initialInterview, onInterviewUpdated, onGoHome, notify }) => {
    const [difficulty, setDifficulty] = useState('Intermediate');
    const [interviewType, setInterviewType] = useState('Mixed');
    const [numQuestions, setNumQuestions] = useState(10);
    const [interview, setInterview] = useState(initialInterview || null);
    const [answer, setAnswer] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [starting, setStarting] = useState(false);
    const [elapsed, setElapsed] = useState(initialInterview?.elapsed_seconds || 0);
    const [listening, setListening] = useState(false);
    const [autoSpeak, setAutoSpeak] = useState(!!session?.settings?.voice_auto_speak);

    const chatEndRef = useRef(null);
    const recognitionRef = useRef(null);

    useEffect(() => {
      if (initialInterview) {
        setInterview(initialInterview);
        setElapsed(initialInterview.elapsed_seconds || 0);
      }
    }, [initialInterview?.id]);

    useEffect(() => {
      if (!interview || interview.status !== 'active') return;
      const timer = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(timer);
    }, [interview?.id, interview?.status]);

    useEffect(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [interview?.messages?.length, submitting]);

    const speakText = (text) => {
      if (!window.speechSynthesis || !text) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.0;
      window.speechSynthesis.speak(utter);
    };

    if (!session?.has_documents) {
      return <EmptyFeatureGate title="AI Mock Interview" onGoHome={onGoHome} />;
    }

    const formatTime = (sec) => {
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      return `${m}:${s}`;
    };

    const handleStart = async () => {
      setStarting(true);
      try {
        const res = await window.CareerAPI.startInterview({
          difficulty,
          interview_type: interviewType,
          num_questions: numQuestions,
        });
        setInterview(res);
        setElapsed(0);
        onInterviewUpdated(res);
        if (autoSpeak && res.messages?.[0]?.question) {
          speakText(res.messages[0].question);
        }
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setStarting(false);
      }
    };

    const handleSendAnswer = async (e) => {
      if (e) e.preventDefault();
      if (!answer.trim() || submitting) return;
      if (listening && recognitionRef.current) {
        recognitionRef.current.stop();
        setListening(false);
      }
      const userAnswer = answer.trim();
      setAnswer('');
      setSubmitting(true);

      // Optimistic message append so UI feels responsive immediately
      const optimistic = {
        ...interview,
        messages: [
          ...interview.messages,
          { role: 'candidate', content: userAnswer, question_number: interview.current_index },
        ],
      };
      setInterview(optimistic);

      try {
        const updated = await window.CareerAPI.submitInterviewAnswer({
          interview_id: interview.id,
          answer: userAnswer,
          elapsed_seconds: elapsed,
        });
        setInterview(updated);
        onInterviewUpdated(updated);
        const latestMsg = updated.messages?.[updated.messages.length - 1];
        if (autoSpeak && latestMsg?.question) {
          speakText(latestMsg.question);
        }
      } catch (err) {
        setInterview(interview);
        setAnswer(userAnswer);
        notify(err.message, 'error');
      } finally {
        setSubmitting(false);
      }
    };

    const handleFinishEarly = async () => {
      if (!interview || submitting) return;
      setSubmitting(true);
      try {
        const updated = await window.CareerAPI.finishInterview({
          interview_id: interview.id,
          elapsed_seconds: elapsed,
        });
        setInterview(updated);
        onInterviewUpdated(updated);
        notify('Final interview evaluation report generated!', 'success');
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setSubmitting(false);
      }
    };

    const toggleMic = () => {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        notify('Voice input is not supported in this browser. Please type your response.', 'error');
        return;
      }
      if (listening && recognitionRef.current) {
        recognitionRef.current.stop();
        setListening(false);
        return;
      }
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-US';
      rec.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript + ' ';
        }
        setAnswer((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    };

    // SETUP VIEW
    if (!interview) {
      return (
        <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
          <div>
            <Badge variant="pink" className="mb-2">
              <Icon name="mic" className="w-3.5 h-3.5" /> Feature 3 · Realistic Practice
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold text-white">AI Mock Interview</h2>
            <p className="text-sm text-lavender mt-1">
              Practice a personalized interview tailored to{' '}
              <span className="text-white font-medium">{session.profile_analysis?.jd_profile?.target_job_title || 'your target role'}</span>.
            </p>
          </div>

          {starting ? (
            <LoadingOrb
              title="Preparing Your Interview Room..."
              subtitle="Reviewing your resume and job description to craft tailored opening questions."
            />
          ) : (
            <GlassCard className="p-6 md:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-lavender font-semibold mb-2.5">
                    Difficulty Level
                  </label>
                  <div className="space-y-2">
                    {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setDifficulty(lvl)}
                        className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium border transition ${
                          difficulty === lvl
                            ? 'bg-gradient-to-r from-electricBlue/60 to-vibrantPurple/60 border-accentPink/60 text-white shadow-glow'
                            : 'bg-navy/60 border-white/10 text-lavender hover:border-accentViolet/40'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-lavender font-semibold mb-2.5">
                    Interview Type
                  </label>
                  <div className="space-y-2">
                    {['Technical', 'HR', 'Behavioral', 'Mixed'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setInterviewType(t)}
                        className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium border transition ${
                          interviewType === t
                            ? 'bg-gradient-to-r from-electricBlue/60 to-vibrantPurple/60 border-accentPink/60 text-white shadow-glow'
                            : 'bg-navy/60 border-white/10 text-lavender hover:border-accentViolet/40'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-lavender font-semibold mb-2.5">
                    Number of Questions
                  </label>
                  <div className="space-y-2">
                    {[5, 10, 15].map((n) => (
                      <button
                        key={n}
                        onClick={() => setNumQuestions(n)}
                        className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium border transition ${
                          numQuestions === n
                            ? 'bg-gradient-to-r from-electricBlue/60 to-vibrantPurple/60 border-accentPink/60 text-white shadow-glow'
                            : 'bg-navy/60 border-white/10 text-lavender hover:border-accentViolet/40'
                        }`}
                      >
                        {n} Questions
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-white/10">
                <label className="inline-flex items-center gap-2.5 text-sm text-lavender cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => setAutoSpeak(e.target.checked)}
                    className="rounded accent-accentPink w-4 h-4"
                  />
                  Read AI questions aloud automatically (Text-to-Speech)
                </label>

                <button
                  onClick={handleStart}
                  className="px-7 py-3.5 rounded-xl btn-gradient font-semibold text-sm text-white inline-flex items-center justify-center gap-2"
                >
                  <Icon name="mic" className="w-4 h-4" /> Start Mock Interview
                </button>
              </div>
            </GlassCard>
          )}
        </div>
      );
    }

    // FINAL INTERVIEW REPORT VIEW
    if (interview.status === 'completed' && interview.final_report) {
      const rep = interview.final_report;
      return (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <Badge variant="emerald" className="mb-2">Interview Completed</Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-white">Mock Interview Performance Report</h2>
              <p className="text-sm text-lavender mt-1">
                {interview.difficulty} · {interview.interview_type} · Duration {formatTime(interview.elapsed_seconds || elapsed)}
              </p>
            </div>
            <button
              onClick={() => setInterview(null)}
              className="px-5 py-3 rounded-xl btn-gradient text-sm font-semibold text-white inline-flex items-center gap-2 self-start"
            >
              <Icon name="refresh" className="w-4 h-4" /> Restart Interview
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <GlassCard className="p-6 flex flex-col items-center justify-center text-center">
              <CircularScoreRing score={rep.overall_score} size={172} strokeWidth={13} label="Interview Score" />
              <Badge variant="pink" className="mt-4">{rep.readiness_level}</Badge>
            </GlassCard>

            <GlassCard className="p-6 lg:col-span-2 space-y-4">
              <h3 className="text-lg font-semibold text-white">Performance Summary</h3>
              <p className="text-sm text-lavender leading-relaxed">{rep.performance_summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <ProgressBar value={rep.technical_knowledge_score} label="Technical Knowledge" />
                <ProgressBar value={rep.communication_score} label="Communication" />
                <ProgressBar value={rep.confidence_clarity_score} label="Confidence & Clarity" accent="pink" />
                <ProgressBar value={rep.problem_solving_score} label="Problem Solving" />
              </div>
            </GlassCard>
          </div>

          {/* Strong & Weak Answers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GlassCard className="p-6 space-y-3">
              <h3 className="text-lg font-semibold text-white">Strong Answers</h3>
              <ul className="space-y-2 text-sm text-lavender">
                {(rep.strong_answers || []).map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Icon name="check-circle" className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>

            <GlassCard className="p-6 space-y-3">
              <h3 className="text-lg font-semibold text-white">Weak Answers &amp; Suggested Improvements</h3>
              <ul className="space-y-2 text-sm text-lavender">
                {(rep.weak_answers || []).map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Icon name="alert" className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-white/10">
                <p className="text-xs uppercase tracking-wider text-accentPink font-semibold mb-2">Key Improvements</p>
                <ul className="space-y-1.5 text-xs text-lavender">
                  {(rep.suggested_improvements || []).map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
            </GlassCard>
          </div>

          {/* Question-by-Question Evaluation */}
          <GlassCard className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Question-by-Question Evaluation</h3>
            <div className="space-y-3">
              {(rep.question_evaluations || []).map((qe, i) => (
                <div key={i} className="rounded-xl bg-navy/60 border border-white/10 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">
                      Q{qe.question_number}: {qe.question}
                    </span>
                    <Badge variant={qe.score >= 75 ? 'emerald' : qe.score >= 55 ? 'violet' : 'pink'}>
                      {qe.score}/100 · {qe.verdict}
                    </Badge>
                  </div>
                  <p className="text-xs text-lavender/80 italic">Your answer: {qe.answer_excerpt}</p>
                  <p className="text-sm text-lavender leading-relaxed">{qe.feedback}</p>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Study Topics & Preparation Plan */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GlassCard className="p-6 space-y-3">
              <h3 className="text-lg font-semibold text-white">Recommended Topics to Study</h3>
              <div className="space-y-2.5">
                {(rep.recommended_study_topics || []).map((t, i) => (
                  <div key={i} className="rounded-xl bg-navy/60 border border-accentViolet/25 p-3.5">
                    <p className="text-sm font-semibold text-accentPink">{t.topic}</p>
                    <p className="text-xs text-lavender mt-1">{t.reason}</p>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="p-6 space-y-3">
              <h3 className="text-lg font-semibold text-white">Personalized Preparation Plan</h3>
              <div className="space-y-2.5">
                {(rep.preparation_plan || []).map((p, i) => (
                  <div key={i} className="rounded-xl bg-navy/60 border border-white/10 p-3.5 flex items-start gap-3">
                    <Badge variant="violet" className="shrink-0">{p.step}</Badge>
                    <p className="text-sm text-lavender">{p.focus}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      );
    }

    // ACTIVE CHAT INTERVIEW ROOM
    const answeredCount = (interview.evaluations || []).length;
    const progressPct = Math.round((answeredCount / interview.num_questions) * 100);

    return (
      <div className="space-y-4 animate-fade-in max-w-4xl mx-auto">
        {/* Top Interview Status Bar */}
        <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl btn-gradient flex items-center justify-center">
              <Icon name="mic" className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">AI Mock Interview</h2>
                <Badge variant="pink">{interview.difficulty}</Badge>
                <Badge variant="violet">{interview.interview_type}</Badge>
              </div>
              <p className="text-xs text-lavender mt-0.5">
                Question {Math.min(interview.current_index, interview.num_questions)} of {interview.num_questions}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-xl bg-navy/80 border border-white/10 flex items-center gap-2 text-xs font-mono text-lavender">
              <Icon name="clock" className="w-3.5 h-3.5 text-accentPink" />
              {formatTime(elapsed)}
            </div>
            <button
              onClick={() => setAutoSpeak(!autoSpeak)}
              className={`p-2 rounded-xl border text-xs transition ${
                autoSpeak
                  ? 'bg-accentPink/20 border-accentPink/50 text-accentPink'
                  : 'bg-navy/70 border-white/15 text-lavender hover:text-white'
              }`}
              title="Toggle voice narration"
            >
              <Icon name="volume" className="w-4 h-4" />
            </button>
            {answeredCount > 0 && (
              <button
                onClick={handleFinishEarly}
                disabled={submitting}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
              >
                Finish &amp; View Report
              </button>
            )}
          </div>

          <div className="w-full">
            <ProgressBar value={progressPct} />
          </div>
        </GlassCard>

        {/* Rounded Chat Interface (inspired by reference dark purple/pink UI) */}
        <GlassCard className="rounded-3xl p-4 md:p-6 flex flex-col h-[560px]">
          <div className="flex-1 overflow-y-auto space-y-5 pr-2">
            {(interview.messages || []).map((msg, idx) => {
              const isAI = msg.role === 'interviewer';
              return (
                <div
                  key={idx}
                  className={`flex flex-col ${isAI ? 'items-start' : 'items-end'} animate-fade-in`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        isAI
                          ? 'bg-accentPink/20 text-accentPink border border-accentPink/40'
                          : 'bg-electricBlue/40 text-indigo-200 border border-indigo-400/40'
                      }`}
                    >
                      {isAI ? 'AI Interviewer' : 'Candidate'}
                    </span>
                    {msg.question_focus && (
                      <span className="text-[11px] text-lavender/75">{msg.question_focus}</span>
                    )}
                  </div>

                  <div
                    className={`max-w-[88%] md:max-w-[78%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed space-y-2.5 ${
                      isAI
                        ? 'bg-indigoDark/80 border border-accentViolet/30 text-white rounded-tl-sm shadow-glow'
                        : 'bg-gradient-to-br from-electricBlue/75 to-vibrantPurple/75 border border-white/15 text-white rounded-tr-sm'
                    }`}
                  >
                    {msg.feedback && (
                      <div className="rounded-xl bg-navy/70 border border-accentPink/25 p-3 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-accentPink">Answer Evaluation</span>
                          <span className="font-bold text-white">{msg.feedback.score}/100</span>
                        </div>
                        <p className="text-lavender">{msg.feedback.constructive_feedback}</p>
                      </div>
                    )}

                    {msg.content && <p className="text-lavender whitespace-pre-line">{msg.content}</p>}

                    {msg.question && (
                      <div className="pt-1 flex items-start justify-between gap-2">
                        <p className="text-white font-medium">
                          <span className="text-accentPink font-semibold mr-1.5">
                            Q{msg.question_number}:
                          </span>
                          {msg.question}
                        </p>
                        <button
                          type="button"
                          onClick={() => speakText(msg.question)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-lavender/80 hover:text-white shrink-0"
                          title="Read question aloud"
                        >
                          <Icon name="volume" className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {submitting && (
              <div className="flex flex-col items-start animate-fade-in">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-accentPink/20 text-accentPink border border-accentPink/40 mb-1.5">
                  AI Interviewer
                </span>
                <div className="rounded-2xl rounded-tl-sm bg-indigoDark/80 border border-accentViolet/30 px-4 py-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-accentPink typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-accentViolet typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-electricBlue typing-dot" />
                  <span className="text-xs text-lavender ml-1">Evaluating response...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Answer Composer */}
          <form onSubmit={handleSendAnswer} className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-end gap-2.5">
              <button
                type="button"
                onClick={toggleMic}
                className={`p-3 rounded-xl border transition shrink-0 ${
                  listening
                    ? 'bg-accentPink/25 border-accentPink text-accentPink shadow-pinkGlow'
                    : 'bg-navy/80 border-white/15 text-lavender hover:text-white hover:border-accentViolet/50'
                }`}
                title={listening ? 'Stop voice recording' : 'Speak your answer'}
              >
                <Icon name="mic" className="w-5 h-5" />
              </button>

              <textarea
                rows={2}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendAnswer();
                  }
                }}
                placeholder="Type your interview answer here (Press Enter to send, Shift+Enter for new line)..."
                className="flex-1 rounded-2xl bg-navy/80 border border-accentViolet/30 px-4 py-3 text-sm text-white placeholder-lavender/50 focus:outline-none focus:border-accentPink resize-none"
              />

              <button
                type="submit"
                disabled={!answer.trim() || submitting}
                className="px-5 py-3 rounded-xl btn-gradient font-semibold text-sm text-white inline-flex items-center gap-2 shrink-0 disabled:opacity-50"
              >
                <span>Send</span>
                <Icon name="arrow-right" className="w-4 h-4" />
              </button>
            </div>
          </form>
        </GlassCard>
      </div>
    );
  };

  return {
    ATSCheckerView,
    ResumeUpgraderView,
    MockInterviewView,
  };
})();
