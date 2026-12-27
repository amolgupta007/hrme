// Usage: node compare-audit.cjs base.json head.json (both from `npm audit --json`)
const { readFileSync } = require("node:fs");

function serious(file) {
  const report = JSON.parse(readFileSync(file, "utf8"));
  // A registry error must not look like "no vulnerabilities".
  if (!report.vulnerabilities) throw new Error(`npm audit failed for ${file}: ${JSON.stringify(report.error ?? report.message)}`);
  return new Map(
    Object.values(report.vulnerabilities)
      .filter((v) => v.severity === "high" || v.severity === "critical")
      .map((v) => [v.name, v.severity]),
  );
}

const [base, head] = process.argv.slice(2).map(serious);
const added = [...head].filter(([name]) => !base.has(name));
console.log(`High or critical packages: ${base.size} on base, ${head.size} here.`);
if (added.length) {
  console.error("This PR adds:\n" + added.map(([name, severity]) => `  ${severity}  ${name}`).join("\n"));
  process.exit(1);
}
