// Shared names and mappings for detection rules. Loaded by the browser pages
// (<script src="/attack.js">) and by the server (src/attack.js), so both agree.
(function (root) {
  // Short display name for each detection rule.
  const TECH = {
    'sqli': 'SQL injection', 'sqli-select': 'SQL in request', 'xss': 'Cross-site scripting', 'path-traversal': 'Path traversal',
    'cmd-injection': 'Command injection', 'webshell': 'Web shell', 'webshell-param': 'Web shell parameter', 'script-in-upload-dir': 'Script in upload folder',
    'known-exploit': 'Known exploit', 'ssrf-deserialization': 'SSRF / deserialization', 'ssti': 'Template injection', 'web-probe': 'Admin panel probing',
    'app-route-probe': 'Missing-page probing', 'sensitive-file': 'Sensitive file access', 'recon-nslookup': 'nslookup payload', 'oob-callback': 'Out-of-band callback',
    'recon-unix': 'Unix recon', 'recon-windows': 'Windows recon', 'scanner-tool': 'Scanner tool', 'keyword-hack': 'Hacking keyword', 'dl-certutil': 'certutil download',
    'ps-encoded': 'Encoded PowerShell', 'ps-suspicious': 'PowerShell abuse', 'dl-pipe-shell': 'Download piped to shell', 'dl-command': 'Download and execute',
    'reverse-shell': 'Reverse shell', 'cred-theft': 'Credential theft', 'persistence': 'Persistence', 'lateral-movement': 'Lateral movement',
    'defense-evasion': 'Defence evasion', 'linux-auth': 'Suspicious Linux login', 'windows-event': 'Sensitive Windows event', 'brute-force-ssh': 'SSH brute force',
    'brute-force-windows': 'Windows logon brute force', 'web-login-failures': 'Web login brute force', 'ftp-login-failures': 'FTP brute force',
    'not-found-flood': '404 flood (scanning)',
  };

  // MITRE ATT&CK techniques used here: id -> [name, tactic].
  const ATTACK = {
    T1190: ['Exploit Public-Facing Application', 'Initial Access'], 'T1505.003': ['Web Shell', 'Persistence'],
    'T1595.002': ['Vulnerability Scanning', 'Reconnaissance'], 'T1595.003': ['Wordlist Scanning', 'Reconnaissance'],
    T1110: ['Brute Force', 'Credential Access'], T1105: ['Ingress Tool Transfer', 'Command and Control'],
    'T1059.001': ['PowerShell', 'Execution'], T1059: ['Command and Scripting Interpreter', 'Execution'],
    T1003: ['OS Credential Dumping', 'Credential Access'], T1053: ['Scheduled Task/Job', 'Persistence'],
    T1021: ['Remote Services', 'Lateral Movement'], T1070: ['Indicator Removal', 'Defense Evasion'],
    T1082: ['System Information Discovery', 'Discovery'], T1078: ['Valid Accounts', 'Initial Access'],
  };

  // Detection rule -> ATT&CK technique. A best-fit mapping for triage, not a formal attribution.
  const RULE_ATTACK = {
    'sqli': 'T1190', 'sqli-select': 'T1190', 'cmd-injection': 'T1190', 'path-traversal': 'T1190', 'known-exploit': 'T1190',
    'ssrf-deserialization': 'T1190', 'ssti': 'T1190', 'xss': 'T1190', 'recon-nslookup': 'T1190', 'oob-callback': 'T1190',
    'webshell': 'T1505.003', 'webshell-param': 'T1505.003', 'script-in-upload-dir': 'T1505.003',
    'web-probe': 'T1595.003', 'sensitive-file': 'T1595.003', 'not-found-flood': 'T1595.003', 'app-route-probe': 'T1595.003', 'scanner-tool': 'T1595.002',
    'brute-force-ssh': 'T1110', 'brute-force-windows': 'T1110', 'web-login-failures': 'T1110', 'ftp-login-failures': 'T1110',
    'dl-certutil': 'T1105', 'dl-command': 'T1105', 'dl-pipe-shell': 'T1105', 'ps-encoded': 'T1059.001', 'ps-suspicious': 'T1059.001', 'reverse-shell': 'T1059',
    'cred-theft': 'T1003', 'persistence': 'T1053', 'lateral-movement': 'T1021', 'defense-evasion': 'T1070',
    'recon-unix': 'T1082', 'recon-windows': 'T1082', 'linux-auth': 'T1078', 'windows-event': 'T1078',
  };

  // Plain attack categories, so a rule ("sqli") and a sentence in a written report
  // ("an SQL injection attempt") land on the same name.
  const KIND = {
    'SQL injection': /\bsql[\s-]*inject|\bsqli\b/i,
    'Cross-site scripting': /cross[\s-]*site[\s-]*script|\bxss\b/i,
    'Path traversal': /(?:path|directory)[\s-]*traversal|\blfi\b|\brfi\b|file[\s-]*inclusion/i,
    'Command injection': /command[\s-]*injection|\brce\b|remote[\s-]*code[\s-]*execution|code[\s-]*injection/i,
    'Web shell': /web[\s-]*shells?\b/i,
    'Exploit attempt': /\bexploit(?:s|ed|ation|ing)?\b/i,
    'SSRF': /\bssrf\b|server[\s-]*side[\s-]*request[\s-]*forgery/i,
    'Template injection': /template[\s-]*injection|\bssti\b/i,
    'Deserialization': /deseriali[sz]ation/i,
    'Scanning and probing': /\bscan(?:s|ned|ning|ner|ners)\b|vulnerability[\s-]*scan|enumerat|\brecon(?:naissance)?\b|\bprob(?:e|es|ed|ing)\b|\bfuzz/i,
    'Brute force': /brute[\s-]*forc|password[\s-]*spray|credential[\s-]*stuffing|failed[\s-]*log[io]ns?/i,
    'Malware download': /\bmalware\b|\bdropper\b|\bdownloader\b|ingress[\s-]*tool/i,
    'Malicious script': /\bpowershell\b|encoded[\s-]*command/i,
    'Reverse shell': /reverse[\s-]*shell|bind[\s-]*shell/i,
    'Command and control': /\bc2\b|\bc&c\b|command[\s-]*and[\s-]*control/i,
    'Credential theft': /credential[\s-]*(?:theft|dump|dumping|harvest)|\bmimikatz\b|\blsass\b|password[\s-]*dump/i,
    'Persistence': /\bpersistence\b|scheduled[\s-]*task|backdoor/i,
    'Lateral movement': /lateral[\s-]*movement|\bpsexec\b|pass[\s-]*the[\s-]*hash/i,
    'Defence evasion': /clear(?:ed|ing)?[\s-]*(?:the[\s-]*)?(?:event[\s-]*)?logs?\b|log[\s-]*clear|defen[cs]e[\s-]*evasion|anti[\s-]*forensic/i,
    'Suspicious login': /suspicious[\s-]*log[io]n|unauthori[sz]ed[\s-]*(?:access|log[io]n)|compromised[\s-]*account|account[\s-]*takeover|valid[\s-]*accounts/i,
    'Phishing': /phish/i,
    'Denial of service': /\bd?dos\b|denial[\s-]*of[\s-]*service/i,
    'Defacement': /\bdefac/i,
    'Data exfiltration': /exfiltrat|data[\s-]*(?:leak|breach|theft)/i,
    'Ransomware': /ransomware/i,
    'Privilege escalation': /privilege[\s-]*escalat|\bprivesc\b/i,
  };

  const RULE_KIND = {
    'sqli': 'SQL injection', 'sqli-select': 'SQL injection', 'xss': 'Cross-site scripting', 'path-traversal': 'Path traversal',
    'cmd-injection': 'Command injection', 'recon-nslookup': 'Command injection', 'recon-unix': 'Command injection', 'recon-windows': 'Command injection',
    'webshell': 'Web shell', 'webshell-param': 'Web shell', 'script-in-upload-dir': 'Web shell',
    'known-exploit': 'Exploit attempt', 'oob-callback': 'Exploit attempt', 'ssrf-deserialization': 'SSRF', 'ssti': 'Template injection',
    'web-probe': 'Scanning and probing', 'app-route-probe': 'Scanning and probing', 'sensitive-file': 'Scanning and probing',
    'not-found-flood': 'Scanning and probing', 'scanner-tool': 'Scanning and probing',
    'brute-force-ssh': 'Brute force', 'brute-force-windows': 'Brute force', 'web-login-failures': 'Brute force', 'ftp-login-failures': 'Brute force',
    'dl-certutil': 'Malware download', 'dl-command': 'Malware download', 'dl-pipe-shell': 'Malware download',
    'ps-encoded': 'Malicious script', 'ps-suspicious': 'Malicious script', 'reverse-shell': 'Reverse shell', 'cred-theft': 'Credential theft',
    'persistence': 'Persistence', 'lateral-movement': 'Lateral movement', 'defense-evasion': 'Defence evasion',
    'linux-auth': 'Suspicious login', 'windows-event': 'Suspicious login',
  };

  root.LC_ATTACK = { TECH, ATTACK, RULE_ATTACK, KIND, RULE_KIND };
})(typeof globalThis !== 'undefined' ? globalThis : this);
