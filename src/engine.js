/* Deterministic ingest -> normalize -> analyze -> score pipeline. Pure ESM. */
import { TOOL, VERSION, scoreReport, rulesFromFindings } from './rules.js';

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

export function normalizeInput(raw, opts){
  let text = String(raw == null ? '' : raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const maxLines = Math.max(1, Number(opts && opts.maxLines) || 100000);
  const lines = text.split('\n');
  const truncated = lines.length > maxLines;
  return { text: truncated ? lines.slice(0, maxLines).join('\n') : text, truncated: truncated };
}

export function checksum(text){
  let h = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function ingest(raw, opts){
  const norm = normalizeInput(raw, opts);
  const bytes = new TextEncoder().encode(norm.text).length;
  return { text: norm.text, bytes: bytes, lines: norm.text ? norm.text.split('\n').length : 0, checksum: checksum(norm.text), truncated: norm.truncated };
}

export function analyzeDocument(raw, opts){
  const input = ingest(raw, opts);
  const parsed = analyze(input.text, opts) || { summary: '', metrics: {}, items: [] };
  const sc = scoreReport(parsed);
  const items = Array.isArray(parsed.items) ? parsed.items : [];
  return {
    tool: TOOL,
    version: VERSION,
    summary: parsed.summary || '',
    metrics: Object.assign({}, parsed.metrics || {}, {
      bytes: input.bytes, lines: input.lines, checksum: input.checksum,
      findings: items.length, score: sc.score, grade: sc.grade,
      high: sc.counts.high, warn: sc.counts.warn, info: sc.counts.info
    }),
    score: sc.score,
    grade: sc.grade,
    counts: sc.counts,
    items: items,
    rules: rulesFromFindings(parsed)
  };
}
