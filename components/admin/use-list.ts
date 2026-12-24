"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminResult } from "@/app/admin/actions";

/** Loads a list for the admin, and says so when the session has ended. `load` must be stable. */
export function useList<T>(load: () => Promise<AdminResult<T[]>>, onLost: () => void) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    const res = await load().catch(() => ({ error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।" }) as AdminResult<T[]>);
    if (res.data) { setRows(res.data); setError(""); } else if (res.signedOut) onLost(); else setError(res.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onLost only changes state in the parent
  }, [load]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is set after the server has answered
  useEffect(() => { reload(); }, [reload]);

  /** Runs one change. True when it worked. */
  const run = async (work: Promise<AdminResult<unknown>>) => {
    const res = await work.catch(() => ({ error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।" }) as AdminResult<unknown>);
    if (res.signedOut) onLost();
    setError(res.error ?? "");
    return !res.error;
  };
  return { rows, setRows, error, setError, reload, run };
}
