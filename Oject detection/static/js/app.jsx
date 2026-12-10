(() => {
  const { useState, useEffect, useCallback } = React;
  const { Icon, Sidebar, Toast, LoadingOrb } = window.CareerUI;
  const { ATSCheckerView, ResumeUpgraderView, MockInterviewView } = window.CareerFeatures;
  const { HomeDashboardView, MyResumeView, MyReportsView, SettingsView } = window.CareerPages;

  const App = () => {
    const [activeTab, setActiveTab] = useState('home');
    const [mobileOpen, setMobileOpen] = useState(false);
    const [bootLoading, setBootLoading] = useState(true);
    const [session, setSession] = useState(null);
    const [reports, setReports] = useState([]);
    const [activeATS, setActiveATS] = useState(null);
    const [activeUpgrader, setActiveUpgrader] = useState(null);
    const [activeGenResume, setActiveGenResume] = useState(null);
    const [activeInterview, setActiveInterview] = useState(null);
    const [toast, setToast] = useState(null);

    const notify = useCallback((message, type = 'success') => {
      setToast({ message, type, id: Date.now() });
    }, []);

    useEffect(() => {
      if (!toast) return;
      const t = setTimeout(() => setToast(null), 4800);
      return () => clearTimeout(t);
    }, [toast]);

    const loadSessionAndReports = useCallback(async () => {
      try {
        const [sess, repRes] = await Promise.all([
          window.CareerAPI.getSession(),
          window.CareerAPI.listReports(),
        ]);
        setSession(sess);
        setReports(repRes.reports || []);
        setActiveATS(sess.latest_ats || null);
        setActiveUpgrader(sess.latest_upgrader || null);
        setActiveGenResume(sess.latest_generated_resume || null);
        setActiveInterview(sess.latest_interview || null);
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setBootLoading(false);
      }
    }, [notify]);

    useEffect(() => {
      loadSessionAndReports();
    }, [loadSessionAndReports]);

    const handleProfileAnalyzed = async () => {
      setActiveATS(null);
      setActiveUpgrader(null);
      setActiveGenResume(null);
      setActiveInterview(null);
      await loadSessionAndReports();
    };

    const handleReportCreated = async (report) => {
      if (report.report_type === 'ats') setActiveATS(report);
      if (report.report_type === 'upgrader') {
        setActiveUpgrader(report);
        setActiveGenResume(null);
      }
      await loadSessionAndReports();
    };

    const handleOpenReport = (rep) => {
      if (rep.report_type === 'ats') {
        setActiveATS(rep);
        setActiveTab('ats');
      } else if (rep.report_type === 'upgrader') {
        setActiveUpgrader(rep);
        setActiveTab('upgrader');
      } else if (rep.report_type === 'interview') {
        setActiveInterview({
          id: rep.id,
          difficulty: rep.payload?.setup?.difficulty || 'Intermediate',
          interview_type: rep.payload?.setup?.interview_type || 'Mixed',
          num_questions: rep.payload?.setup?.num_questions || 10,
          elapsed_seconds: rep.payload?.setup?.elapsed_seconds || 0,
          status: 'completed',
          final_report: rep.payload?.report,
          messages: [],
          evaluations: [],
        });
        setActiveTab('interview');
      }
    };

    return (
      <div className="min-h-screen relative flex flex-col lg:flex-row">
        {/* Ambient background glowing orbs */}
        <div className="orb-glow w-96 h-96 bg-electricBlue/30 -top-24 -left-24" />
        <div className="orb-glow w-80 h-80 bg-accentPink/20 top-1/3 -right-24" />

        <Sidebar
          activeTab={activeTab}
          onSelect={setActiveTab}
          session={session}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0 relative z-10">
          {/* Mobile Header */}
          <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-navy/85 backdrop-blur-xl border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg btn-gradient flex items-center justify-center">
                <Icon name="sparkles" className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-white text-sm">CareerNova AI</span>
            </div>
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-lg bg-white/5 text-lavender hover:text-white"
            >
              <Icon name="menu" className="w-5 h-5" />
            </button>
          </header>

          <main className="flex-1 p-4 sm:p-6 md:p-8 lg:p-10 max-w-7xl w-full mx-auto">
            {bootLoading ? (
              <div className="pt-16">
                <LoadingOrb title="Loading CareerNova AI..." subtitle="Restoring your career workspace" />
              </div>
            ) : (
              <>
                {activeTab === 'home' && (
                  <HomeDashboardView
                    session={session}
                    onProfileAnalyzed={handleProfileAnalyzed}
                    onNavigate={setActiveTab}
                    notify={notify}
                  />
                )}
                {activeTab === 'resume' && (
                  <MyResumeView
                    session={session}
                    onDocumentsDeleted={loadSessionAndReports}
                    onGoHome={() => setActiveTab('home')}
                    notify={notify}
                  />
                )}
                {activeTab === 'ats' && (
                  <ATSCheckerView
                    session={session}
                    report={activeATS}
                    onReportCreated={handleReportCreated}
                    onGoHome={() => setActiveTab('home')}
                    notify={notify}
                  />
                )}
                {activeTab === 'upgrader' && (
                  <ResumeUpgraderView
                    session={session}
                    report={activeUpgrader}
                    generatedResume={activeGenResume}
                    onReportCreated={handleReportCreated}
                    onResumeGenerated={(g) => {
                      setActiveGenResume(g);
                      loadSessionAndReports();
                    }}
                    onGoHome={() => setActiveTab('home')}
                    notify={notify}
                  />
                )}
                {activeTab === 'interview' && (
                  <MockInterviewView
                    session={session}
                    initialInterview={activeInterview}
                    onInterviewUpdated={(iv) => {
                      setActiveInterview(iv);
                      if (iv?.status === 'completed') loadSessionAndReports();
                    }}
                    onGoHome={() => setActiveTab('home')}
                    notify={notify}
                  />
                )}
                {activeTab === 'reports' && (
                  <MyReportsView
                    reports={reports}
                    onOpenReport={handleOpenReport}
                    onDeleteReport={(id) => {
                      setReports((prev) => prev.filter((r) => r.id !== id));
                      loadSessionAndReports();
                    }}
                    onRefresh={loadSessionAndReports}
                    notify={notify}
                  />
                )}
                {activeTab === 'settings' && (
                  <SettingsView
                    session={session}
                    onSettingsUpdated={(s) => setSession((prev) => ({ ...prev, settings: s }))}
                    onPurged={() => {
                      setActiveATS(null);
                      setActiveUpgrader(null);
                      setActiveGenResume(null);
                      setActiveInterview(null);
                      loadSessionAndReports();
                      setActiveTab('home');
                    }}
                    notify={notify}
                  />
                )}
              </>
            )}
          </main>
        </div>

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  };

  ReactDOM.createRoot(document.getElementById('root')).render(<App />);
})();
