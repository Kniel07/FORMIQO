import { useId, useRef, useState } from 'react';
import type { RateMode, Settings } from '../domain/types';
import type { RateCheck } from '../storage/useLatestMeralcoRate';
import { rateStatusText } from './RateStatus';
import { BAMBU_A1_AVG_WATTS } from '../domain/defaults';
import { formatPeso } from '../domain/format';
import type { Backup } from '../storage/storage';
import { parseBackup } from '../storage/storage';
import { isNativeApp, saveTextFile } from '../platform';
import { NumberField } from './NumberField';
import { ConfirmButton } from './ConfirmButton';

interface Props {
  settings: Settings;
  onChange: (next: Settings) => void;
  rateCheck: RateCheck;
  onRefreshRate: () => void;
  buildBackup: () => Backup;
  onRestore: (backup: Backup) => void;
}

const MERALCO_RATES_URL = 'https://company.meralco.com.ph/news-and-advisories/rates-archives';

export function SettingsPanel({ settings, onChange, rateCheck, onRefreshRate, buildBackup, onRestore }: Props) {
  const labelId = useId();
  const printerId = useId();
  const status = rateStatusText(settings, rateCheck);
  const auto = settings.meralcoRateMode === 'auto';
  const setMode = (meralcoRateMode: RateMode) => onChange({ ...settings, meralcoRateMode });
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const exportBackup = async () => {
    try {
      const done = await saveTextFile(
        `formiqo-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(buildBackup(), null, 2),
      );
      if (done) setBackupMsg({ kind: 'ok', text: isNativeApp() ? 'Backup ready. Save it somewhere safe.' : 'Backup downloaded.' });
    } catch (err) {
      console.error('[formiqo] Backup failed', err);
      setBackupMsg({ kind: 'warn', text: 'Could not create the backup file.' });
    }
  };

  const [pending, setPending] = useState<Backup | null>(null);

  const importBackup = async (file: File) => {
    try {
      setPending(parseBackup(await file.text()));
      setBackupMsg(null);
    } catch (err) {
      setBackupMsg({ kind: 'warn', text: err instanceof Error ? err.message : 'Could not read that file.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="stack">
      <section className="card">
        <h2>Electricity (Meralco)</h2>
        <div className="segmented" role="radiogroup" aria-label="Rate source">
          <label className={auto ? 'on' : undefined}>
            <input type="radio" name="rate-mode" checked={auto} onChange={() => setMode('auto')} />
            Auto (latest Meralco rate)
          </label>
          <label className={!auto ? 'on' : undefined}>
            <input type="radio" name="rate-mode" checked={!auto} onChange={() => setMode('manual')} />
            Manual
          </label>
        </div>

        {auto ? (
          <div className="stack tight">
            <p className="big-rate">
              {formatPeso(settings.meralcoRatePerKwh)}<small>/kWh · {settings.meralcoRateLabel || '—'}</small>
            </p>
            <p className={`${status.tone} small`} role="status">{status.text}</p>
            <p className="muted small">
              The app checks for the latest rate every time it opens. The published rate is refreshed daily from{' '}
              {rateCheck.state === 'ok' && rateCheck.data.sourceUrl ? (
                <a href={rateCheck.data.sourceUrl} target="_blank" rel="noreferrer">Meralco</a>
              ) : (
                <a href={MERALCO_RATES_URL} target="_blank" rel="noreferrer">Meralco</a>
              )}
              . Switch to Manual if you want to set it yourself.
            </p>
            <div className="actions">
              <button className="btn small" onClick={onRefreshRate} disabled={rateCheck.state === 'checking'}>
                Check now
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="muted small">
              Use the overall rate per kWh for your customer type from the{' '}
              <a href={MERALCO_RATES_URL} target="_blank" rel="noreferrer">Meralco rate advisory</a>.
            </p>
            <div className="grid-2">
              <NumberField
                label="Rate per kWh"
                prefix="₱"
                value={settings.meralcoRatePerKwh}
                onChange={(meralcoRatePerKwh) => onChange({ ...settings, meralcoRatePerKwh })}
              />
              <div className="field">
                <label htmlFor={labelId}>Billing month</label>
                <input
                  id={labelId}
                  type="text"
                  value={settings.meralcoRateLabel}
                  placeholder="e.g. Dec 2026"
                  onChange={(e) => onChange({ ...settings, meralcoRateLabel: e.target.value })}
                />
              </div>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2>Printer &amp; filament</h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor={printerId}>Printer</label>
            <input
              id={printerId}
              type="text"
              value={settings.printerName}
              onChange={(e) => onChange({ ...settings, printerName: e.target.value })}
            />
          </div>
          <NumberField
            label="Waste & failed-print allowance"
            suffix="%"
            value={settings.defaultWastePct}
            onChange={(defaultWastePct) => onChange({ ...settings, defaultWastePct })}
            hint="Default for new projects, as % of filament cost. Covers failed prints, purge and spool ends. Raise it per project for multicolour AMS lite prints."
          />
          <NumberField
            label="Default printer power"
            suffix="W"
            value={settings.defaultPrinterWatts}
            onChange={(defaultPrinterWatts) => onChange({ ...settings, defaultPrinterWatts })}
            hint={`Used for new projects. Bambu Lab A1 averages about ${BAMBU_A1_AVG_WATTS} W printing PLA; use average draw, not the power supply rating.`}
          />
        </div>
      </section>

      <section className="card">
        <h2>Business costs (per print)</h2>
        <p className="muted small">
          Added to every print's production cost. They are not shown on the calculator, so change them here.
        </p>
        <div className="grid-2">
          <NumberField
            label="Machine allowance"
            prefix="₱"
            value={settings.defaultMachineAllowance}
            onChange={(defaultMachineAllowance) => onChange({ ...settings, defaultMachineAllowance })}
            hint="Depreciation & maintenance per print"
          />
          <NumberField
            label="Labor / handling"
            prefix="₱"
            value={settings.defaultLabor}
            onChange={(defaultLabor) => onChange({ ...settings, defaultLabor })}
          />
          <NumberField
            label="Packaging"
            prefix="₱"
            value={settings.defaultPackaging}
            onChange={(defaultPackaging) => onChange({ ...settings, defaultPackaging })}
          />
          <NumberField
            label="Default target profit margin"
            suffix="%"
            hint="Starting margin for new projects; you can change it on the calculator"
            value={settings.defaultTargetMarginPct}
            onChange={(defaultTargetMarginPct) => onChange({ ...settings, defaultTargetMarginPct: Math.min(defaultTargetMarginPct, 95) })}
          />
        </div>
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p className="muted small">
          Your data is stored on this device only. Download a backup to keep it safe or move it to another device.
        </p>
        <div className="actions">
          <button className="btn" onClick={() => void exportBackup()}>{isNativeApp() ? 'Save / share backup' : 'Download backup'}</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Restore from backup…</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importBackup(file);
            }}
          />
        </div>
        {pending && (
          <div className="confirm-box" role="alert">
            <p className="small">
              Replace everything with this backup ({pending.filaments.length} filaments, {pending.projects.length} projects)?
              Your current data will be overwritten.
            </p>
            <div className="actions">
              <ConfirmButton
                className="btn small primary"
                confirmLabel="Yes, replace"
                onConfirm={() => {
                  onRestore(pending);
                  setBackupMsg({ kind: 'ok', text: `Restored ${pending.filaments.length} filaments and ${pending.projects.length} projects.` });
                  setPending(null);
                }}
              >
                Restore
              </ConfirmButton>
              <button className="btn small" onClick={() => setPending(null)}>Cancel</button>
            </div>
          </div>
        )}
        {backupMsg && <p className={`${backupMsg.kind} small`} role="status">{backupMsg.text}</p>}
      </section>
    </div>
  );
}
