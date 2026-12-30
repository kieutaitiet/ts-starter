// PreToolUse hook: chặn agent đọc file secret hoặc in token. Là rào chắn, không phải ranh giới bảo mật.
const END = String.raw`(?=$|[\s"';|&)>*,:\]}])`;
const SECRET_FILE = new RegExp(
  String.raw`(?:^|[\\/\s"'=<(@:])(?:\.env(?!\.(?:example|sample|template)\b)(?:\.[\w-]+)*|\.dev\.vars(?:\.[\w-]+)?|\.git-credentials|\.npmrc|\.aws[\\/]credentials|id_(?:rsa|ed25519)|[\w-]+\.(?:pem|p12|pfx))` + END,
  'i',
);
const SECRET_COMMAND = [
  /\bgh\s+auth\s+(?:token\b|status\b.*(?:--show-token|\s-t\b))/i,
  /\b(?:wrangler|cf)\s+auth\s+token\b/i,
  /\bgit\s+credential\s+fill\b/i,
  /\bprintenv\b/i,
  /(?:^|[;&|]\s*)env\s*(?:$|[|>])/,
  /\b(?:Get-ChildItem|gci|ls|dir)\s+env:/i,
  /(?:\$env:|\$\{?)\w*(?:TOKEN|SECRET|PASSWORD|API_?KEY)\w*/i,
];

function isBlocked({ tool_name: tool, tool_input: input = {} }) {
  if (tool === 'Bash' || tool === 'PowerShell' || tool === 'Monitor') {
    const command = String(input.command ?? '');
    return SECRET_FILE.test(command) || SECRET_COMMAND.some((pattern) => pattern.test(command));
  }
  return [input.file_path, input.notebook_path, input.path, input.glob, tool === 'Glob' ? input.pattern : undefined]
    .some((value) => typeof value === 'string' && SECRET_FILE.test(value));
}

module.exports = { isBlocked };

if (require.main === module) {
  let raw = '';
  process.stdin.on('data', (chunk) => (raw += chunk));
  process.stdin.on('end', () => {
    let isStopped = true;
    try {
      isStopped = isBlocked(JSON.parse(raw));
    } catch {
      // Không đọc được đầu vào thì chặn.
    }
    if (!isStopped) return;
    process.stderr.write('Bị chặn: thao tác này đọc hoặc in secret. Xem docs/secrets.md; nhờ người dùng tự làm nếu cần.\n');
    process.exitCode = 2;
  });
}
