// Oyunun tamamını tek bir HTML metni olarak verir. Hangi dosyaların kullanılacağını index.html belirler;
// sürüm adı burada yazılı değildir, böylece eski bir sürüm gömülemez.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export async function gameHtml(root = kok) {
  const read = url => {
    const name = url.split("?")[0];
    if (!/^[\w.-]+$/.test(name)) throw new Error("Depo kökünde olmayan dosya: " + url);
    return fs.readFile(path.join(root, name), "utf8");
  };
  let html = await read("index.html");
  const scripts = [];
  for (const [tag, url] of html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)) {
    const css = await read(url);
    // Metin, "$&" gibi kalıplar yorumlanmasın diye işlevle yerleştirilir.
    html = html.replace(tag, () => `<style>\n${css.replace(/<\/style/gi, "<\\/style")}\n</style>`);
  }
  for (const [tag, url] of html.matchAll(/<script defer src="([^"]+)"><\/script>\n?/g)) {
    scripts.push(`<script>\n${(await read(url)).replace(/<(?=\/script|!--)/gi, "\\x3c")}\n</script>`);
    html = html.replace(tag, () => "");
  }
  // "defer" yalnızca dış dosyada geçerlidir; aynı sırayı gövdenin sonu verir.
  html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, () => scripts.join("\n") + "\n</body>");
  if (!scripts.length || /<script[^>]*\ssrc=|<link[^>]*\shref=/.test(html.replace(/<(script|style)>[\s\S]*?<\/\1>/g, ""))) throw new Error("index.html'de gömülemeyen dosya var");
  return html;
}
