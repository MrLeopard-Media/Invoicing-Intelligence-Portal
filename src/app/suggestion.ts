"use server";
import { requireAdmin } from "@/lib/auth";
import { supabase } from "@/lib/supabase/server";
import { demoMode } from "@/lib/config";
import { parseSuggestion, suggestionRequest } from "@/lib/suggestions";
import { z } from "zod";
export async function propose(input: unknown) {
  await requireAdmin();
  const parsed = z
    .object({
      seller: z.uuid(),
      buyer: z.uuid(),
      evidence: z.string().trim().min(12).max(1600),
    })
    .safeParse(input);
  if (!parsed.success || parsed.data.seller === parsed.data.buyer)
    return {
      error:
        "Choose a seller and buyer and add a specific source excerpt first.",
    };
  const key = process.env.GEMINI_API_KEY,
    model = process.env.GEMINI_MODEL;
  if (demoMode() || !key || !model || !/^gemini-[a-z0-9.-]+$/.test(model))
    return {
      error:
        "Draft assistance is unavailable. You can enter a mapping manually.",
    };
  const { seller, buyer, evidence } = parsed.data;
  const client = await supabase();
  const [s, b] = await Promise.all(
    [seller, buyer].map((p_id) => client.rpc("portal_company", { p_id })),
  );
  if (!s.data || !b.data || s.data.archived_at || b.data.archived_at)
    return { error: "These company profiles are unavailable." };
  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        model +
        ":generateContent",
      {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(
          suggestionRequest(
            s.data.profile.registered_activities,
            b.data.profile.registered_activities,
            evidence,
          ),
        ),
      },
    );
    if (!response.ok) throw Error();
    const data = await response.json();
    const draft = parseSuggestion(
      data.candidates[0].content.parts
        .filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text: string }) => p.text)
        .join(""),
      evidence,
    );
    if (!draft)
      return {
        error:
          "The sources do not support a specific mapping. Add stronger evidence before trying again.",
      };
    return { draft, model };
  } catch {
    return {
      error:
        "No verified draft was returned. Check the source and provider configuration or enter the service manually.",
    };
  }
}
