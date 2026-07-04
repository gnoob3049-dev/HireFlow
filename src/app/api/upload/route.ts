import { writeFile, mkdir } from "fs/promises";
import path from "path";
import {
  requireUser,
  authErrorResponse,
} from "@/lib/session";
import { db } from "@/lib/db";
import {
  parseJsonArray,
  stringifyJsonArray,
} from "@/lib/json";
import { parseResume, type ParsedResume } from "@/lib/ai";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const UPLOAD_URL_PREFIX = "/uploads";

function sanitizeFilename(name: string): string {
  // Keep only alphanumerics, dash, underscore, dot. Replace spaces with dash.
  const base = name.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9._-]/g, "");
  return base || "file";
}

function isPdfBuffer(buf: Uint8Array): boolean {
  // %PDF magic bytes
  return (
    buf.length >= 4 &&
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46
  );
}

function bufferToText(buf: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: false }).decode(buf);
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireUser();

    const formData = await request.formData();
    const file = formData.get("file");
    const type = (formData.get("type") as string | null) ?? undefined;

    if (!file || !(file instanceof File)) {
      return bad("No file provided");
    }

    // Ensure upload dir exists
    await mkdir(UPLOAD_DIR, { recursive: true });

    const sanitized = sanitizeFilename(file.name || "file");
    const filename = `${Date.now()}-${sanitized}`;
    const filePath = path.join(UPLOAD_DIR, filename);
    const publicUrl = `${UPLOAD_URL_PREFIX}/${filename}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(filePath, buffer);

    // === Logo upload (company only) ===
    if (type === "logo") {
      if (session.role !== "company") {
        return Response.json(
          { error: "Only companies can upload logos" },
          { status: 403 },
        );
      }
      await db.company.update({
        where: { id: session.id },
        data: { logo: publicUrl },
      });
      return Response.json({ url: publicUrl });
    }

    // === Resume upload ===
    if (type === "resume") {
      // Extract text content (robust — never crash)
      let textContent = "";
      if (isPdfBuffer(buffer)) {
        // PDF: try to decode text but it may be garbled. Detect obvious binary
        // and fall back to a placeholder note.
        const decoded = bufferToText(buffer);
        if (decoded && /[\x20-\x7E]/.test(decoded.slice(0, 200))) {
          // Best-effort: strip non-printable characters
          textContent = decoded.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, " ");
          if (textContent.trim().length < 20) {
            textContent = `[PDF resume uploaded — ${file.name}. Content available to recruiters.]`;
          }
        } else {
          textContent = `[PDF resume uploaded — ${file.name}. Content available to recruiters.]`;
        }
      } else {
        textContent = bufferToText(buffer);
      }

      // If candidate: parse resume via AI and update profile
      if (session.role === "candidate") {
        let parsedResume: ParsedResume | null = null;
        try {
          parsedResume = await parseResume(textContent);
        } catch (err) {
          console.error("Resume parsing failed:", err);
        }

        const updateData: {
          resumeUrl: string;
          resumeText: string;
          parsedResume?: string;
        } = {
          resumeUrl: publicUrl,
          resumeText: textContent,
        };

        if (parsedResume) {
          updateData.parsedResume = JSON.stringify(parsedResume);
        }

        // Merge parsed skills into candidate's skills if empty
        const candidate = await db.candidate.findUnique({
          where: { id: session.id },
          select: { skills: true },
        });
        const existingSkills = parseJsonArray<string>(candidate?.skills);
        if (
          parsedResume &&
          parsedResume.skills &&
          parsedResume.skills.length > 0 &&
          existingSkills.length === 0
        ) {
          updateData.skills = stringifyJsonArray(parsedResume.skills);
        }

        await db.candidate.update({
          where: { id: session.id },
          data: updateData,
        });

        return Response.json({
          url: publicUrl,
          text: textContent,
          parsedResume,
        });
      }

      // Company (or other role) uploading a resume — just store file and text
      return Response.json({ url: publicUrl, text: textContent, parsedResume: null });
    }

    // === Generic upload ===
    return Response.json({ url: publicUrl });
  } catch (err) {
    return authErrorResponse(err);
  }
}
