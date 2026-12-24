import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// GitHub Pages 从 main 分支的 docs/ 目录直接发布；保留同一目录里的设计文档。
const root = process.cwd()
const dist = join(root, 'dist')
const pages = join(root, 'docs')

if (!existsSync(join(dist, 'index.html'))) {
  console.error('先运行 npm run build，再同步到 docs/。')
  process.exit(1)
}

mkdirSync(pages, { recursive: true })
rmSync(join(pages, 'assets'), { recursive: true, force: true })
cpSync(join(dist, 'assets'), join(pages, 'assets'), { recursive: true })
if (existsSync(join(dist, 'images'))) {
  rmSync(join(pages, 'images'), { recursive: true, force: true })
  cpSync(join(dist, 'images'), join(pages, 'images'), { recursive: true })
}
for (const file of ['index.html', 'favicon.svg']) {
  cpSync(join(dist, file), join(pages, file))
}
writeFileSync(join(pages, '.nojekyll'), '')
console.log('已将最新构建同步到 docs/。')
