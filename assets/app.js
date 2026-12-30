import { analyze, formatText, formatJson } from '../src/core.js';
const input = document.getElementById('input'), output = document.getElementById('output');
let last = null;
function render() { last = analyze(input.value || ''); output.textContent = formatText(last); }
input.addEventListener('input', render);
document.getElementById('clearBtn').onclick = () => { input.value = ''; render(); };
document.getElementById('exampleBtn').onclick = () => { input.value = "2026-01-01T10:00:00Z INFO server started\n2026-01-01T10:00:01Z ERROR db connection refused id=17\n2026-01-01T10:00:02Z ERROR db connection refused id=18\n2026-01-01T10:00:03Z WARN retry scheduled\n2026-01-01T10:00:04Z ERROR db connection refused id=19\n"; render(); };
document.getElementById('loadBtn').onclick = () => document.getElementById('fileInput').click();
document.getElementById('fileInput').onchange = async (e) => { input.value = await e.target.files[0].text(); render(); };
document.getElementById('formatBtn').onclick = async () => { await navigator.clipboard.writeText(formatJson(last)); };
document.getElementById('downloadBtn').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([formatJson(last)], { type: 'application/json' }));
  a.download = 'log-levels-report.json'; a.click();
};
