import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8').replace(/\r\n?/g, '\n').trim()
const { packages } = JSON.parse(read('package-lock.json'))

function licenseText(folder, name) {
  if (name !== 'pretendard') return read(folder + '/LICENSE')

  // Pretendard ships its copyright in CSS. Both fonts use the same SIL OFL 1.1.
  const css = read(folder + '/dist/web/variable/pretendardvariable.css')
  const header = css.match(/^\/\*([\s\S]*?)\*\//)?.[1].trim()
  const ofl = read('node_modules/@fontsource-variable/geist/LICENSE')
    .match(/^-+\nSIL OPEN FONT LICENSE Version 1\.1[\s\S]+$/m)?.[0]
  if (!header?.includes('Reserved Font Name Pretendard') || !ofl) {
    throw new Error('Check installed font copyright and license files.')
  }
  return header + '\n\n' + ofl
}

const entries = Object.keys(packages).filter(key => key && !packages[key].dev).sort()
const notices = entries.map(folder => {
  const { name, version, license } = JSON.parse(read(folder + '/package.json'))
  if (packages[folder].version !== version) throw new Error('Run npm ci before building.')
  return [name + ' @ ' + version + ' (' + license + ')', licenseText(folder, name)].join('\n\n')
}).join('\n\n' + '='.repeat(72) + '\n\n') + '\n'

export function embed(html, text) {
  if (/<\/script|<!--/i.test(text)) throw new Error('Unsafe raw HTML in license notices.')
  const original = html.replace(/<script id="license-notices" type="text\/plain">[\s\S]*?<\/script>\n?/g, '')
  const end = original.lastIndexOf('</body>')
  if (end < 0) throw new Error('Expected a closing body tag.')
  const tag = '<script id="license-notices" type="text/plain">' + text + '</script>\n'
  return original.slice(0, end) + tag + original.slice(end)
}

mkdirSync(new URL('docs/', root), { recursive: true })
writeFileSync(new URL('docs/THIRD_PARTY_NOTICES.txt', root), notices)
const index = new URL('dist/index.html', root)
if (existsSync(index)) writeFileSync(index, embed(readFileSync(index, 'utf8'), notices))
