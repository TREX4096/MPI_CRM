import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Never returns a public link: a fresh, short-lived signed URL is minted on
// every request and the browser is redirected straight to it.
export async function GET(_request: Request, { params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: user } = await supabase.auth.getUser();
  if (!user.user) {
    return NextResponse.redirect(new URL("/login", _request.url));
  }

  const { data: document, error } = await supabase
    .from("documents")
    .select("storage_bucket, storage_path, original_filename")
    .eq("id", documentId)
    .single();
  if (error || !document) {
    return NextResponse.json({ error: "Not found or access denied." }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(document.storage_bucket)
    .createSignedUrl(document.storage_path, 60, { download: document.original_filename });
  if (signError || !signed) {
    return NextResponse.json({ error: signError?.message ?? "Could not create download link." }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}
