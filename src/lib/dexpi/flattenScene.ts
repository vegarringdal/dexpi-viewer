import type {
  Point,
  SceneGraph,
  ScenePrimitive,
  TextAlignH,
  TextAlignV,
  TextPrim,
  UseTransform,
} from "./types.ts";

// -----------------------------------------------------------------------------
// Scene flattening
//
// Resolves ShapeUsage instancing into world-space primitives — for exporters
// that cannot nest transforms. Stroke widths stay authored (the non-scaling
// heuristic); non-uniform scales on rotated round shapes are approximated by
// their scaled semi-axes.
// -----------------------------------------------------------------------------

export function transformPoint(t: UseTransform, p: Point): Point {
  const sx = (t.isMirrored ? -1 : 1) * t.scaleX;
  const x = p.x * sx;
  const y = p.y * t.scaleY;
  const rad = (t.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: t.position.x + x * cos - y * sin,
    y: t.position.y + x * sin + y * cos,
  };
}

// -----------------------------------------------------------------------------
// Text under a symbol placement
// -----------------------------------------------------------------------------

/** Absorbs float noise (269.9999…) around the cardinal angles. */
const ANGLE_EPSILON_DEG = 1e-3;

const OPPOSITE_H: Readonly<Record<TextAlignH, TextAlignH>> = {
  Left: "Right",
  Center: "Center",
  Right: "Left",
};

const OPPOSITE_V: Readonly<Record<TextAlignV, TextAlignV>> = {
  Top: "Bottom",
  Center: "Center",
  Bottom: "Top",
};

/**
 * A symbol's text (artwork or LabelTemplate) placed in world space, per DISC
 * Transfer Requirements Annex B: the anchor follows the symbol, the glyphs
 * are never mirrored and always read left-to-right or bottom-to-top, and the
 * alignment swaps so the text keeps growing away from the symbol.
 *
 * Mirroring and turning the text over each reverse the reading direction, so
 * Left/Right swaps when exactly one applies; only turning over swaps
 * Top/Bottom. Annex B's table omits the Left/Right swap at 90°/180°, which
 * contradicts its own "grows away from the symbol" result; the result wins.
 *
 * Unevenly scaled placements size the text by the smaller factor, so it is
 * never distorted and stays within the stretched artwork.
 */
export function transformText(t: UseTransform, prim: TextPrim): TextPrim {
  const angle = t.rotation + (t.isMirrored ? -prim.rotation : prim.rotation);
  const normalized = ((angle % 360) + 360) % 360;
  const isTurnedOver = normalized >= 90 - ANGLE_EPSILON_DEG && normalized < 270 - ANGLE_EPSILON_DEG;
  const isReadingReversed = t.isMirrored !== isTurnedOver;
  return {
    ...prim,
    position: transformPoint(t, prim.position),
    size: prim.size * Math.min(Math.abs(t.scaleX) || 1, Math.abs(t.scaleY) || 1),
    rotation: isTurnedOver ? (normalized + 180) % 360 : normalized,
    hAlign: isReadingReversed ? OPPOSITE_H[prim.hAlign] : prim.hAlign,
    vAlign: isTurnedOver ? OPPOSITE_V[prim.vAlign] : prim.vAlign,
  };
}

// -----------------------------------------------------------------------------
// Primitives and scenes
// -----------------------------------------------------------------------------

/** One primitive through a use-transform into world space (non-scaling strokes). */
export function transformPrimitive(t: UseTransform, prim: ScenePrimitive): ScenePrimitive {
  const sx = Math.abs(t.scaleX) || 1;
  const sy = Math.abs(t.scaleY) || 1;
  const mirrorSign = t.isMirrored ? -1 : 1;
  switch (prim.kind) {
    case "polyline":
      return { ...prim, points: prim.points.map((p) => transformPoint(t, p)) };
    case "polygon":
      return { ...prim, points: prim.points.map((p) => transformPoint(t, p)) };
    case "circle":
      return sx === sy
        ? { ...prim, center: transformPoint(t, prim.center), radius: prim.radius * sx }
        : {
            kind: "ellipse",
            center: transformPoint(t, prim.center),
            rx: prim.radius * sx,
            ry: prim.radius * sy,
            rotation: t.rotation,
            stroke: prim.stroke,
            fill: prim.fill,
          };
    case "ellipse":
    case "ellipseArc":
      return {
        ...prim,
        center: transformPoint(t, prim.center),
        rx: prim.rx * sx,
        ry: prim.ry * sy,
        rotation: t.rotation + mirrorSign * prim.rotation,
      };
    case "rect":
      return {
        ...prim,
        center: transformPoint(t, prim.center),
        width: prim.width * sx,
        height: prim.height * sy,
        rotation: t.rotation + mirrorSign * prim.rotation,
      };
    case "text":
      return transformText(t, prim);
  }
}

/** Every drawable in world coordinates, shape instancing resolved, in draw order. */
export function flattenScene(scene: SceneGraph): ScenePrimitive[] {
  const out: ScenePrimitive[] = [];
  for (const node of scene.nodes) {
    if (node.kind === "prim") {
      out.push(node.prim);
      continue;
    }

    const shape = scene.shapes.get(node.shapeId);
    if (!shape) {
      continue;
    }

    for (const prim of shape.primitives) {
      out.push(transformPrimitive(node.transform, prim));
    }
  }
  return out;
}
