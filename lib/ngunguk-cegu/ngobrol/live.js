// ngobrol/live.js — the Live floor in the browser. The server hands out a one-use token (the real key never comes here);
// we open the WebSocket, send the turns, and collect the spoken reply's transcript (Live models answer only in AUDIO; tested 5 Dec 2026).
//   const text = await liveTurn({ token, model, turns:[{role:'berta'|'ngunguk'|'cegu', text}], text });
const WS = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=';

export function liveTurn({ token, model, turns = [], text, timeoutMs = 25000 }) {
  return new Promise((resolve, reject) => {
    let out = '', settled = false, ws;
    const end = (err) => { if (settled) return; settled = true; clearTimeout(timer); try { ws.close(); } catch (_) {} err ? reject(err) : resolve(out.trim()); };
    const timer = setTimeout(() => end(out ? null : new Error('Live: tidak ada jawaban')), timeoutMs);
    try { ws = new WebSocket(WS + encodeURIComponent(token)); } catch (e) { end(e); return; }
    ws.onopen = () => ws.send(JSON.stringify({ setup: { model: 'models/' + model } }));
    ws.onmessage = async (e) => {
      let m; try { m = JSON.parse(typeof e.data === 'string' ? e.data : await e.data.text()); } catch (_) { return; }
      if (m.setupComplete) {
        const t = turns.slice(-8).map(x => ({ role: x.role === 'berta' ? 'user' : 'model', parts: [{ text: (x.role === 'berta' ? '' : (x.role === 'cegu' ? 'Cegu: ' : 'Ngunguk: ')) + x.text }] }));
        t.push({ role: 'user', parts: [{ text }] });
        ws.send(JSON.stringify({ clientContent: { turns: t, turnComplete: true } }));
      }
      const sc = m.serverContent;
      if (sc) {
        if (sc.outputTranscription && sc.outputTranscription.text) out += sc.outputTranscription.text;
        (sc.modelTurn && sc.modelTurn.parts || []).forEach(p => { if (p.text) out += p.text; });
        if (sc.turnComplete) end();
      }
    };
    ws.onerror = () => end(new Error('Live: koneksi gagal'));
    ws.onclose = (e) => end(out ? null : new Error('Live ditutup ' + e.code + ' ' + (e.reason || '')));
  });
}
