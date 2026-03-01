export function detectLanguage(code) {
  if (!code || code.length < 10) return 'plaintext'

  // Only check first 500 characters for performance
  const sample = code.slice(0, 500)

  if (sample.includes('<?php')) return 'php'
  if (sample.match(/^import\s+React|from\s+'react'/m)) return 'javascript'
  if (sample.match(/^\s*<template>|<script setup/m)) return 'vue'
  if (sample.match(/^(import|export)\s+/m) && sample.includes(': ')) return 'typescript'
  if (sample.match(/^(import|export|const|let|var|function|class)\s/m)) return 'javascript'
  if (sample.match(/^def |^class |^import |^from .* import/m)) return 'python'
  if (sample.match(/^(public|private|class|import java)/m)) return 'java'
  if (sample.match(/^(fn |use |mod |pub |let mut)/m)) return 'rust'
  if (sample.match(/^(func |package |import \()/m)) return 'go'
  if (sample.match(/^\s*<[a-zA-Z].*>/m) && sample.includes('</')) return 'html'
  if (sample.match(/^[a-z-]+\s*{|^\.[a-z]|^#[a-z]/m)) return 'css'
  if (sample.match(/^\s*\{[\s\S]*\}/m) && sample.includes('"')) return 'json'
  if (sample.match(/^#!/m) || sample.match(/^\s*(if|then|fi|for|do|done|echo)\b/m)) return 'shell'
  if (sample.match(/^FROM |^RUN |^CMD |^EXPOSE /m)) return 'dockerfile'
  if (sample.match(/^---\s*$/m) || sample.match(/^\w+:\s/m)) return 'yaml'
  if (sample.match(/^#\s|^\*\s|^-\s/m) && !sample.match(/[{};]/)) return 'markdown'
  if (sample.match(/^SELECT |^INSERT |^CREATE |^ALTER /im)) return 'sql'

  return 'plaintext'
}
