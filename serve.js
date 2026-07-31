/* 오르비룸 랜딩 로컬 서버.
   file:// 로 열면 WebGL 이 같은 폴더의 이미지조차 텍스처로 쓰지 못한다(cross-origin 취급).
   그래서 3D 레이어가 통째로 꺼지고 CSS 폴백만 보인다. 이 서버는 그 문제만 해결한다.
   의존성 없음. node 만 있으면 된다. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('없는 파일: ' + rel);
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store'
  });
  fs.createReadStream(file).pipe(res);
});

const PORT = 4321;
const url = 'http://127.0.0.1:' + PORT + '/index.html';

/* 이미 열려 있는데 또 실행하면 EADDRINUSE 로 죽는다.
   그 경우 서버는 이미 있으니 브라우저만 열어주면 된다. */
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log('이미 열려 있습니다. 브라우저만 엽니다.');
    console.log(url);
    exec('start "" "' + url + '"');
    return;
  }
  console.log('서버를 열지 못했습니다: ' + e.message);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('오르비룸 랜딩을 엽니다.');
  console.log('');
  console.log('  ' + url);
  console.log('');
  console.log('파일을 직접 열면(file://) WebGL 이 같은 폴더의 이미지도');
  console.log('다른 출처로 보고 텍스처로 거부해서 3D 레이어가 전부 꺼집니다.');
  console.log('그래서 이 작은 서버로 엽니다.');
  console.log('');
  console.log('종료: 이 창에서 Ctrl+C, 또는 창을 닫으면 됩니다.');
  exec('start "" "' + url + '"');
});
