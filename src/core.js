export const analyze = function(raw) {
      const levels = {}, clusters = {}, items = [];
      let lines = 0;
      const re = /\b(TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)\b/i;
      String(raw || "").split(/\r?\n/).forEach((line, idx) => {
        if (!line.trim()) return;
        lines++;
        const m = line.match(re);
        const lvl = m ? m[1].toUpperCase().replace("WARNING","WARN") : "UNKNOWN";
        levels[lvl] = (levels[lvl] || 0) + 1;
        if (lvl === "ERROR" || lvl === "FATAL" || lvl === "CRITICAL") {
          const msg = line.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z?/g, "").replace(/\b\d+\b/g, "#").replace(re, "").trim().slice(0, 110);
          clusters[msg] = (clusters[msg] || 0) + 1;
        }
      });
      Object.keys(clusters).sort((a,b) => clusters[b] - clusters[a]).forEach(msg => {
        items.push({id:"ERROR_CLUSTER", level: clusters[msg] > 2 ? "high" : "warn", where:"x" + clusters[msg], message:msg});
      });
      if ((levels.ERROR || 0) + (levels.FATAL || 0) > 2) items.push({id:"ERROR_BURST", level:"high", where:"log", message:"More than 2 error-level lines in this snippet"});
      if (!lines) items.push({id:"EMPTY_INPUT", level:"info", where:"input", message:"No log lines found"});
      return {
        tool: "log-levels",
        summary: "Classified " + lines + " lines; " + (levels.ERROR || 0) + " errors in " + Object.keys(clusters).length + " clusters.",
        metrics: Object.assign({lines, clusters:Object.keys(clusters).length, findings:items.length}, levels),
        items
      };
    };
export function formatText(r){
  const lines = ["=== Log Levels ===", r.summary || "", ""];
  if (r.metrics) lines.push("Metrics: " + Object.entries(r.metrics).filter(([,v]) => typeof v !== "object").map(([k,v]) => k + "=" + v).join(", "));
  const items = Array.isArray(r.items) ? r.items : [];
  lines.push("", "Findings (" + items.length + "):");
  items.forEach((f, i) => lines.push((i + 1) + "). [" + (f.level || "info") + "] " + (f.where || "-") + " " + (f.id || "") + ": " + (f.message || "")));
  return lines.join("\n");
}
export function formatJson(r){ return JSON.stringify(r, null, 2); }
