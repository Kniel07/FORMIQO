import { useEffect, useState } from 'react';
import type { Filament, SavedProject, Settings } from './domain/types';
import { seedFilaments } from './domain/defaults';
import { STORAGE_KEYS, loadFilaments, loadProjects, loadSettings, type Backup } from './storage/storage';
import { usePersistentState } from './storage/usePersistentState';
import { useLatestMeralcoRate } from './storage/useLatestMeralcoRate';
import { RateChip } from './components/RateStatus';
import { isNativeApp } from './platform';
import { Calculator } from './components/Calculator';
import { FilamentLibrary } from './components/FilamentLibrary';
import { SavedProjects } from './components/SavedProjects';
import { SettingsPanel } from './components/SettingsPanel';

type Tab = 'calculator' | 'filaments' | 'projects' | 'settings';

const TABS: { id: Tab; label: string }[] = [
  { id: 'calculator', label: 'Calculator' },
  { id: 'filaments', label: 'Filament Prices' },
  { id: 'projects', label: 'Saved Projects' },
  { id: 'settings', label: 'Settings' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('calculator');
  const [filaments, setFilaments] = usePersistentState<Filament[]>(STORAGE_KEYS.filaments, () =>
    loadFilaments(() => seedFilaments(new Date().toISOString())),
  );
  const [settings, setSettings] = usePersistentState<Settings>(STORAGE_KEYS.settings, loadSettings);
  const [projects, setProjects] = usePersistentState<SavedProject[]>(STORAGE_KEYS.projects, loadProjects);
  const { check: rateCheck, refresh: refreshRate } = useLatestMeralcoRate();

  // In auto mode, adopt the published rate whenever it changes.
  useEffect(() => {
    if (settings.meralcoRateMode !== 'auto' || rateCheck.state !== 'ok') return;
    const { ratePerKwh, label, checkedAt } = rateCheck.data;
    if (
      settings.meralcoRatePerKwh !== ratePerKwh ||
      settings.meralcoRateLabel !== label ||
      settings.meralcoRateCheckedAt !== checkedAt
    ) {
      setSettings((s) => ({ ...s, meralcoRatePerKwh: ratePerKwh, meralcoRateLabel: label, meralcoRateCheckedAt: checkedAt }));
    }
  }, [rateCheck, settings, setSettings]);

  // Bumping this remounts the calculator after a restore so it picks up new data.
  const [calcKey, setCalcKey] = useState(0);

  const restore = (b: Backup) => {
    setFilaments(b.filaments);
    setSettings(b.settings);
    setProjects(b.projects);
    setCalcKey((k) => k + 1);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="logo" aria-hidden="true">▲</span>
          <div>
            <h1>Formiqo</h1>
            <p>3D print costing</p>
          </div>
        </div>
        <RateChip settings={settings} check={rateCheck} />
      </header>

      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'projects' && projects.length > 0 && <span className="badge">{projects.length}</span>}
          </button>
        ))}
      </nav>

      <main>
        {/* Calculator stays mounted (hidden) so an in-progress costing survives tab switches. */}
        <div hidden={tab !== 'calculator'}>
          <Calculator
            key={calcKey}
            filaments={filaments}
            settings={settings}
            onSave={(p) => setProjects((prev) => [...prev, p])}
            onGoToFilaments={() => setTab('filaments')}
          />
        </div>
        {tab === 'filaments' && <FilamentLibrary filaments={filaments} onChange={setFilaments} />}
        {tab === 'projects' && (
          <SavedProjects projects={projects} onDelete={(id) => setProjects((prev) => prev.filter((p) => p.id !== id))} />
        )}
        {tab === 'settings' && (
          <SettingsPanel
            settings={settings}
            onChange={setSettings}
            rateCheck={rateCheck}
            onRefreshRate={refreshRate}
            buildBackup={() => ({
              app: 'formiqo',
              version: 1,
              exportedAt: new Date().toISOString(),
              filaments,
              settings,
              projects,
            })}
            onRestore={restore}
          />
        )}
      </main>

      <footer className="app-footer muted small">
        Production cost = filament + waste allowance + electricity
        (W ÷ 1000 × hours × ₱/kWh) + machine + labor + packaging. Suggested price = cost ÷ (1 − margin). Data is saved in
        this {isNativeApp() ? 'app' : 'browser'}. Version {__APP_VERSION__}.
      </footer>
    </div>
  );
}
