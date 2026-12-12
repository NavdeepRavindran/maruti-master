import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseClient";

// DELETE /api/documents/[id]?permanent=true|false
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const admin = supabaseAdmin;
  const { searchParams } = new URL(request.url);
  const permanent = searchParams.get("permanent") === "true";

  try {
    if (!admin) throw new Error("No supabaseAdmin");

    // Get document details before deletion/tagging
    const { data: docInfo } = await admin
      .from("documents")
      .select("client_id, file_url, name")
      .eq("id", id)
      .maybeSingle();

    const clientId = docInfo?.client_id;

    if (permanent) {
      // 1. Remove physical file from storage
      if (docInfo?.file_url) {
        const storagePath = docInfo.file_url.includes("/documents/")
          ? docInfo.file_url.split("/documents/")[1]
          : docInfo.file_url;

        if (storagePath) {
          await admin.storage.from("documents").remove([storagePath]).catch(() => {});
        }
      }

      // 2. Permanently delete DB record
      const { error: deleteError } = await admin
        .from("documents")
        .delete()
        .eq("id", id);

      if (deleteError) throw deleteError;
    } else {
      // Soft-delete to Document Recycle Bin by tagging name
      const baseName = (docInfo?.name || "").replace(/^\[RECYCLE_BIN\]\s*/, "").trim();
      const taggedName = `[RECYCLE_BIN] ${baseName}`;
      const { error: tagErr } = await admin
        .from("documents")
        .update({ name: taggedName })
        .eq("id", id);

      if (tagErr) throw tagErr;
    }

    // Re-evaluate client's status if any KYC document was deleted
    if (clientId) {
      try {
        const { data: remDocs } = await admin
          .from("documents")
          .select("category, name, file_name")
          .eq("client_id", clientId);

        const hasRemainingKyc = (remDocs || []).some(
          (d: any) =>
            (d as any).is_deleted !== true &&
            (d as any).is_deleted !== "true" &&
            !(typeof d.name === "string" && d.name.startsWith("[RECYCLE_BIN]")) &&
            (
              d.category === "CKYC" ||
              d.category === "KYC / Identity" ||
              d.category === "KYC" ||
              /ckyc|kyc|aadhaar|pan/i.test(d.name || "") ||
              /ckyc|kyc|aadhaar|pan/i.test(d.file_name || "")
            )
        );

        if (!hasRemainingKyc) {
          const { data: cl } = await admin
            .from("clients")
            .select("status")
            .eq("id", clientId)
            .maybeSingle();
          if (cl && cl.status === "Active") {
            await admin
              .from("clients")
              .update({ status: "Pending" })
              .eq("id", clientId);
          }
        }
      } catch (checkErr) {
        console.warn("Failed to update client status after document deletion:", checkErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: permanent ? "Document permanently deleted" : "Document moved to Recycle Bin",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete document" }, { status: 500 });
  }
}

// PUT /api/documents/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const admin = supabaseAdmin;

  try {
    if (!admin) throw new Error("No supabaseAdmin");
    const body = await request.json();
    const updatePayload: Record<string, any> = {};
    if (typeof body.name === "string" && body.name.trim()) {
      updatePayload.name = body.name.trim();
    }
    if (typeof body.category === "string" && body.category.trim()) {
      updatePayload.category = body.category.trim();
    }
    if (body.family_member_id !== undefined) {
      updatePayload.family_member_id = body.family_member_id || null;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const { data: updated, error } = await admin
      .from("documents")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Re-evaluate client status if KYC category was updated
    if (updated?.client_id) {
      try {
        const { data: allDocs } = await admin
          .from("documents")
          .select("category, name, file_name")
          .eq("client_id", updated.client_id);

        const hasKyc = (allDocs || []).some(
          (d: any) =>
            (d as any).is_deleted !== true &&
            (d as any).is_deleted !== "true" &&
            !(typeof d.name === "string" && d.name.startsWith("[RECYCLE_BIN]")) &&
            (
              d.category === "CKYC" ||
              d.category === "KYC / Identity" ||
              d.category === "KYC" ||
              /ckyc|kyc|aadhaar|pan/i.test(d.name || "") ||
              /ckyc|kyc|aadhaar|pan/i.test(d.file_name || "")
            )
        );

        const { data: cl } = await admin
          .from("clients")
          .select("status")
          .eq("id", updated.client_id)
          .maybeSingle();

        if (cl && cl.status !== "Inactive") {
          const targetStatus = hasKyc ? "Active" : "Pending";
          if (cl.status !== targetStatus) {
            await admin
              .from("clients")
              .update({ status: targetStatus })
              .eq("id", updated.client_id);
          }
        }
      } catch {}
    }

    return NextResponse.json({ success: true, document: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update document" }, { status: 500 });
  }
}