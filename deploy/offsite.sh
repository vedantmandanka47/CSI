#!/usr/bin/env bash
# Run after a successful backup. Never stage plaintext outside the backup directory.
set -euo pipefail
umask 077
: "${CSI_BACKUP_RECIPIENT:?Set an age public recipient}"
: "${CSI_BACKUP_REMOTE:?Set a dedicated rclone remote and directory}"
[[ "$CSI_BACKUP_RECIPIENT" == age1* && "$CSI_BACKUP_REMOTE" =~ ^[A-Za-z0-9_-]+:[A-Za-z0-9_/-]+$ ]] || exit 2
cd "${CSI_BACKUP_DIR:-/var/backups/csi-gcet}"
shopt -s nullglob
dumps=(csi_backup_csi_gcet_prod_*.dump)
(( ${#dumps[@]} > 0 )) || exit 1
base=${dumps[-1]%.dump}
for ext in dump json storage.tar.gz; do
  [[ -s "$base.$ext" && ! -L "$base.$ext" ]] || exit 1
done
tmp=$(mktemp -d)
trap 'rm -f -- "$tmp/bundle.age"; rmdir -- "$tmp"' EXIT
tar -cf - -- "$base.dump" "$base.json" "$base.storage.tar.gz" |
  age -r "$CSI_BACKUP_RECIPIENT" -o "$tmp/bundle.age"
dest="${CSI_BACKUP_REMOTE%/}/$base.tar.age"
rclone copyto --immutable "$tmp/bundle.age" "$dest"
rclone cat "$dest" | cmp - "$tmp/bundle.age"
