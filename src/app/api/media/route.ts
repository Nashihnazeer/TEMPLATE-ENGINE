import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const bucket = "fitnesscoachtemplate-media";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return NextResponse.json({ error: "Supabase environment variables are missing on the server." }, { status: 500 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "No upload file was received." }, { status: 400 });
    if (file.size === 0) return NextResponse.json({ error: "The selected file is empty." }, { status: 400 });
    if (file.size > 50 * 1024 * 1024) return NextResponse.json({ error: "This file is larger than 50 MB. Compress it or upload a smaller version." }, { status: 413 });

    const extension = file.name.split(".").pop()?.toLowerCase() || "file";
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/\.[^.]+$/, "");
    const path = `uploads/${Date.now()}-${crypto.randomUUID()}-${safeName}.${extension}`;
    const supabase = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    // Convert the browser File to a Node buffer before sending it onward. This
    // avoids an unreliable stream handoff for multipart video uploads in Node.
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const { error } = await supabase.storage.from(bucket).upload(path, fileBuffer, { cacheControl: "3600", upsert: false, contentType: file.type });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl, kind: file.type.startsWith("video/") ? "video" : "image" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected upload error.";
    return NextResponse.json({ error: `Server upload failed: ${message}` }, { status: 500 });
  }
}
