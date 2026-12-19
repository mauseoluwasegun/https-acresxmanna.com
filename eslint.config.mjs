import nextVitals from "eslint-config-next/core-web-vitals";

// `next lint` was removed in Next.js 16 — this flat config is consumed by the
// ESLint CLI via the `lint` script in package.json.
const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "convex/_generated/**",
      "next-env.d.ts",
    ],
  },
  ...nextVitals,
  {
    // eslint-plugin-react-hooks v7 (bundled with eslint-config-next@16) turns
    // these rules on as errors. These pre-existing components predate the
    // upgrade and are tracked for follow-up migration, so they are downgraded
    // to warnings here (see the Next.js 16 upgrade guide).
    files: [
      "components/animations/MotionSection.tsx",
      "components/animations/TypingText.tsx",
      "components/navigation/Navbar.tsx",
      "components/ui/Button.tsx",
      "components/ui/CookieConsent.tsx",
    ],
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/static-components": "warn",
    },
  },
];

export default eslintConfig;
