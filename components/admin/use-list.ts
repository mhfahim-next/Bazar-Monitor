"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminResult } from "@/app/admin/actions";
import { useAdmin } from "./admin-context";

const OFFLINE = "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।";

/** Loads something for the admin, and goes back to the sign-in form when the session has ended. `load` must be stable. */
export function useData<T>(load: () => Promise<AdminResult<T>>) {
  const { lost } = useAdmin();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async (stillWanted: () => boolean = () => true) => {
    setLoading(true);
    const res = await load().catch(() => ({ error: OFFLINE }) as AdminResult<T>);
    if (!stillWanted()) return;
    setLoading(false);
    if (res.signedOut) lost();
    else if (res.error !== undefined) setError(res.error);
    else { setData(res.data as T); setError(""); }
  }, [load, lost]);
  useEffect(() => {
    let wanted = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the data is set after the server has answered
    reload(() => wanted);
    return () => { wanted = false; };
  }, [reload]);
  return { data, setData, error, setError, loading, reload };
}

/** A list with changes the admin can make to it. */
export function useList<T>(load: () => Promise<AdminResult<T[]>>) {
  const { lost, refresh } = useAdmin();
  const { data: rows, setData: setRows, error, setError, reload } = useData<T[]>(load);

  /** Runs one change. True when it worked. */
  const run = async (work: Promise<AdminResult<unknown>>) => {
    const res = await work.catch(() => ({ error: OFFLINE }) as AdminResult<unknown>);
    if (res.signedOut) lost();
    setError(res.error ?? "");
    if (!res.error) refresh();
    return !res.error;
  };
  return { rows, setRows, error, setError, reload, run };
}
