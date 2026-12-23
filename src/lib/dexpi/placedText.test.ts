import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { type DiscProfile, parseDiscProfile } from "./discProfile.ts";
import { sceneToSvg } from "./exportSvg.ts";
import { flattenScene, transformPoint, transformText } from "./flattenScene.ts";
import { hitTestScene } from "./hitTest.ts";
import type { Point, SceneGraph, TextAlignH, TextAlignV, TextPrim, UseTransform } from "./types.ts";

// -----------------------------------------------------------------------------
// Symbol text under rotation and mirroring (Transfer Requirements Annex B)
// -----------------------------------------------------------------------------

const TEXT_WIDTH = 10;
const PROFILE_TIMEOUT_MS = 60_000;

function placement(rotation: number, isMirrored: boolean, scaleX = 1, scaleY = 1): UseTransform {
  return { position: { x: 100, y: 50 }, rotation, scaleX, scaleY, isMirrored };
}

function text(hAlign: TextAlignH, vAlign: TextAlignV, rotation = 0): TextPrim {
  return {
    kind: "text",
    value: "TAG",
    position: { x: 3, y: -2 },
    rotation,
    size: 2,
    color: { r: 0, g: 0, b: 0 },
    font: "Arial",
    hAlign,
    vAlign,
  };
}

/** Centre of the box a text fills, from its anchor, alignment and angle. */
function boxCenter(prim: TextPrim): Point {
  const x = prim.hAlign === "Left" ? TEXT_WIDTH / 2 : prim.hAlign === "Right" ? -TEXT_WIDTH / 2 : 0;
  const y = prim.vAlign === "Top" ? prim.size / 2 : prim.vAlign === "Bottom" ? -prim.size / 2 : 0;
  return transformPoint(
    { position: prim.position, rotation: prim.rotation, scaleX: 1, scaleY: 1, isMirrored: false },
    { x, y },
  );
}

describe("transformText", () => {
  it.each([
    [0, false, 0, "Left", "Bottom"],
    [90, false, 270, "Right", "Top"],
    [180, false, 0, "Right", "Top"],
    [270, false, 270, "Left", "Bottom"],
    [0, true, 0, "Right", "Bottom"],
    [90, true, 270, "Left", "Top"],
    [180, true, 0, "Left", "Top"],
    [270, true, 270, "Right", "Bottom"],
  ] as const)("placed at %i°, mirrored %s", (rotation, isMirrored, angle, hAlign, vAlign) => {
    const placed = transformText(placement(rotation, isMirrored), text("Left", "Bottom"));
    expect(placed).toMatchObject({ rotation: angle, hAlign, vAlign });
  });

  it("fills the same area of the symbol as in the template, for every placement", () => {
    for (const rotation of [0, 90, 180, 270]) {
      for (const isMirrored of [false, true]) {
        for (const own of [0, 30, 90, 270]) {
          const t = placement(rotation, isMirrored);
          const template = text("Left", "Bottom", own);
          const expected = transformPoint(t, boxCenter(template));
          const actual = boxCenter(transformText(t, template));
          expect(actual.x).toBeCloseTo(expected.x);
          expect(actual.y).toBeCloseTo(expected.y);
        }
      }
    }
  });

  it("judges readability on the final angle (ND0198: 90° text placed at 180°)", () => {
    expect(transformText(placement(180, false), text("Center", "Center", 90)).rotation).toBe(270);
  });

  it("tolerates float noise at 270° and sizes by the smaller scale", () => {
    expect(transformText(placement(269.99999, false), text("Left", "Top")).rotation).toBeCloseTo(270);
    expect(transformText(placement(0, false, 0.75, 3), text("Left", "Top")).size).toBe(1.5);
  });
});

describe("ND0274 INSTR/PIPING break", () => {
  let profile: DiscProfile;

  beforeAll(() => {
    const path = join(__dirname, "../../../public/profiles/DiscProfile-0.6.7.xml");
    const parsed = parseDiscProfile(readFileSync(path, "utf-8")).data;
    if (!parsed) {
      throw new Error("profile failed to parse");
    }

    profile = parsed;
  }, PROFILE_TIMEOUT_MS);

  function breakScene(transform: UseTransform): SceneGraph {
    const variant = profile.symbols.get("ND0274")?.variants[0];
    if (!variant) {
      throw new Error("ND0274 missing");
    }

    const shape = { id: "ND0274", name: "ND0274", primitives: variant.primitives };
    return {
      nodes: [{ kind: "use", shapeId: "ND0274", transform, objectId: "break", role: "symbol" }],
      shapes: new Map([["ND0274", shape]]),
      bounds: { minX: 0, minY: 0, maxX: 200, maxY: 100 },
      labelTemplateNodes: [],
      nodePositionMarkers: [],
      heatTracedIds: new Set(),
      heatTracingSafetyCriticalIds: new Set(),
    };
  }

  it("draws readable text outside the mirrored group, on every path", () => {
    const scene = breakScene(placement(180, true));
    const texts = flattenScene(scene).filter((prim) => prim.kind === "text");
    expect(texts.map((prim) => prim.value).sort()).toEqual(["INSTR", "PIPING"]);
    for (const prim of texts) {
      expect(prim).toMatchObject({ rotation: 0, hAlign: "Center", vAlign: "Top" });
      expect(prim.position.y).toBeCloseTo(60.8438);
      const below = { x: prim.position.x, y: prim.position.y + prim.size / 2 };
      expect(hitTestScene(scene, below, 0)?.objectId).toBe("break");
    }

    const svg = sceneToSvg(scene);
    const outsideGroups = svg.replace(/<g transform[\s\S]*?<\/g>/g, "");
    expect(outsideGroups).toContain(">INSTR</text>");
    expect(outsideGroups).toContain(">PIPING</text>");
  });
});
