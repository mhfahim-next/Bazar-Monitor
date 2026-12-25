"use client";

import { createContext, useContext } from "react";
import type { AdminOverview } from "@/lib/types";

/** What every admin page shares. `lost` goes back to the sign-in form, `refresh` counts again what is waiting. */
export type AdminShared = { overview: AdminOverview | null; overviewError: string; refresh: () => void; lost: () => void };

export const AdminContext = createContext<AdminShared | null>(null);
export const useAdmin = () => useContext(AdminContext)!;
