import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { parseDiscProfile } from "./discProfile.ts";
import { type OfficialText, officialTexts } from "./officialSvg.testutil.ts";
import { parseDexpiDocument } from "./parseDocument.ts";
import { baselineOffsetMm, layoutTextLines } from "./textLayout.ts";
import type { DexpiDocument, Point, TextAlignH, TextPrim } from "./types.ts";

// -----------------------------------------------------------------------------
// DISC_EXAMPLE-17: the official sheets made for DiscProfile 0.6.7, each with
// an official SVG. Beyond the parsing sweep, every label is compared with the
// SVG's own text: baseline position, angle and horizontal anchor.
//
// The SVGs are not flawless: 01–11 leave out some labels and 07–12 print some
// raw template code. So only texts both sides draw are compared, and
// MIN_COMPARED keeps that from passing vacuously.
// -----------------------------------------------------------------------------

const ROOT = join(__dirname, "../../..");
const DIR = join(ROOT, "refrences/discdexpi-2026pack/Blueprint/DISC_EXAMPLE-17");
const PROFILE = join(ROOT, "public/profiles/DiscProfile-0.6.7.xml");
const TIMEOUT_MS = 120_000;
const SHEET_COUNT = 16;

/** Beyond this, an equal string is a different label on the sheet. */
const SAME_LABEL_RADIUS = 12;
/** Baseline factors differ from the official tool's by up to 1.32. */
const POSITION_TOLERANCE = 1.5;
const MIN_COMPARED = 2000;

/** GFX-001 is "/Border"; the rest are genuine findings in the sheets. */
const EXPECTED_RULES = new Set(["GFX-001", "CON-001", "CON-002", "CON-003", "CON-004", "CON-005"]);

const SVG_ANCHOR: Readonly<Record<TextAlignH, OfficialText["anchor"]>> = {
  Left: "start",
  Center: "middle",
  Right: "end",
};

type PlacedText = Readonly<{ prim: TextPrim; objectId: string | null }>;
type Mismatch = Readonly<{ objectId: string | null; detail: string }>;

const documents = new Map<string, DexpiDocument>();

beforeAll(() => {
  const profile = parseDiscProfile(readFileSync(PROFILE, "utf-8")).data;
  if (!profile) {
    throw new Error("profile failed to parse");
  }

  for (const file of readdirSync(DIR).filter((name) => name.endsWith(".xml"))) {
    const doc = parseDexpiDocument(readFileSync(join(DIR, file), "utf-8"), profile).data;
    if (!doc) {
      throw new Error(`${file}: parse failed`);
    }

    documents.set(file.slice(0, -".xml".length), doc);
  }
}, TIMEOUT_MS);

function labelsOf(doc: DexpiDocument): readonly PlacedText[] {
  return doc.scene.nodes.flatMap((node) =>
    node.kind === "prim" && node.prim.kind === "text" ? [{ prim: node.prim, objectId: node.objectId }] : [],
  );
}

/** Where the first line's baseline starts, which is what the SVG positions. */
function firstBaseline(prim: TextPrim): Point {
  const offset =
    baselineOffsetMm(prim.size, prim.vAlign) +
    (layoutTextLines(prim.value, prim.size, prim.vAlign)[0]?.offsetY ?? 0);
  const rad = (prim.rotation * Math.PI) / 180;
  return { x: prim.position.x - offset * Math.sin(rad), y: prim.position.y + offset * Math.cos(rad) };
}

/** Compares every label both sides draw; the official text nearest to ours wins. */
function compareWithOfficial(): Readonly<{ compared: number; mismatches: readonly Mismatch[] }> {
  let compared = 0;
  const mismatches: Mismatch[] = [];
  for (const [sheet, doc] of documents) {
    const official = officialTexts(readFileSync(join(DIR, `${sheet}.svg`), "utf-8"));
    for (const { prim, objectId } of labelsOf(doc)) {
      const value = prim.value.split("\n")[0]?.trim() ?? "";
      const at = firstBaseline(prim);
      const nearest = official
        .filter((text) => value.length > 0 && text.value === value)
        .map((text) => ({ text, distance: Math.hypot(text.x - at.x, text.y - at.y) }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (!nearest || nearest.distance > SAME_LABEL_RADIUS) {
        continue;
      }

      compared += 1;
      const { text, distance } = nearest;
      const isSame =
        distance <= POSITION_TOLERANCE &&
        Math.abs(text.rotation - prim.rotation) < 1 &&
        text.anchor === SVG_ANCHOR[prim.hAlign];
      if (!isSame) {
        mismatches.push({
          objectId,
          detail: `${sheet} "${value}" off by ${distance.toFixed(2)}, ${prim.rotation}° ${prim.hAlign} vs ${text.rotation}° ${text.anchor}`,
        });
      }
    }
  }
  return { compared, mismatches };
}

function isOffPageConnector(objectId: string | null): boolean {
  return objectId?.includes("OffPageConnector") ?? false;
}

describe("DISC_EXAMPLE-17 sweep (profile 0.6.7)", () => {
  it("every sheet parses without errors, with every profile symbol resolved", () => {
    expect(documents.size).toBe(SHEET_COUNT);
    for (const [sheet, doc] of documents) {
      expect(doc.scene.nodes.length, sheet).toBeGreaterThan(0);
      expect(
        doc.issues.filter((issue) => issue.severity === "error"),
        sheet,
      ).toEqual([]);
      const unresolved = doc.issues.filter((issue) => issue.ruleId === "GFX-001");
      expect(unresolved.length, sheet).toBe(1);
      expect(unresolved[0]?.message, sheet).toContain('"/Border"');
      expect(
        doc.issues.filter((issue) => !EXPECTED_RULES.has(issue.ruleId)),
        sheet,
      ).toEqual([]);
    }
  });

  it("labels match the official SVGs in position, angle and alignment", () => {
    const { compared, mismatches } = compareWithOfficial();
    expect(compared).toBeGreaterThanOrEqual(MIN_COMPARED);
    const unexpected = mismatches.filter((mismatch) => !isOffPageConnector(mismatch.objectId));
    expect(unexpected.map((mismatch) => mismatch.detail)).toEqual([]);
  });

  // Known bugs (OPEN_ITEMS.md). `fails` turns red once they are fixed: make
  // them ordinary tests then.
  it.fails("labels of mirrored off-page connectors match the official SVGs", () => {
    const { mismatches } = compareWithOfficial();
    const offPage = mismatches.filter((mismatch) => isOffPageConnector(mismatch.objectId));
    expect(offPage.map((mismatch) => mismatch.detail)).toEqual([]);
  });

  it.fails("an LL alarm without a value never borrows the HH alarm's", () => {
    const doc = documents.get("DISC_EXAMPLE-17-14");
    const values = doc ? labelsOf(doc).map(({ prim }) => prim.value) : [];
    expect(values).not.toContain("LL=3450 mm");
  });
});
