import ts from "typescript-eslint";
export default ts.config(
  { ignores: ["dist/**", "src/api/schema.d.ts"] },
  ...ts.configs.recommended,
);
