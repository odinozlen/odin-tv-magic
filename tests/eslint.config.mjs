// ESLint for scripts/lint.sh. The two files are plain scripts that share one global scope.
const browser = ["document", "window", "navigator", "location", "history", "localStorage", "sessionStorage", "fetch", "confirm",
  "setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance", "crypto", "URL", "TextEncoder", "FileReader",
  "atob", "btoa", "BigInt", "MutationObserver"];
const shared = ["enc", "sha256", "hmac256", "hex", "b64urlDecode", "randomHex", "Pairing"];  // crypto.js → app.js
const readonly = names => Object.fromEntries(names.map(n => [n, "readonly"]));
const rules = {
  "no-undef": "error", "no-redeclare": "error", "no-dupe-keys": "error", "no-unreachable": "error", "no-eval": "error",
  "no-implied-eval": "error", "no-var": "error", "prefer-const": "error", "no-empty": ["error", { allowEmptyCatch: true }],
  "eqeqeq": ["error", "always", { null: "ignore" }], "no-unused-vars": ["error", { caughtErrors: "none" }],
};
const options = names => ({ ecmaVersion: 2020, sourceType: "script", globals: readonly(names) });
export default [
  { files: ["**/app.js"], languageOptions: options([...browser, ...shared]), rules },
  { files: ["**/crypto.js"], languageOptions: options(browser),
    rules: { ...rules, "no-unused-vars": ["error", { varsIgnorePattern: `^(${shared.join("|")})$` }] } },
];
