"""Baseline tracked-file scan. Print file names only, never matched credentials."""

import re, subprocess, sys

rules = [
    rb"-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----",
    rb"gh[pousr]_[a-zA-Z0-9]{30,}",
    rb"github_pat_[\w]{30,}",
    rb"sb_secret_[\w-]{20,}",
    rb"AIza[\w-]{30,}",
    rb"eyJ[\w-]{10,}\.[\w-]{15,}\.[\w-]{12,}",
    rb"postgres(?:ql)?://[^/: \n]+:[^@/ \n]+@",
    rb"(?im)^(?:DB_PASSWORD|ENGINE_KEY|SUPABASE_SERVICE_KEY)=[^\s$]{8,}",
]
bad = set()
for file in subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0"):
    if not file:
        continue
    if re.search(r"(^|/)(\.env(?!\.example)|\.local/|.*\.(key|pem|db)$)", file):
        bad.add(file)
    data = open(file, "rb").read()
    if any(re.search(r, data) for r in rules):
        bad.add(file)
print(
    "Review flagged files" if bad else "No tracked credential patterns detected",
    sorted(bad),
)
sys.exit(bool(bad))
