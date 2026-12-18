const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const image = f => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, f)).toString('base64');

let html = read('index.html');
const css = read('styles.css');
const extra = read('extra.css');
let js = read('app.js');

js = js.split("'assets/bike-shop.jpg'").join("'" + image('assets/bike-shop.jpg') + "'");
js = js.split("'assets/tractor.jpg'").join("'" + image('assets/tractor.jpg') + "'");

html = html.replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>');
html = html.replace('<link rel="stylesheet" href="extra.css">', () => '<style>\n' + extra + '\n</style>');
html = html.replace('<script src="app.js"></script>', () => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>');

fs.writeFileSync(path.join(root, 'apna-mistri-demo.html'), html);
console.log('Built apna-mistri-demo.html (' + Math.round(html.length / 1024) + ' KB)');
