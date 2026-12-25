# Blog import

Copies the articles from the live blog (thevatconsultant.com/blog) into the new site.
Run it again to pick up new posts; pages that were already downloaded are skipped.

Output:
- `client/content/blog/posts.json`: every article, cleaned (the build makes one page per article)
- `public/assets/img/blog/`: the images as WebP (full size and a `-sm` card size)

Steps (from this folder; the download folder `W` can be anywhere outside the project):

```sh
npm init -y && npm i node-html-parser sharp       # once
W=/path/to/work; mkdir -p $W
for i in $(seq 1 12); do curl -s -A "Mozilla/5.0" -o $W/p$i.html "https://thevatconsultant.com/blog?page=$i"; sleep 1; done
node list.mjs $W                                   # -> $W/list.json (raise 12 if the blog has more pages)
bash fetch.sh $W                                   # downloads each article to $W/raw/
node process.mjs $W ../../client/content/blog      # cleans the articles -> posts.json
node img.mjs $W ../../public/assets/img/blog       # downloads and converts the images
cd ../../client && npm run build
```

`process.mjs` also maps old-site links to new pages (LINK_MAP) and picks each article's topic (topicOf).
