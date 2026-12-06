import { NextResponse } from "next/server";
import pdf from "pdf-parse";
import { createClient } from "@/lib/supabase/server";
import { parseResumeWithAI } from "@/lib/ai/resume-parser";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rolesRaw = (formData.get("targetRoles") as string | null) ?? "";
    const targetRoles = rolesRaw
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);

    if (!file) {
      return NextResponse.json({ error: "Resume PDF is required" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const pdfData = await pdf(buffer);
    const rawText = pdfData.text?.trim() ?? "";

    if (!rawText) {
      return NextResponse.json(
        { error: "Could not extract text from PDF" },
        { status: 422 }
      );
    }

    const filePath = `${user.id}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .upload(filePath, buffer, { contentType: file.type || "application/pdf" });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const parsedProfile = await parseResumeWithAI(rawText, targetRoles);

    // Deactivate prior resumes for this user
    await supabase
      .from("resumes")
      .update({ is_active: false })
      .eq("user_id", user.id);

    const { data: resumeRow, error: insertError } = await supabase
      .from("resumes")
      .insert({
        user_id: user.id,
        file_path: filePath,
        file_name: file.name,
        raw_text: rawText,
        parsed_profile: parsedProfile,
        is_active: true,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    if (targetRoles.length > 0) {
      await supabase
        .from("profiles")
        .update({ target_roles: targetRoles, updated_at: new Date().toISOString() })
        .eq("id", user.id);
    }

    return NextResponse.json({ resume: resumeRow });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse resume";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
