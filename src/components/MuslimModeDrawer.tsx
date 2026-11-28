import React, { useEffect, useState } from "react";
import { X, Bell, BellOff, MapPin, Loader2, ExternalLink } from "lucide-react";
import { PrayerTimes } from "../types/ucat";
import { safeFetchJson } from "../lib/safeFetchJson";

interface MuslimModeDrawerProps {
  open: boolean;
  onClose: () => void;
  enabled: boolean;
  onToggleEnabled: (val: boolean) => void;
  alertsEnabled: boolean;
  onToggleAlerts: (val: boolean) => void;
  times: PrayerTimes;
  onChangeTimes: (next: PrayerTimes) => void;
  activeAlert: string | null;
  onDismissAlert: () => void;
}

const PRAYER_LABELS: Array<{ key: keyof PrayerTimes; label: string }> = [
  { key: "fajr", label: "Fajr" },
  { key: "zuhr", label: "Zuhr" },
  { key: "asr", label: "Asr" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isha", label: "Isha" },
];

export const MuslimModeDrawer: React.FC<MuslimModeDrawerProps> = ({
  open,
  onClose,
  enabled,
  onToggleEnabled,
  alertsEnabled,
  onToggleAlerts,
  times,
  onChangeTimes,
  activeAlert,
  onDismissAlert,
}) => {
  const [nextPrayerLabel, setNextPrayerLabel] = useState("");
  const [mosqueLoading, setMosqueLoading] = useState(false);
  const [mosqueResult, setMosqueResult] = useState<{
    text: string;
    places: Array<{ title: string; uri: string }>;
  } | null>(null);
  const [mosqueError, setMosqueError] = useState("");

  useEffect(() => {
    const computeNext = () => {
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      let found: { label: string; diff: number } | null = null;
      for (const p of PRAYER_LABELS) {
        const [hh, mm] = (times[p.key] || "00:00").split(":").map(Number);
        if (Number.isNaN(hh) || Number.isNaN(mm)) continue;
        const pMins = hh * 60 + mm;
        if (pMins >= nowMins) {
          found = { label: p.label, diff: pMins - nowMins };
          break;
        }
      }
      if (!found) {
        const [hh, mm] = (times.fajr || "05:00").split(":").map(Number);
        const fajrMins = hh * 60 + mm;
        found = { label: "Fajr", diff: 24 * 60 - nowMins + fajrMins };
      }
      const hrs = Math.floor(found.diff / 60);
      const mins = found.diff % 60;
      setNextPrayerLabel(`${found.label} in ${hrs}h ${mins}m`);
    };
    computeNext();
    const id = setInterval(computeNext, 30000);
    return () => clearInterval(id);
  }, [times]);

  const handleFindMosques = () => {
    setMosqueLoading(true);
    setMosqueError("");
    const runSearch = async (lat?: number, lng?: number) => {
      try {
        const { ok, data } = await safeFetchJson<{
          text: string;
          places: Array<{ title: string; uri: string }>;
        }>("/api/ai/maps", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: "Find nearby mosques or prayer rooms close to me with walking distance.",
            latitude: lat,
            longitude: lng,
          }),
        });
        if (!ok) throw new Error(data.error || "Unable to fetch nearby mosques");
        setMosqueResult(data);
      } catch (err) {
        setMosqueError(err instanceof Error ? err.message : "Search failed.");
      } finally {
        setMosqueLoading(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => runSearch(pos.coords.latitude, pos.coords.longitude),
        () => runSearch()
      );
    } else {
      runSearch();
    }
  };

  return (
    <>
      {activeAlert && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-emerald-700 text-white rounded-xl p-4 shadow-2xl border border-emerald-500 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Prayer Time Reminder</p>
            <p className="text-xs text-emerald-100 mt-0.5">{activeAlert}</p>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="px-2.5 py-1 text-xs font-medium bg-white/20 hover:bg-white/30 rounded-lg shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Muslim Mode — Daily Prayer Schedule
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Next prayer: <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400">{nextPrayerLabel}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Enable Muslim Mode
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Show daily Salah schedule & countdown while studying
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleEnabled(!enabled)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    enabled
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {enabled ? "Active" : "Off"}
                </button>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  {alertsEnabled ? (
                    <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <BellOff className="w-4 h-4 text-slate-400" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Prayer Time Alerts
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Trigger gentle chime & banner when each time arrives
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAlerts(!alertsEnabled)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    alertsEnabled
                      ? "bg-sky-600 text-white"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {alertsEnabled ? "Alerts On" : "Alerts Off"}
                </button>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Set Your Local 5 Daily Prayer Times
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {PRAYER_LABELS.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {item.label}
                      </span>
                      <input
                        type="time"
                        value={times[item.key]}
                        onChange={(e) =>
                          onChangeTimes({ ...times, [item.key]: e.target.value })
                        }
                        className="font-mono text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded px-2 py-1"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <button
                  type="button"
                  onClick={handleFindMosques}
                  disabled={mosqueLoading}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-60 transition-opacity"
                >
                  {mosqueLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5" />
                  )}
                  Find Nearby Mosques (Google Maps)
                </button>

                {mosqueError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{mosqueError}</p>
                )}

                {mosqueResult && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {mosqueResult.text}
                    </p>
                    {mosqueResult.places.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {mosqueResult.places.map((pl, idx) => (
                          <a
                            key={idx}
                            href={pl.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 hover:underline font-medium"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span>{pl.title}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
