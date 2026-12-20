/**
 * Thin wrapper around the Claude Messages API.
 * `system` may be a string or an array of content blocks (to use prompt caching).
 */
function callClaude_(system, userContent, maxTokens) {
  const payload = {
    model: CONFIG.MODEL,
    max_tokens: maxTokens || CONFIG.MAX_TOKENS,
    system: system,
    messages: [{ role: 'user', content: userContent }],
  };
  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': getApiKey_(), 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  for (let attempt = 0; attempt < 4; attempt++) {
    const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', options);
    const code = res.getResponseCode();
    if (code === 200) {
      const body = JSON.parse(res.getContentText());
      if (body.stop_reason === 'max_tokens') {
        throw new Error('Claude response was cut off at the token limit. Raise maxTokens for this call.');
      }
      return body.content.filter(b => b.type === 'text').map(b => b.text).join('');
    }
    if ([429, 500, 502, 503, 529].includes(code)) {
      Utilities.sleep(2000 * Math.pow(2, attempt)); // back off and retry
      continue;
    }
    throw new Error(`Claude API error ${code}: ${res.getContentText().slice(0, 500)}`);
  }
  throw new Error('Claude API: retries exhausted.');
}

/** Pulls the first JSON object out of a model response. */
function parseJson_(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON found in Claude response: ' + text.slice(0, 200));
  return JSON.parse(match[0]);
}

/** Quick connectivity check — run from the editor after adding your API key. */
function testClaudeConnection() {
  const reply = callClaude_('Reply with exactly: OK', 'ping', 10);
  toast_('Claude says: ' + reply);
}
