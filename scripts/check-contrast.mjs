// Run with Node 22.18+ (native TypeScript support).
import assert from "node:assert/strict";
import { contrastRatio, readableColor } from "../src/lib/color.ts";
assert.equal(contrastRatio("#ffffff", "#000000"), 21);
assert.equal(contrastRatio("#183e35", "#183e35"), 1);
for (const [name, fg, bg] of [
  ["Light secondary text", "#646469", "#f5f5f7"],
  ["Dark secondary text", "#a1a1a8", "#131315"],
  ["Primary button", "#ffffff", "#0071e3"],
  ["Light selected action", "#0066cc", "#e9f2ff"],
  ["Dark selected action", "#70b5ff", "#142c46"],
]) {
  const ratio = contrastRatio(fg, bg);
  assert.ok(ratio >= 4.5, `${name}: ${ratio}`);
  console.log(`${name}: ${ratio.toFixed(2)}:1`);
}
let samples = 0;
for (let n = 0; n < 0xffffff; n += 7919) {
  const background = "#" + n.toString(16).padStart(6, "0");
  assert.ok(
    contrastRatio(readableColor(background), background) >= 4.5,
    background,
  );
  samples++;
}
console.log(
  `PASS: core theme text/action colors and legibility correction across ${samples} backgrounds. This does not certify the entire interface.`,
);
