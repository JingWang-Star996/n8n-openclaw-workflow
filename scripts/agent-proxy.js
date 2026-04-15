const {exec} = require('child_process');
const http = require('http');
const PORT = 18800;

function extractOuterJson(text) {
  let depth = 0, start = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (text[i] === '}') {
      depth--;
      if (depth === 0 && start >= 0) return text.substring(start, i + 1);
    }
  }
  return null;
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/agent') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const {agent='main', message, thinking='off'} = JSON.parse(body);
        exec(
          `openclaw agent --agent "${agent}" --message "${message}" --thinking ${thinking} --json`,
          {timeout: 300000, maxBuffer: 100*1024*1024},
          (err, stdout) => {
            if (err) {
              res.writeHead(500, {'Content-Type':'application/json'});
              res.end(JSON.stringify({error: err.message}));
              return;
            }
            try {
              const jsonStr = extractOuterJson(stdout);
              const obj = JSON.parse(jsonStr);
              const r = obj.result || obj;
              const meta = r.meta || {};
              const trace = meta.executionTrace || {};
              const attempts = trace.attempts || [];
              res.writeHead(200, {'Content-Type':'application/json'});
              res.end(JSON.stringify({
                agent: obj.agentId || agent,
                reply: meta.finalAssistantVisibleText || '(no reply)',
                model: attempts.length > 0 ? attempts[attempts.length-1].model : 'unknown',
                provider: trace.winnerProvider || 'unknown',
                status: obj.status || 'success'
              }));
            } catch(e) {
              res.writeHead(500, {'Content-Type':'application/json'});
              res.end(JSON.stringify({error: 'parse error', detail: e.message}));
            }
          }
        );
      } catch(e) {
        res.writeHead(400, {'Content-Type':'application/json'});
        res.end(JSON.stringify({error: 'Invalid body'}));
      }
    });
  } else if (req.url === '/health') {
    res.writeHead(200, {'Content-Type':'application/json'});
    res.end(JSON.stringify({status: 'ok', port: PORT}));
  } else {
    res.writeHead(404); res.end('Not Found');
  }
}).listen(PORT, '127.0.0.1', () => console.log('Agent proxy on :' + PORT));
