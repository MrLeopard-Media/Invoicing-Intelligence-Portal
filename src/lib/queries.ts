import "server-only";
import { cache } from "react";
import { requireContext } from "./auth";
import { supabase } from "./supabase/server";
import type { Entity, Service, Check } from "./portal";
async function read<T>(
  rpc: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  await requireContext();
  const { data, error } = await (await supabase()).rpc(rpc, args);
  if (error) throw new Error("Could not load workspace data.");
  return data as T;
}
export const directory = cache(() => read<Entity[]>("portal_directory"));
export const services = cache((company: string, buy = false) =>
  read<Service[]>("portal_services", { p_company: company, p_buy: buy }),
);
export const checks = cache((id: string | null = null, page = 1) =>
  read<Check[]>("portal_checks", { p_id: id, p_page: page }),
);
