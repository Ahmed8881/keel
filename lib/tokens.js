'use strict';
// shortcut: ~4 characters per token is the usual rule of thumb for English and code with
// BPE tokenizers; swap in a real tokenizer if exact counts ever matter.
const CHARS_PER_TOKEN = 4;

function estimateTokens(textOrLength) {
  const n = typeof textOrLength === 'number' ? textOrLength : String(textOrLength).length;
  return Math.ceil(n / CHARS_PER_TOKEN);
}

module.exports = { estimateTokens, CHARS_PER_TOKEN };
