{
  find . -path './node_modules' -prune -o -path './.next' -prune -o -path './.git' -prune -o -type f \( -name "*.ts" -o -name "*.tsx" \) -print | sort | while IFS= read -r file; do
    echo "========================================"
    echo "FILE: $file"
    echo "========================================"
    cat "$file"
    echo -e "\n"
  done
} > tsx_dump.txt