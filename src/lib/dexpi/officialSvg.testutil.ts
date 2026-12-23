// -----------------------------------------------------------------------------
// Reading the official DISC sheet renderings (test support)
// -----------------------------------------------------------------------------

/** One `<text>` of an official sheet SVG; `y` is the text baseline. */
export type OfficialText = Readonly<{
  value: string;
  x: number;
  y: number;
  rotation: number;
  anchor: "start" | "middle" | "end";
}>;

const SVG_TEXT =
  /<text([^>]*)transform="translate\(([-\d.]+),([-\d.]+)\)(?:\s*rotate\(([-\d.]+)\))?[^"]*"[^>]*>([^<]*)<\/text>/g;

function decodeXml(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

function anchorOf(attributes: string): OfficialText["anchor"] {
  if (attributes.includes('text-anchor="middle"')) {
    return "middle";
  }

  return attributes.includes('text-anchor="end"') ? "end" : "start";
}

/** Every text an official sheet SVG draws, in document order. */
export function officialTexts(svg: string): readonly OfficialText[] {
  return [...svg.matchAll(SVG_TEXT)].map((match) => ({
    value: decodeXml(match[5] ?? "").trim(),
    x: Number(match[2]),
    y: Number(match[3]),
    rotation: Number(match[4] ?? 0),
    anchor: anchorOf(match[1] ?? ""),
  }));
}
