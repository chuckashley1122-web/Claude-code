// Bundles the game into one HTML file you can email or open by double-click.
// Usage: node build.js [output path]   (default: dist/market-quest.html)
const fs = require('fs'), path = require('path');
const out = process.argv[2] || path.join(__dirname, 'dist', 'market-quest.html');
let html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) =>
  '<script>\n' + fs.readFileSync(path.join(__dirname, src), 'utf8').replace(/<\/script/g, '<\\/script') + '\n</script>');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('Wrote ' + out + ' (' + Math.round(html.length / 1024) + ' KB)');
