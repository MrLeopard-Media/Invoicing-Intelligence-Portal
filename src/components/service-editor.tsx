"use client";
import { Catalog } from "./catalog";
import { propose } from "@/app/suggestion";
import { useActionState, useRef, useTransition, useState } from "react";
import { saveService } from "@/app/workflow";
import { Feedback } from "./forms";
import type { Entity, Service } from "@/lib/portal";
export function ServiceEditor({
  entities,
  company,
  service,
  assist = false,
}: {
  assist?: boolean;
  entities: Entity[];
  company: string;
  service?: Service;
}) {
  const [state, action, pending] = useActionState(saveService, {});
  const fixed = !!service,
    locked = service?.locked;
  const form = useRef<HTMLFormElement>(null);
  const [busy, start] = useTransition(),
    [notice, setNotice] = useState("");
  function setValue(name: string, value: string) {
    const input = form.current?.elements.namedItem(name);
    if (
      input instanceof HTMLInputElement ||
      input instanceof HTMLTextAreaElement
    )
      input.value = value;
  }
  function suggest() {
    const data = new FormData(form.current!);
    if (
      !window.confirm(
        "Send the registered activities of both companies and the evidence text to Google Gemini? This will replace the draft wording. Nothing is published until you save.",
      )
    )
      return;
    start(async () => {
      const input = {
        seller: data.get("seller"),
        buyer: data.get("buyer"),
        evidence: data.get("evidence"),
      };
      const response = await propose(input);
      if (!response.draft) {
        setNotice(response.error ?? "Could not prepare a draft.");
        return;
      }
      const current = new FormData(form.current!);
      if ([...data].some(([k, v]) => current.get(k) !== v)) {
        setNotice("Inputs changed. Generate a new draft.");
        return;
      }
      for (const key of [
        "title",
        "category",
        "sales",
        "expenses",
        "rationale",
      ] as const)
        setValue(key, response.draft[key]);
      setNotice(
        "Draft from " +
          response.model +
          " · Check the wording and evidence before saving. Source quote “" +
          response.draft.quote +
          "”",
      );
    });
  }
  return (
    <form ref={form} action={action} className="form-grid work-form">
      {service && (
        <>
          <input type="hidden" name="id" value={service.id} />
          <input type="hidden" name="version" value={service.version} />
        </>
      )}
      {(["seller", "buyer"] as const).map((k) => (
        <label key={k}>
          {k === "seller" ? "Seller" : "Buyer"}
          <select
            name={k}
            required
            defaultValue={service?.[k] ?? (k === "seller" ? company : "")}
          >
            <option disabled value="">
              Select company
            </option>
            {entities
              .filter((e) => !fixed || e.id === service[k])
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} · {e.country}
                </option>
              ))}
          </select>
        </label>
      ))}
      {!fixed && (
        <>
          <Catalog
            onSelect={(v) => {
              setValue("evidence", v);
              setNotice("Excerpt added. Review the source text below.");
            }}
          />
          <label className="span-2">
            Source or evidence reference
            <textarea
              name="evidence"
              maxLength={1600}
              required
              rows={3}
              placeholder="Paste supporting text or pick an excerpt above."
            />
          </label>
          {assist && (
            <div className="span-2">
              <button
                type="button"
                disabled={busy}
                className="button secondary"
                onClick={suggest}
              >
                {busy ? "Preparing draft…" : "Draft from evidence with Gemini"}
              </button>
            </div>
          )}
          {notice && (
            <p role="status" className="notice span-2">
              {notice}
            </p>
          )}
        </>
      )}
      {(["title", "category"] as const).map((k) => (
        <label key={k}>
          {k === "title" ? "Service title" : "Category"}
          <input
            readOnly={locked}
            name={k}
            defaultValue={service?.[k]}
            maxLength={120}
            required
          />
        </label>
      ))}
      {(["sales", "expenses", "rationale", "evidence"] as const).map((k, i) =>
        k === "evidence" && !fixed ? null : (
          <label key={k}>
            {
              [
                "Sales description",
                "Expense description",
                "Why this pairing makes sense",
                "Source or evidence reference",
              ][i]
            }
            <textarea
              readOnly={locked}
              name={k}
              defaultValue={service?.[k]}
              required
              rows={3}
              maxLength={1600}
              placeholder={
                i < 2
                  ? "Up to two paragraphs"
                  : i === 2
                    ? "Explain the buyer’s business need"
                    : "Catalog page, contract or dated record"
              }
            />
          </label>
        ),
      )}
      <label>
        Availability
        <select name="state" defaultValue={service?.state ?? "active"}>
          {["active", "blocked", "retired"]
            .filter((s) => !locked || s === service?.state)
            .map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
        </select>
      </label>
      {!locked && (
        <label className="check">
          <input type="checkbox" name="locked" />
          Lock this revision
        </label>
      )}
      <div className="span-2">
        <Feedback state={state} />
        <button disabled={pending || busy} className="button primary">
          {pending
            ? "Saving…"
            : locked
              ? "Unlock for editing"
              : service
                ? "Save new revision"
                : "Save mapping"}
        </button>
      </div>
    </form>
  );
}
