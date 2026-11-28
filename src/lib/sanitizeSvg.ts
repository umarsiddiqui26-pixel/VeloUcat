/**
 * Sanitizes model-generated SVG strings before rendering so no script,
 * foreignObject, external href, or inline event handlers can execute.
 */
export function sanitizeSvg(rawSvg: string): string {
  if (!rawSvg || typeof rawSvg !== "string") return "";

  const startIdx = rawSvg.indexOf("<svg");
  const endIdx = rawSvg.lastIndexOf("</svg>");
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return "";
  }

  let svg = rawSvg.slice(startIdx, endIdx + 6);

  // Remove dangerous elements completely
  svg = svg.replace(/<script[\s\S]*?<\/script>/gi, "");
  svg = svg.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "");
  svg = svg.replace(/<iframe[\s\S]*?<\/iframe>/gi, "");
  svg = svg.replace(/<object[\s\S]*?<\/object>/gi, "");
  svg = svg.replace(/<embed[\s\S]*?\/?>/gi, "");

  // Strip inline event handlers and javascript:/data: URLs
  svg = svg.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  svg = svg.replace(/(?:xlink:)?href\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*')/gi, "");
  svg = svg.replace(/(?:xlink:)?href\s*=\s*(?:"data:(?!image\/png|image\/jpeg)[^"]*"|'data:(?!image\/png|image\/jpeg)[^']*')/gi, "");

  // Ensure responsive sizing while preserving viewBox
  if (!/viewBox=/i.test(svg)) {
    svg = svg.replace("<svg", '<svg viewBox="0 0 560 320"');
  }
  svg = svg.replace(
    /<svg([^>]*)>/i,
    '<svg$1 style="max-width:100%;height:auto;display:block;">'
  );

  return svg;
}
