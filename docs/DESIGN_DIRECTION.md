# The Press — experience refinement

The quality target is a distinctive, accessible creative tool with the craft associated with Apple Design Award recipients. This is not a claim of eligibility, nomination or endorsement. Current work remains a web application.

References: [Apple Design Awards](https://developer.apple.com/design/awards/), [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/), [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Motion](https://developer.apple.com/design/human-interface-guidelines/motion).

## Direction
- Let artwork provide the color. Quiet white/black chrome, system typography, generous spacing, restrained blue actions, and tactile paper studies preserve The Press identity.
- Give each view one clear primary action. Turn status and navigation into legible information, with a gallery for choosing products and a spacious canvas for editing.
- Make polish useful: undo/redo, unsaved-change protection, visible save status, keyboard navigation, a command menu, a contrast assistant, and a controllable 3D proof.
- Design for touch and keyboards equally: generous targets, clear selected states, focus containment/restoration, readable secondary text, high-contrast preferences, reduced motion/transparency and safe-area-aware mobile navigation.
- Separate application appearance from print colors. White and black themes must never alter artwork.
- Motion clarifies state transitions; no perpetual decorative animation. Three.js renders only while interacting or explicitly rotating, pauses in hidden tabs, and offers a usable 2D fallback.

## Verification
TypeScript and production build; existing API regression suite. Check theme text contrast algorithmically. Attempt browser QA for login, customer gallery, studio, modal keyboard behavior, mobile navigation and dark appearance. Record infrastructure limits honestly; manual VoiceOver and real-device validation remain necessary before any accessibility conformance or award-readiness claim.

## Completed verification

- `npm run build`, `npm run check`, and the API security regressions passed on the final optimized build.
- `npm run test:contrast` passed: core secondary text, primary button and selected action colors exceed 4.5:1; text-color correction passed across 2,119 sampled backgrounds. These checks cover core colors, not every possible composited UI state.
- Native Chrome inspection verified dark desktop overview, light desktop studio, 2D and Three.js proofs, command-menu shortcut, undo, save feedback, unsaved-change dialog, Shift-Tab focus wrap and focus restoration.
- Responsive Chrome inspection at 390 × 844 verified bottom navigation, the canvas-first inspector layout and tall-banner fitting. A measurement-based fit corrected a container-size collapse discovered during this check.
- Browser-origin login was verified and added to API regressions after fixing Next.js's internal localhost normalization mismatch.
- Real iPhone/iPad Safari, VoiceOver, keyboard-only walkthroughs of every ERP screen, localization, user testing and award eligibility evaluation remain follow-up work. The in-memory/demo limitations in the README still apply.
