// The Comment Above the Code — make.fun entry.
// A single painfully honest comment left above fragile production code.
// The program writes exactly one line to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output/entry.txt) and re-reads it to prove it landed byte-exact.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

// The comment itself: two beats — the warning, then the consequence.
const COMMENT_PREFIX = "//";
const COMMENT_BODY =
  "The sleep(500) below is load-bearing. Remove it and the payment queue falls over.";

// Gate from the competition rules: 1–200 UTF-8 characters, not only whitespace.
const GATE = Object.freeze({ minChars: 1, maxChars: 200 });

class CommentEntry {
  readonly text: string;

  constructor(body: string, prefix: string = COMMENT_PREFIX) {
    // Keep the comment marker and the body joined with exactly one space.
    this.text = `${prefix} ${body}`;
  }

  // Every rule the sealed scorer checks, plus a few sanity guards.
  audit(): void {
    const chars = [...this.text].length;
    if (chars < GATE.minChars || chars > GATE.maxChars) {
      throw new Error(`comment is ${chars} chars, gate is ${GATE.minChars}–${GATE.maxChars}`);
    }
    if (this.text.trim().length === 0) {
      throw new Error("comment is only whitespace");
    }
    if (this.text.includes("\n") || this.text.includes("\r")) {
      throw new Error("comment must be a single line");
    }
    if (/[\u0000-\u001f]/.test(this.text)) {
      throw new Error("comment contains control characters");
    }
    if (this.text !== this.text.trim()) {
      throw new Error("comment has leading or trailing whitespace");
    }
    if (!this.text.startsWith("// ")) {
      throw new Error("comment must open with a // marker");
    }
  }

  fingerprint(): string {
    return createHash("sha256").update(this.text, "utf8").digest("hex");
  }

  // Write the comment, then read it back and compare byte-for-byte.
  async emit(outDir: string): Promise<string> {
    const target = join(outDir, "entry.txt");
    await mkdir(outDir, { recursive: true });
    await writeFile(target, this.text, "utf8");
    const roundTrip = await readFile(target, "utf8");
    if (roundTrip !== this.text) {
      throw new Error("round-trip mismatch: entry.txt differs from the comment");
    }
    return target;
  }
}

function pickOutDir(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
}

async function main(): Promise<void> {
  const entry = new CommentEntry(COMMENT_BODY);
  entry.audit();
  const path = await entry.emit(pickOutDir());
  console.log(`wrote ${entry.text.length} chars to ${path}`);
  console.log(`sha256 ${entry.fingerprint()}`);
  console.log(entry.text);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
