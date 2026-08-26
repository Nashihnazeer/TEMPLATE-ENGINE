"use client";

import { useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const bucket = "fitnesscoachtemplate-media";

export function SupabaseMediaUpload({ label, value, onUploaded, accept = "image/*,video/*" }: { label: string; value?: string; accept?: string; onUploaded: (url: string, kind: "image" | "video") => void }) {
  const [file, setFile] = useState<File>();
  const [status, setStatus] = useState<string>();
  const [uploading, setUploading] = useState(false);

  const upload = async () => {
    if (!file) { setStatus("Choose a file first."); return; }
    if (!isSupabaseConfigured) { setStatus("Supabase is not configured."); return; }
    setUploading(true); setStatus(undefined);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/media", { method: "POST", body: formData });
      const payload = await response.json() as { url?: string; kind?: "image" | "video"; error?: string };
      if (!response.ok || !payload.url || !payload.kind) { setStatus(`Upload failed: ${payload.error ?? "Unknown upload error."}`); return; }
      onUploaded(payload.url, payload.kind);
      setStatus("Uploaded to Supabase."); setFile(undefined);
    } catch (error) { setStatus(`Upload failed: ${error instanceof Error ? error.message : "Network request failed."}`); }
    finally { setUploading(false); }
  };

  return <div className="mt-4"><p className="text-sm font-semibold">{label}</p>{value && <p className="mt-1 truncate text-xs text-emerald-700">Uploaded: {value}</p>}<div className="mt-2 flex flex-wrap items-center gap-2"><label className="inline-flex min-h-[48px] cursor-pointer items-center rounded-xl border border-black/10 px-3 text-sm font-semibold hover:bg-stone-50">Browse<input type="file" accept={accept} className="sr-only" onChange={(event) => { setFile(event.target.files?.[0]); setStatus(undefined); }} /></label><span className="max-w-[140px] truncate text-xs opacity-60">{file?.name ?? "No file selected"}</span><button type="button" onClick={() => void upload()} disabled={!file || uploading} className="min-h-[48px] rounded-xl bg-[#1C2922] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{uploading ? "Uploading…" : "Upload"}</button></div>{status && <p role="status" className={`mt-2 text-xs ${status.startsWith("Upload failed") || status.includes("not configured") ? "text-red-700" : "text-emerald-700"}`}>{status}</p>}</div>;
}
