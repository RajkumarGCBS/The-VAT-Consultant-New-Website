D=$1; mkdir -p $D/raw
for s in $(node -e "console.log(require('$D/list.json').map(p=>p.slug).join(' '))"); do
  [ -s "$D/raw/$s.html" ] && continue
  curl -s -A "Mozilla/5.0" -o "$D/raw/$s.html" -w "%{http_code} $s\n" "https://thevatconsultant.com/blog/$s"
  sleep 1
done
echo DONE
